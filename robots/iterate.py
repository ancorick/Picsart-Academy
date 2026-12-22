"""The protocol's iterations: one change of robot_params.json, built, measured, kept or taken back.

Inside Blender:

    it = {}
    p = r"...\\robots\\iterate.py"
    exec(compile(open(p, encoding="utf-8").read(), p, "exec"), it)
    P = it["load"]()                                   # the file as it is
    it["trial"]({"torso.rings": rows}, target="torso_half65", note="...")   # writes the file, builds, measures
    it["accept"]()        # the next numbered version: versions/vNN (render, overlay, table), a line in versions/log.md
    it["reject"]()        # the file as it was at the last version, a line in versions/log.md

A change is kept only if its target came nearer and nothing that was within tolerance left it (trial says which).
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(sys._getframe().f_code.co_filename))
PARAMS = os.path.join(HERE, "robot_params.json")
VERS = os.path.join(HERE, "versions")
STATE = os.path.join(VERS, "state.json")
LOG = os.path.join(VERS, "log.md")


def dump(o, ind=0):
    """Compact JSON: a parameter on one line, a table one row per line."""
    sp = "  " * ind
    if isinstance(o, dict):
        if "v" in o and "unit" in o:
            v = o["v"]
            if isinstance(v, list) and v and isinstance(v[0], list):
                vs = "[\n" + ",\n".join(sp + "    " + json.dumps(r, ensure_ascii=False) for r in v) + "\n" + sp + "  ]"
            elif isinstance(v, dict):
                vs = dump(v, ind + 1)
            else:
                vs = json.dumps(v, ensure_ascii=False)
            rest = ", ".join(json.dumps(k) + ": " + json.dumps(x, ensure_ascii=False) for k, x in o.items() if k != "v")
            return '{"v": ' + vs + ", " + rest + "}"
        if all(not isinstance(x, (dict, list)) or (isinstance(x, list) and all(not isinstance(y, (dict, list)) for y in x)) for x in o.values()):
            return json.dumps(o, ensure_ascii=False)
        return "{\n" + ",\n".join(sp + "  " + json.dumps(k, ensure_ascii=False) + ": " + dump(x, ind + 1) for k, x in o.items()) + "\n" + sp + "}"
    if isinstance(o, list) and o and isinstance(o[0], dict):
        return "[\n" + ",\n".join(sp + "  " + dump(x, ind + 1) for x in o) + "\n" + sp + "]"
    return json.dumps(o, ensure_ascii=False)


def load(path=None):
    with open(path or PARAMS, encoding="utf-8") as f:
        return json.load(f)


def save(P):
    txt = dump(P) + "\n"
    json.loads(txt)
    with open(PARAMS, "w", encoding="utf-8") as f:
        f.write(txt)


def state():
    if os.path.exists(STATE):
        with open(STATE, encoding="utf-8") as f:
            return json.load(f)
    return dict(version=0, trial=None, n=0)


def _put(st):
    with open(STATE, "w", encoding="utf-8") as f:
        json.dump(st, f, ensure_ascii=False, indent=1)


def tag(n):
    return "v%02d" % n


def metrics(t):
    with open(os.path.join(VERS, t, "metrics.json"), encoding="utf-8") as f:
        rep = json.load(f)
    out = {r["id"]: r for r in rep["rows"]}
    out.update({"shape_" + r["id"]: dict(r, frozen=False) for r in rep["shape"]})
    out.update({"form_" + r["id"]: dict(r, frozen=False) for r in rep.get("form", [])})
    return out, rep


def _mods():
    b, m = {}, {}
    for ns, name in ((b, "build_robot.py"), (m, "measure.py")):
        p = os.path.join(HERE, name)
        exec(compile(open(p, encoding="utf-8").read(), p, "exec"), ns)
    return b, m


def _flat(v):
    if isinstance(v, (list, tuple)):
        for x in v:
            yield from _flat(x)
    elif isinstance(v, (int, float)) and not isinstance(v, bool):
        yield float(v)


def _biggest(old, new):
    """The largest change of a number, as a share of what it was (None: the two are not alike)."""
    a, b = list(_flat(old)), list(_flat(new))
    if len(a) != len(b):
        return None
    return max([abs(y - x) / abs(x) for x, y in zip(a, b) if abs(x) > 1e-9] or [0.0])


def _off(r, v=None):
    """How far a value is from its target (the sprites' median, or the middle of a range), and out of tolerance."""
    v = r.get("model") if v is None else v
    if v is None or r.get("lo") is None:
        return None, None
    mid = r["med"] if r.get("med") is not None else (r["lo"] + r["hi"]) / 2
    return v - mid, (r["lo"] - v if v < r["lo"] else v - r["hi"] if v > r["hi"] else 0.0)


def _line(i, r0, r1):
    f = lambda x: "—" if x is None else "%.3f" % x
    return "%-22s %s -> %s   цель %s [%s..%s]  %s -> %s" % (i, f((r0 or {}).get("model")), f(r1.get("model")), f(r1.get("med")), f(r1.get("lo")),
                                                             f(r1.get("hi")), (r0 or {}).get("ok"), r1.get("ok"))


def trial(changes, target, note="", source="sprite", watch=()):
    """changes: {"group.key": value} in the file's units. Writes the file, builds, measures (flat only)."""
    st = state()
    if st.get("trial"):
        raise RuntimeError("a trial is pending: accept() or reject() first")
    P = load()
    steps = {}
    for key, v in changes.items():
        g, k = key.split(".")
        p = P[g][k]
        if p.get("locked"):
            raise RuntimeError("%s is locked (%s)" % (key, p.get("source")))
        steps[key] = _biggest(p["v"] if "v" in p else p, v)
        if "v" in p:
            p["v"] = v
            p["source"] = source
        else:  # a material: a dict of its own
            p.update(v)
            p["source"] = source
    save(P)
    b, m = _mods()
    b["build"]()
    m["measure"]("_try", beauty=False)
    old, _ = metrics(tag(st["version"]))
    new, _ = metrics("_try")
    r0, r1 = old.get(target), new[target]
    d0, o0 = _off(r0) if r0 else (None, None)
    d1, o1 = _off(r1)
    better = d0 is None or abs(d1) < abs(d0) - 1e-6
    broke = [i for i, r in new.items() if r.get("ok") is False and old.get(i, {}).get("ok") is True and not r.get("frozen")]
    mended = [i for i, r in new.items() if r.get("ok") is True and old.get(i, {}).get("ok") is False]
    worse = [i for i, r in new.items() if r.get("ok") is False and old.get(i, {}).get("ok") is False and not r.get("frozen")
             and abs(_off(r)[1]) > abs(_off(old[i])[1]) + 0.004]
    print("TARGET " + _line(target, r0, r1))
    print("  off target %s -> %s, out of tolerance %s -> %s" % tuple("—" if x is None else "%+.3f" % x for x in (d0, d1, o0, o1)))
    print("  steps (share of the value): " + ", ".join("%s %s" % (k, "?" if s is None else "%.1f%%" % (100 * s)) for k, s in steps.items()))
    for name, ids in (("LEFT TOLERANCE", broke), ("entered tolerance", mended), ("out and further out", worse), ("watch", list(watch))):
        for i in ids:
            if i in new:
                print("  %s: %s" % (name, _line(i, old.get(i), new[i])))
    bad = [r for r in new.values() if r.get("ok") is False and not r.get("frozen")]
    verdict = "KEEP" if better and not broke else "REVERT"
    print("VERDICT %s (target %s, %d left tolerance); out of tolerance now: %d" % (verdict, "nearer" if better else "NOT nearer", len(broke), len(bad)))
    st["trial"] = dict(target=target, note=note, keys=sorted(changes), steps=steps, before=(r0 or {}).get("model"), after=r1.get("model"),
                       lo=r1.get("lo"), hi=r1.get("hi"), med=r1.get("med"), ok=r1.get("ok"), broke=broke, mended=mended, verdict=verdict)
    _put(st)
    return new


def _log(st, t, what):
    new = not os.path.exists(LOG)
    f3 = lambda x: "—" if x is None else "%.3f" % x
    with open(LOG, "a", encoding="utf-8") as f:
        if new:
            f.write("# Журнал итераций\n\nОдна строка — одна проба: одна метрика вне допуска, одна группа параметров. "
                    "Оставлено — метрика стала ближе к цели и ни одна другая не вышла из допуска.\n\n"
                    "| № | версия | метрика | было → стало | цель, допуск | параметры (наибольший шаг) | вошли в допуск | вышли из допуска | итог | что сделано |\n"
                    "|---|---|---|---|---|---|---|---|---|---|\n")
        steps = ", ".join("%s (%s)" % (k, "—" if s is None else "%.1f%%" % (100 * s)) for k, s in t["steps"].items())
        f.write("| %d | %s | %s | %s → %s | %s, %s–%s | %s | %s | %s | %s | %s |\n" % (
            st["n"], what[1], t["target"], f3(t["before"]), f3(t["after"]), f3(t["med"]), f3(t["lo"]), f3(t["hi"]), steps,
            ", ".join(t["mended"]) or "—", ", ".join(t["broke"]) or "—", what[0], t["note"]))


def accept(samples=48, force=False):
    st = state()
    t = st.get("trial")
    if not t:
        raise RuntimeError("no trial")
    if t["verdict"] != "KEEP" and not force:
        raise RuntimeError("the trial's verdict is REVERT: reject(), or accept(force=True) with a reason in the note")
    prev = tag(st["version"])
    st["version"] += 1
    st["n"] = st.get("n", 0) + 1
    P = load()
    P["meta"]["version"] = st["version"]
    save(P)
    _, m = _mods()
    m["measure"](tag(st["version"]), beauty=True, samples=samples, prev=prev)
    _log(st, t, ("оставлено", tag(st["version"])))
    st["trial"] = None
    _put(st)
    return tag(st["version"])


def reject():
    st = state()
    t = st.get("trial")
    if not t:
        raise RuntimeError("no trial")
    with open(os.path.join(VERS, tag(st["version"]), "robot_params.json"), encoding="utf-8") as f:
        txt = f.read()
    with open(PARAMS, "w", encoding="utf-8") as f:
        f.write(txt)
    st["n"] = st.get("n", 0) + 1
    _log(st, t, ("откат", "—"))
    st["trial"] = None
    _put(st)


def show(ids=None, t=None):
    """The last version's metrics: those named, or all that are out of tolerance."""
    cur, _ = metrics(t or tag(state()["version"]))
    for i, r in cur.items():
        if (ids and i in ids) or (not ids and r.get("ok") is False and not r.get("frozen")):
            print(_line(i, None, r))


def probe(changes, ids, label=""):
    """What would be measured with these values: built from them without writing the file, nothing kept, nothing
    logged (the scene is left as probed: the next trial builds it anew). For choosing a step, not for keeping one."""
    b, m = _mods()
    b["build"](overrides=changes)
    m["measure"]("_probe", beauty=False)
    new, _ = metrics("_probe")
    old, _ = metrics(tag(state()["version"]))
    print("PROBE %s: " % label + "  ".join("%s %.3f>%.3f%s" % (i, old[i]["model"], new[i]["model"], "" if new[i].get("ok") else "!")
                                          for i in ids if i in new and new[i].get("model") is not None and old.get(i, {}).get("model") is not None))
    return new


_Q = {}


def quick(changes):
    """The 3/4 metrics of the model built from these values, nothing written: {metric: value}. For searching."""
    import bpy
    if not _Q:
        _Q["b"], _Q["m"] = _mods()
    b, m = _Q["b"], _Q["m"]
    b["build"](overrides=changes)
    out = os.path.join(VERS, "_probe")
    os.makedirs(out, exist_ok=True)
    cam = m["params"]()["camera"]["three_quarter"]
    k, pad = cam["k"], cam["pad_px"]
    sc = bpy.context.scene
    sc.camera = bpy.data.objects["Camera"]
    sc.render.resolution_x, sc.render.resolution_y = ((n + 2 * pad) * k for n in cam["sprite_px"])
    rgba = m["flat_render"](os.path.join(out, "classes.png"))
    _, ids = m["flat_render"](os.path.join(out, "ids.png"), by_object=True)
    c = m["classify"](rgba)
    r = m["read"](c, k=k)
    return m["model_values"](c, ids, m["eyes_of"](c), r)


def cost(v, ref, skip=()):
    """How far out of tolerance the metrics are, each as a share of its tolerance's width, squared and summed;
    and which are out."""
    tot, out = 0.0, []
    for i, r in ref.items():
        if i.startswith("shape_") or r.get("frozen") or r.get("lo") is None or r.get("ok") is None or i in skip or v.get(i) is None:
            continue
        x, w = v[i], max(r["hi"] - r["lo"], 0.02)
        d = r["lo"] - x if x < r["lo"] else x - r["hi"] if x > r["hi"] else 0.0
        if d > 0:
            tot += (d / w) ** 2
            out.append("%s %.3f[%.3f..%.3f]" % (i, x, r["lo"], r["hi"]))
    return tot, out
