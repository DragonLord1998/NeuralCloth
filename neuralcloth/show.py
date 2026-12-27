"""A small page to dress a character and watch it. The clothes are simulated here, as fast as this computer can; the page plays what is
ready. Only this computer can reach it."""

import json
import threading
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse
import numpy as np
import nce
from .areas import Problem
from .fabrics import look
from .film import Film
from .outfit import Clothes, read

PAGE = Path(__file__).parent / "page"
KINDS = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8"}
FINE = 1e-4  # metres: places are sent as whole numbers of this


class Studio:
    """one film is made at a time; asking for another one ends it"""

    def __init__(self, garments, character, motions, device, detail, steps):
        self.c = nce.load(character)
        self.recipes = {Path(g).stem: read(g) for g in garments}
        self.motions = {Path(m).name.split(".")[0]: nce.Motion.load(m) for m in motions}
        self.how, self.lock, self.job = dict(device=device, detail=detail, hz=steps), threading.Lock(), 0
        self.film, self.state = None, dict(job=0, part=0.0, doing="nothing yet", trouble=None)

    def start(self, wish):
        with self.lock:
            self.job += 1
            self.film, self.state = None, dict(job=self.job, part=0.0, doing="cutting and sewing", trouble=None)
            threading.Thread(target=self.make, args=(self.job, wish), daemon=True).start()
        return self.state

    def make(self, job, wish):
        state = self.state
        try:
            names = [g for g in dict.fromkeys(wish.get("garments", [])) if g in self.recipes]  # in the order they are put on
            k = Clothes(self.c, [self.recipes[g] for g in names], **self.how)
            if wish.get("open"):
                for i in range(len(k.zips)):
                    k.open(i, float(wish["open"]))
            if wish.get("tighter"):
                k.tighten(float(wish["tighter"]))
            film = Film(k)

            def tell(part):
                if job != self.job:
                    raise InterruptedError
                state.update(part=part, doing="simulating" if part < 1 else "ready", check=k.check())

            if job == self.job:
                state.update(doing="putting it on")
                self.film = film
                motion = self.motions.get(wish.get("motion")) or next(iter(self.motions.values()), None)
                if motion:
                    film.play(motion, tell=tell)
                else:
                    stand(film, tell)
        except InterruptedError:
            pass
        except Problem as e:
            state.update(trouble=str(e), doing="stopped")
        except Exception as e:  # the page has to say so, too
            traceback.print_exc()
            state.update(trouble=f"{type(e).__name__}: {e}", doing="stopped")

    def scene(self):
        """what does not change from picture to picture"""
        f, k, c = self.film, self.film.clothes, self.c
        b, seen = k.body, ~k.hidden[c.faces].all(1)
        parts, faces, n = [], [], 0
        for name, first, last in c.parts:
            q = b.own[c.faces[first:last][seen[first:last]]]
            q = q[(q >= 0).all(1)]
            looks = c.looks.get(name, {})
            # this page draws no pictures on the skin; where the character has one, its colour alone would be plain white
            tone = (0.6, 0.45, 0.36) if looks.get("picture") else looks.get("colour", (0.6, 0.45, 0.36))
            tone = [min(1.0, max(0.0, float(v))) ** (1 / 2.2) for v in tone[:3]]
            colour = "#" + "".join(f"{round(255 * v):02x}" for v in tone)
            parts.append(dict(name=name, colour=colour, rough=0.6, fuzz=0.0, first=n, last=n + len(q), body=True))
            faces.append(q)
            n += len(q)
        for name, colour, first, last in k.parts:
            feel = look(name)
            parts.append(dict(name=name, colour=colour, rough=feel["rough"], fuzz=feel["fuzz"], first=n + first, last=n + last, body=False))
        faces.append(k.faces + len(b.v))
        return dict(fps=f.fps, body=len(b.v), points=len(b.v) + len(k.cut), parts=parts, faces=np.concatenate(faces).astype(int).ravel().tolist())

    def pictures(self, first, most=12):
        f = self.film
        last = min(len(f.poses), first + most)
        x = [np.concatenate((f.skin(i), f.points[i])) for i in range(first, last)]
        return np.round(np.array(x) / FINE).clip(-32767, 32767).astype("<i2").tobytes()


def stand(film, tell):
    """without a movement: it hangs for two seconds"""
    turns = np.tile(np.eye(3), (len(film.c.parent), 1, 1))
    for s, sign in (("l", -1), ("r", 1)):
        a = np.radians(65) * sign
        R = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
        turns = nce.motion.spread(film.c, {**{r: turns[j] for r, j in film.c.roles.items()}, f"upper_arm_{s}": R, f"forearm_{s}": R, f"hand_{s}": R})
    places = film.c.places(turns)
    film.clothes.put_on(turns, places)
    for i in range(61):
        film.clothes.step(turns, places, 1 / film.fps)
        film.take(turns, places)
        tell(i / 60)


def serve(garments, character, motions, device, detail, steps, port):
    studio = Studio(garments, character, motions, device, detail, steps)

    class Answer(BaseHTTPRequestHandler):
        def give(self, data, kind="application/json", code=200):
            data = data if isinstance(data, bytes) else json.dumps(data).encode()
            self.send_response(code)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            at = urlparse(self.path)
            q = {k: v[0] for k, v in parse_qs(at.query).items()}
            ready = studio.film is not None and len(studio.film.poses) > 0
            if at.path == "/state":
                self.give({**studio.state, "ready": len(studio.film.poses) if ready else 0})
            elif at.path == "/menu":
                g = [
                    dict(id=i, name=r.get("name", i), colour=r.get("colour", "#888888"), fabric=r.get("fabric", "cotton"))
                    for i, r in studio.recipes.items()
                ]
                self.give(dict(garments=g, motions=list(studio.motions)))
            elif at.path == "/scene" and ready:
                self.give(studio.scene())
            elif at.path == "/pictures" and ready:
                self.give(studio.pictures(max(0, int(q.get("from", 0)))), "application/octet-stream")
            else:
                file = (PAGE / (at.path.strip("/") or "index.html")).resolve()
                if file.is_file() and file.parent == PAGE.resolve():
                    self.give(file.read_bytes(), KINDS.get(file.suffix, "application/octet-stream"))
                else:
                    self.give(dict(trouble="not here"), code=404)

        def do_POST(self):
            # only the page itself may ask for work: other sites cannot send this kind of content without asking first
            if self.path != "/make" or "json" not in self.headers.get("Content-Type", ""):
                return self.give(dict(trouble="not here"), code=404)
            size = min(int(self.headers.get("Content-Length", 0)), 10000)
            self.give(studio.start(json.loads(self.rfile.read(size) or b"{}")))

        def log_message(self, *_):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", port), Answer)
    print(f"open http://127.0.0.1:{port} in a browser. Ctrl+C ends it", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()
