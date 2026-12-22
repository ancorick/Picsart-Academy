"""Step 3 of the protocol, the boots: from the legs of v04 to the measured destination (versions/legs_destination.json,
found by measuring trial legs against the sprites) in steps of at most 15% of a value, each one a trial of its own:
kept only if the far boot's width near the floor came nearer its target and nothing left tolerance. Stops as soon as
no leg metric is out of tolerance. Inside Blender: exec this file, then walk(it, steps_now)."""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else None
N = 11
LEGM = ["legF28", "legN28", "gap28", "span28", "legF18", "legN18", "gap18", "span18", "legF08", "legN08", "gap08", "span08"]


def _mix(a, b, t):
    if isinstance(a, list):
        return [_mix(x, y, t) for x, y in zip(a, b)]
    return round(a + (b - a) * t, 6)


def at(start, dest, k):
    t = k / N
    ch = {key: _mix(start[key], dest[key], t) for key in dest}
    f0, f1 = start["leg.round_w"][0], dest["leg.round_w"][0]
    ch["leg.round_w"][0] = round(f0 * (f1 / f0) ** t, 6)  # the share of the width left at the sole: by equal ratios
    return ch


LAG = ("leg.rings", "leg.splay")  # these move the middle between the legs, from which the outline's belts are measured


def at2(start, dest, k, kr):
    ch, lag = at(start, dest, k), at(start, dest, kr)
    for key in LAG:
        ch[key] = lag[key]
    return ch


def walk(it, here, steps=3):
    start_p = it["load"](os.path.join(here, "versions", "v04", "robot_params.json"))
    dest = json.load(open(os.path.join(here, "versions", "legs_destination.json"), encoding="utf-8"))
    start = {key: start_p[key.split(".")[0]][key.split(".")[1]]["v"] for key in dest}
    sp = os.path.join(here, "versions", "legs_walk.json")
    st = json.load(open(sp)) if os.path.exists(sp) else dict(k=0, kr=0)
    k, kr = st["k"], st.get("kr", st["k"])
    watch = LEGM + ["legs_h", "total_h", "bandL5", "bandL8", "bandR8", "bandL9", "bandR9"]
    for _ in range(steps):
        if k >= N and kr >= N:
            print("destination reached")
            return True
        k2 = min(k + 1, N)
        tries = [(k2, k2, "все значения")] + ([(k2, kr, "без колец ноги и разворота стоп (они сдвигают ось тела)")] if k2 > k else [])
        done = False
        for a, b, what in tries:
            new = it["trial"](at2(start, dest, a, b), target="legF08",
                              note="ботинок, шаг %d из %d к замеренной форме (%s): подошва площе, низ ноги шире, носок короче и тупее, "
                                   "внутренний край прямой; каждое значение меняется не больше чем на 15%%" % (a, N, what), watch=watch)
            t = it["state"]()["trial"]
            if t["verdict"] == "KEEP":
                it["accept"]()
                k, kr = a, b
                json.dump(dict(k=k, kr=kr), open(sp, "w"))
                done = True
                break
            print("REVERTED (%s):" % what, t["broke"])
            it["reject"]()
        if not done:
            print("STOPPED at step", k2)
            return False
        out = [i for i in LEGM if new[i].get("ok") is False]
        print("step", k, kr, "accepted; leg metrics still out:", out)
        if not out:
            print("all leg metrics within tolerance: stop")
            return True
    return None
