"""The numbers of the simulation, in one place: the solver in Python and the one in the browser use the same."""

# ---- how the fabric moves ----
RADIUS, OWN = 0.009, 0.004  # metres: at which fabric feels the body, and fabric feels fabric
FIRM = 1e4  # N/m with which skin holds off each point of the fabric; much more, and the solver goes wild when legs move fast
ZIP_K, ZIP_OPEN, ZIP_CLOSE = 300.0, 2.0, 1.0  # stitch stiffness in N/m; how much of a zip opens or closes in a second
WAIT, TRIES, BACK = 0.2, 5, 0.15  # a closing zip that hangs for so many seconds tries again, so many times, and goes back by this much more each time
APART = 0.15  # seconds in which the sides of an open zip fall apart; a hard push instead would tear the threads at the slider
FLAT = 0.3  # metres a second at which a gaping closed point is pressed open; faster ones throw the sides apart again
PART, FIN = 250.0, 200.0  # how strongly the sides of an open zip fall apart, and a gaping closed point is pressed open, m/s2
TORN = 2.5  # when many edges are this many times as long as they were cut, the computation has got out of hand
SNAG = 3.4  # an edge this many times as long as it was cut hangs on something
PINCHED = 6.0  # an edge this many times as long as it was cut is held between two parts of the body
CAUGHT = 15.0  # beyond this the whole garment flies apart within a few pictures
FASTEST = 8.0  # m/s; hands reach about 6
SAFE = 0.004  # metres above the skin at which fabric is put back
GROUND = 0.006  # metres the floor lies lower for the solver: it keeps fabric off by RADIUS, which would be visible there
FLOOR = 15.0  # metres of floor to each side; it goes along in steps when somebody walks far
JUMP = 0.5  # metres: when the hips go further than this in one step, the character was put somewhere else
STRIDE = 0.02  # metres: on the processor the skin under the clothes goes no further than this in one step, if FINEST allows it
FINEST = 240  # steps a second
LONGER, SETTLED = 3, 0.05  # up to so many times the usual iterations, while each one still lowers the energy by this part
CLING = 25.0  # how fast tight fabric takes on the speed of the skin, parts of it in a second
AIR = 1.2  # kilograms a cubic metre, for wind

# ---- how it presses into the skin ----
NARROW, BROADER = 0.005, 0.017  # metres: how far pressure spreads in the skin, and how far flesh that is pressed away goes
NEIGHBOURS, CLOSE = 56, 19  # points of the skin that feel each other: all within twice BROADER, and those that NARROW reaches
BESIDE = 0.75  # the part of the flesh pressed away that comes out again close by
BROAD = 0.25  # under a wide tight area flesh has nowhere to go: it gives way only by this part
ROOM = 0.4  # so much free skin around is enough to give way fully
FREE = 0.0010  # metres: skin that would go in further than this does not swell
SWELL = 0.0045  # metres: it does not come out further than about this
LESS = 8.0  # flesh goes where it is pressed less: how clearly
GIVE = 1.2e-3  # metres each newton per square metre presses soft flesh in; the simulated fabrics give way far more than real ones, so this makes up for it
LAG = 0.20  # seconds; faster, skin and fabric would shake each other
REST = 2.0  # newton per square metre: how cloth shakes, which presses nothing in
WEIGHT = 2.5  # neither does what it weighs: so many times its weight, spread over where it lies on the skin
NEAR = 0.016  # fabric further away than this presses nothing
HUG = 4.0  # newton per square metre at which fabric lies on the skin itself instead of a safe distance above it
EVERY = 24  # pictures until every point of the fabric has looked for its place on the whole body again

# ---- water in the fabric ----
CREEP = 0.6  # how fast it evens out between neighbouring points, parts of the difference in a second
DOWN = 0.25  # and how fast it sinks
DRIPS = 0.7  # above this it drips off
DAMP = 0.3  # fabric that is no wetter than this gives off less and less
DRY = 240.0  # seconds until a thin, soaked fabric is dry in moving air; heavy ones take longer
