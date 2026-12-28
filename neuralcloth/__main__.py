"""python -m neuralcloth wear garments/tshirt.json --character alex.glb --motion sway.motion.json --out dressed.glb
python -m neuralcloth show garments/*.json --character alex.glb --motion sway.motion.json
python -m neuralcloth prepare garments/tshirt.json --character alex.glb --motion sway.motion.json --out tshirt.cloth
python -m neuralcloth outfits ../NeuralCharacterEngine/examples/alex.glb ../NeuralCharacterEngine/examples/sam.glb"""

import argparse
import json
import sys
import time


def main():
    a = argparse.ArgumentParser(prog="neuralcloth", description="Clothes for any character of the Neural series.")
    todo = a.add_subparsers(dest="todo", required=True)
    for name, about in (
        ("wear", "simulate clothes on a moving character and keep the result"),
        ("show", "a page to dress the character and watch it"),
        ("prepare", "cut and sew only, for js/clothes.js, which moves the clothes in a page without a server"),
    ):
        p = todo.add_parser(name, help=about)
        p.add_argument("garments", nargs="+", help="recipes, from the inside to the outside")
        p.add_argument("--character", required=True, help=".glb with a skeleton")
        p.add_argument(
            "--detail", default="normal" if name == "wear" else "coarse", help="coarse, normal, fine, or metres between the points of the fabric"
        )
        if name == "prepare":
            p.add_argument("--out", required=True, help=".cloth, to be read by readPrepared of js/clothes.js")
            p.add_argument("--motion", help=".motion.json that goes along, for examples/browser.html")
            continue
        p.add_argument("--motion", required=name == "wear", nargs="+" if name == "show" else None, help=".motion.json")
        p.add_argument("--device", default="cpu", help="cpu, or cuda for an NVIDIA card")
        p.add_argument("--steps", type=int, help="steps a second; 60 is enough for slow movements, usual are 120 and on a card 240")
        if name == "wear":
            p.add_argument("--out", required=True, help=".glb for other programs, .npz for numpy")
            p.add_argument("--seconds", type=float, help="only the beginning of the movement")
            p.add_argument("--open", type=float, metavar="0..1", help="opens all zips and buttons so far")
            p.add_argument("--tighter", type=float, default=0, metavar="PERCENT", help="tighter than the recipes say, or looser if below 0")
        else:
            p.add_argument("--port", type=int, default=8013)
    p = todo.add_parser("outfits", help="sew the outfits of outfits/outfits.json for these characters, for js/wardrobe.js")
    p.add_argument("characters", nargs="+", help=".glb; the name of the file is the name of the character")
    p.add_argument("--only", nargs="+", metavar="ID", help="only these outfits")
    p.add_argument("--beside", action="store_true", help="a character with a new shape: files of its own, and the old ones stay")
    q = a.parse_args()
    if q.todo == "outfits":
        from .wardrobe import make

        return make(q.characters, q.only, q.beside)
    detail = q.detail if q.detail.isalpha() else float(q.detail)
    if q.todo == "show":
        from .show import serve

        return serve(q.garments, q.character, q.motion or [], q.device, detail, q.steps, q.port)
    import nce
    from .outfit import Clothes

    t = time.time()
    k = Clothes(nce.load(q.character), q.garments, detail=detail, **({} if q.todo == "prepare" else dict(device=q.device, hz=q.steps)))
    names = ", ".join(r.get("name", "garment") for r in k.recipes)
    print(f"{names}: cut and sewn in {time.time() - t:.0f} s, {len(k.sewn.x)} points", flush=True)
    if q.todo == "prepare":
        from .prepare import moving, write

        packet = k.prepare()
        if q.motion:
            packet["moving"] = moving(k.character, nce.Motion.load(q.motion))
        return print(f"{q.out}: {write(q.out, packet).stat().st_size / 1e6:.1f} MB")
    from .film import Film

    if q.open is not None:
        for i in range(len(k.zips)):
            k.open(i, q.open)
    if q.tighter:
        k.tighten(q.tighter)
    t, film, worst = time.time(), Film(k), {}

    def tell(part):
        for name, v in k.check().items():
            worst[name] = max(worst.get(name, 0), v)
        print(f"\r{100 * part:3.0f} %, {time.time() - t:.0f} s", end="", flush=True)

    film.play(nce.Motion.load(q.motion), q.seconds, tell)
    film.save(q.out)
    print(f"\n{q.out}: {len(film.points)} pictures. Worst of all of them: {json.dumps(worst)}")
    print("crossings: edges that run through other fabric. longest: the most drawn out thread, 1 is as cut. saved: how often fabric had to be held")


def run():
    """mistakes are said in one line, not with the inside of the program"""
    from .areas import Problem

    try:
        main()
    except (Problem, FileNotFoundError, ValueError) as e:
        sys.exit(f"neuralcloth: {e}")


if __name__ == "__main__":
    run()
