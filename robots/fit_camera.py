"""Fits the orthographic 3/4 camera to analyst-idle, once: yaw, pitch, scale and shift only, by landmarks of the
frozen head (top of the helmet, its rim under the visor, its sides, the two eyes) and the floor under the toes.

    python fit_camera.py <evaluated.npz>      (the model's points, dumped from Blender; prints the fit)

The result is written into robot_params.json by hand (camera.three_quarter) and frozen there.
"""
import importlib.util
import os
import sys
from math import radians, sin, cos

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("measure", os.path.join(HERE, "measure.py"))
M = importlib.util.module_from_spec(spec)
spec.loader.exec_module(M)


def frame(yaw, pitch):
    a, e = radians(yaw), radians(pitch)
    back = np.array([sin(a) * cos(e), -cos(a) * cos(e), sin(e)])
    right = np.array([cos(a), sin(a), 0.0])
    return right, np.cross(back, right)


def sprite_marks(name="analyst"):
    rgba, sc = M.sprite(name)
    c = M.classify(rgba)
    m = M.read(c, sc)
    rows = slice(m["y_top"], m["y_rim"] + 1)
    e = M.eyes_of(c)
    return dict(top=float(m["y_top"]), rim=m["y_rim"] + 1.0, floor=m["y_floor"] + 1.0, left=float(np.nanmin(m["L"][rows])),
                right=float(np.nanmax(m["R"][rows])) + 1.0, axis=m["x0"] + 0.5,
                eye0x=e[0]["cx"], eye0y=e[0]["cy"], eye1x=e[1]["cx"], eye1y=e[1]["cy"])


def model_marks(V, p):
    yaw, pitch, s, ox, oy = p
    right, up = frame(yaw, pitch)
    u = lambda P: ox + s * (P @ right)
    v = lambda P: oy - s * (P @ up)
    head = np.vstack([V["Helmet"], V["Ear.L"], V["Ear.R"]])
    legs = np.vstack([V["Leg.L"], V["Leg.R"]])
    eyes = sorted(((u(c), v(c)) for c in (V[n][V[n + "_glow"] > 0.9].mean(0) for n in ("Eye.L", "Eye.R"))))
    return dict(top=v(V["Helmet"]).min(), rim=v(V["Helmet"]).max(), floor=v(legs).max(), left=u(head).min(), right=u(head).max(),
                axis=ox, eye0x=eyes[0][0], eye0y=eyes[0][1], eye1x=eyes[1][0], eye1y=eyes[1][1])


WEIGHT = dict(axis=0.5)


def cost(V, p, T):
    m = model_marks(V, p)
    return sum(WEIGHT.get(k, 1.0) * (m[k] - T[k]) ** 2 for k in T)


def nelder_mead(f, x0, step, iters=4000):
    n = len(x0)
    S = [np.array(x0, float)] + [np.array(x0, float) + np.eye(n)[i] * step[i] for i in range(n)]
    F = [f(x) for x in S]
    for _ in range(iters):
        o = np.argsort(F)
        S, F = [S[i] for i in o], [F[i] for i in o]
        if F[-1] - F[0] < 1e-10:
            break
        c = np.mean(S[:-1], axis=0)
        xr = c + (c - S[-1])
        fr = f(xr)
        if fr < F[0]:
            xe = c + 2 * (c - S[-1])
            fe = f(xe)
            S[-1], F[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < F[-2]:
            S[-1], F[-1] = xr, fr
        else:
            xc = c + 0.5 * (S[-1] - c)
            fc = f(xc)
            if fc < F[-1]:
                S[-1], F[-1] = xc, fc
            else:
                S = [S[0]] + [S[0] + 0.5 * (x - S[0]) for x in S[1:]]
                F = [F[0]] + [f(x) for x in S[1:]]
    return S[0], F[0]


if __name__ == "__main__":
    V = dict(np.load(sys.argv[1]))
    T = sprite_marks()
    best = None
    for yaw0 in (20, 30, 40):
        for pitch0 in (5, 12, 20):
            p, c = nelder_mead(lambda x: cost(V, x, T), [yaw0, pitch0, 180.0, 85.0, 280.0], [5, 5, 10, 5, 5])
            if best is None or c < best[1]:
                best = (p, c)
    p, c = best
    m = model_marks(V, p)
    Hm = 0.5917
    print("yaw %.2f  pitch %.2f  px_per_h %.3f  origin_px (%.2f, %.2f)   cost %.2f" % (p[0], p[1], p[2] * Hm, p[3], p[4], c))
    print("%-7s %8s %8s %7s" % ("mark", "sprite", "model", "diff"))
    for k in T:
        print("%-7s %8.1f %8.1f %+7.2f" % (k, T[k], m[k], m[k] - T[k]))
