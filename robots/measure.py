"""The protocol's measurements: the model's 3/4 picture against the nine clean sprites, in numbers.

Inside Blender (the scene built by build_robot.py):

    ns = {}
    p = r"...\\robots\\measure.py"
    exec(compile(open(p, encoding="utf-8").read(), p, "exec"), ns)
    rep = ns["measure"]("v00")        # renders, measures, writes robots/versions/v00/*

Outside Blender (python with Pillow) it measures the sprites alone:  python measure.py

One reading of a picture serves both: a picture is first turned into classes of pixels (helmet colour, visor
and joints black, eye, white, other), the model's own flat render the same way, and the same code then finds
the same landmarks in both. Everything is in the sprite's pixels; h is the helmet's height in the picture (its
top without the antenna down to its rim under the visor), so every ratio is one seen by the 3/4 camera.
"""
import json
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(sys._getframe().f_code.co_filename))
SPRITES = os.path.normpath(os.path.join(HERE, "..", "frontend", "public", "piecesV2"))
NAMES = ["analyst", "developer", "critic", "layout-reviewer", "text-reviewer", "researcher", "incident-check", "qa", "analyst-plain"]
BG, WHITE, BLACK, COLOUR, EYE, OTHER = range(6)
try:
    import bpy
except ImportError:
    bpy = None


# ---------------------------------------------------------------- pictures in and out
def load_rgba(path):
    """A picture as rows from the top, RGBA 0..1."""
    if bpy is None:
        from PIL import Image
        return np.asarray(Image.open(path).convert("RGBA"), dtype=np.float32) / 255.0
    im = bpy.data.images.load(path, check_existing=False)
    try:
        im.colorspace_settings.name = "Non-Color"  # the file's own numbers, not made linear
    except TypeError:
        pass
    w, h = im.size
    px = np.empty(w * h * 4, dtype=np.float32)
    im.pixels.foreach_get(px)
    bpy.data.images.remove(im)
    return px.reshape(h, w, 4)[::-1].copy()


def save_rgb(path, arr):
    """arr: rows from the top, RGB or RGBA, 0..255."""
    arr = np.asarray(arr, dtype=np.uint8)
    if bpy is None:
        from PIL import Image
        Image.fromarray(arr).save(path)
        return path
    h, w = arr.shape[:2]
    if arr.shape[2] == 3:
        arr = np.dstack([arr, np.full((h, w), 255, np.uint8)])
    im = bpy.data.images.new("_out", w, h, alpha=True)
    try:
        im.colorspace_settings.name = "Non-Color"
    except TypeError:
        pass
    im.pixels.foreach_set((arr[::-1].astype(np.float32) / 255.0).ravel())
    im.filepath_raw, im.file_format = path, "PNG"
    im.save()
    bpy.data.images.remove(im)
    return path


def nearest(arr, k):
    """Larger by a whole number, nearest neighbour."""
    return np.repeat(np.repeat(arr, k, axis=0), k, axis=1)


# ---------------------------------------------------------------- a picture as classes of pixels
def classify(rgba):
    r, g, b, a = (rgba[..., i] for i in range(4))
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    d = np.maximum(mx - mn, 1e-6)
    s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    op = a > 0.5
    c = np.zeros(mx.shape, np.uint8)
    c[op] = OTHER
    c[op & (s < 0.16) & (mx > 0.72)] = WHITE
    c[op & (mx < 0.27)] = BLACK
    c[op & (s > 0.42) & (mx >= 0.27)] = COLOUR
    c[op & (s > 0.25) & (mx > 0.7) & (hue > 150) & (hue < 200)] = EYE
    return c


def blobs(mask):
    """Connected pieces of a mask (4 neighbours), largest first: lists of (y, x) arrays."""
    lab = np.zeros(mask.shape, np.int32)
    out, H, W = [], *mask.shape
    for y0, x0 in zip(*np.nonzero(mask)):
        if lab[y0, x0]:
            continue
        n = len(out) + 1
        stack, ys, xs = [(y0, x0)], [], []
        lab[y0, x0] = n
        while stack:
            y, x = stack.pop()
            ys.append(y)
            xs.append(x)
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < H and 0 <= xx < W and mask[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n
                    stack.append((yy, xx))
        out.append((np.array(ys), np.array(xs)))
    return sorted(out, key=lambda b: -len(b[0]))


def runs(row):
    """The runs of True in a row: [(first, last)]."""
    d = np.diff(np.concatenate([[0], row.astype(np.int8), [0]]))
    return list(zip(np.nonzero(d == 1)[0], np.nonzero(d == -1)[0] - 1))


def read(c, scarf=None, hat=False, k=1):
    """The landmarks of a picture given as classes (and the scarf's mask, where there is one), in the picture's
    own pixels; k of them make one pixel of a sprite."""
    Hh, Ww = c.shape
    scarf = np.zeros(c.shape, bool) if scarf is None else scarf
    body = (c > 0) & ~scarf
    m = {"k": k}
    width = (c > 0).sum(1)
    # the visor: the largest black piece
    vy, vx = blobs(c == BLACK)[0]
    m["visor"] = [int(vx.min()), int(vy.min()), int(vx.max()), int(vy.max())]
    # the helmet's top: the first row whose coloured run is wide (the antenna's ball and base are narrow) ...
    col_w = (c == COLOUR).sum(1) + (c == OTHER).sum(1) * int(hat)
    top = int(np.nonzero(col_w >= 0.2 * width.max())[0][0])
    shell = ((c > 0) & (c != BLACK)).sum(1)  # ... and up over its pale highlight, to the antenna's black base and stalk
    while top > 0 and shell[top - 1] >= 0.08 * width.max():
        top -= 1
    m["y_top"] = top
    # the head's axis: the antenna's base, the black just over the dome
    by, bx = np.nonzero(c[max(top - 4 * k, 0):top + 1] == BLACK)
    m["x0"] = float(bx.mean()) if len(bx) else float(np.nonzero(c[top] > 0)[0].mean())
    # the rim: under the visor, where the helmet's colour ends (the lowest such place across the visor)
    x_lo, x_hi = (int(v) for v in np.percentile(vx, [20, 80]))
    rim = []
    for x in range(x_lo, x_hi + 1, k):
        y = int(vy[vx == x].max()) + 1
        while y < Hh and c[y, x] in (BLACK, OTHER) and not scarf[y, x] and y - vy.max() < 4 * k:
            y += 1  # the visor's soft edge
        y1 = y
        while y1 < Hh and c[y1, x] == COLOUR and not scarf[y1, x]:
            y1 += 1
        if y1 > y:
            rim.append(y1 - 1)
    m["y_rim"] = int(np.percentile(rim, 90))
    m["y_floor"] = int(np.nonzero(body.sum(1) > 0)[0][-1])
    m["h"] = m["y_rim"] - m["y_top"] + 1
    # the two legs: the white runs a little over the floor; up each of them to the black ring of the hip
    B = m["y_floor"] - m["y_rim"]
    hips, legs = [], []
    y_leg = m["y_floor"] - int(round(0.30 * B))
    for a, b in sorted(runs(body[y_leg]), key=lambda r: r[0] - r[1])[:2]:
        legs.append((int(a), int(b)))
    legs.sort()
    m["legs_at"], m["legs"] = y_leg, legs
    m["xb"] = (legs[0][1] + legs[1][0] + 1) / 2  # the body's axis: the middle of the gap between the legs
    for a, b in legs:
        tops = []
        for x in range(a + (b - a) // 4, b - (b - a) // 4 + 1, k):
            y = y_leg
            while y > m["y_rim"] and c[y, x] != BLACK:
                y -= 1
            y1 = y
            while y1 > m["y_rim"] and c[y1, x] == BLACK:
                y1 -= 1
            if m["y_rim"] < y1 < y and y - y1 <= 0.12 * B and y_leg - y <= 0.3 * B:
                tops.append((y1 + 1, y))
        if tops:
            hips.append(dict(x=(a + b) / 2, top=float(np.median([t[0] for t in tops])), bottom=float(np.median([t[1] for t in tops])), n=len(tops)))
    m["hips"] = hips
    m["y_hip"] = float(np.mean([hp["top"] for hp in hips])) if hips else None
    # the outline row by row: its left and right edge; a row is not to be trusted where the scarf's ring lies
    xi = int(m["x0"])
    ring = np.array([bool(scarf[y, max(xi - 6 * k, 0):xi + 6 * k + 1].any()) for y in range(Hh)])
    L, R = np.full(Hh, np.nan), np.full(Hh, np.nan)
    for y in range(Hh):
        xs = np.nonzero(body[y])[0]
        if len(xs) and not ring[y]:
            L[y], R[y] = xs[0], xs[-1]
    m["L"], m["R"], m["ring_rows"], m["body"] = L, R, ring, body
    # the dark neck seen under the rim, on the axis
    neck = []
    for x in range(xi - 3 * k, xi + 3 * k + 1, k):
        y = m["y_rim"] + 1
        while y < Hh and c[y, x] != WHITE and not scarf[y, x] and c[y, x] != BG:
            y += 1
        neck.append(y - m["y_rim"] - 1)
    m["neck"] = float(np.median(neck))
    return m


def eyes_of(c):
    """The two eyes of a picture given as classes: the two largest cyan pieces on the visor (the largest black
    piece; a helmet's green running into its blue is cyan as well), the left one first."""
    vy, vx = blobs(c == BLACK)[0]
    on = [b for b in blobs(c == EYE) if vx.min() < b[1].mean() < vx.max() and vy.min() < b[0].mean() < vy.max()]
    eyes = sorted(on[:2], key=lambda b: b[1].mean())
    return [dict(cx=float(x.mean()) + 0.5, cy=float(y.mean()) + 0.5, w=int(x.max() - x.min() + 1), h=int(y.max() - y.min() + 1),
                 area=int(len(x))) for y, x in eyes]


def piece(mask, seed, reach=4):
    """The connected piece of a mask at a point (or the nearest to it within `reach`): its (ys, xs)."""
    x0, y0 = int(round(seed[0])), int(round(seed[1]))
    if not mask[y0, x0]:
        ys, xs = np.nonzero(mask[max(y0 - reach, 0):y0 + reach + 1, max(x0 - reach, 0):x0 + reach + 1])
        if not len(ys):
            return None
        i = np.argmin((ys - min(y0, reach)) ** 2 + (xs - min(x0, reach)) ** 2)
        y0, x0 = max(y0 - reach, 0) + int(ys[i]), max(x0 - reach, 0) + int(xs[i])
    seen = np.zeros(mask.shape, bool)
    seen[y0, x0] = True
    stack, ys, xs = [(y0, x0)], [], []
    while stack:
        y, x = stack.pop()
        ys.append(y)
        xs.append(x)
        for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= yy < mask.shape[0] and 0 <= xx < mask.shape[1] and mask[yy, xx] and not seen[yy, xx]:
                seen[yy, xx] = True
                stack.append((yy, xx))
    return np.array(ys), np.array(xs)


def strip_thickness(ys, xs):
    """How thick a band of pixels is across itself (as a straight strip would be)."""
    if len(ys) < 3:
        return 0.0
    ev = np.linalg.eigvalsh(np.cov(np.vstack([xs, ys]).astype(float)))
    return float(np.sqrt(12 * max(ev[0], 0.0)))


# ---------------------------------------------------------------- the sprites
def sprite(name):
    rgba = load_rgba(os.path.join(SPRITES, name + "-idle.webp"))
    sc = load_rgba(os.path.join(SPRITES, name + "-idle.scarf.webp"))[..., 3] > 0.5
    return rgba, sc


def marks():
    with open(os.path.join(HERE, "sprite_marks.json"), encoding="utf-8") as f:
        return json.load(f)


def debug_sheet(path, k=4):
    """Every sprite with what was found in it drawn over, to be checked by eye."""
    M = marks() if os.path.exists(os.path.join(HERE, "sprite_marks.json")) else {}
    tiles = []
    for n in NAMES:
        rgba, sc = sprite(n)
        c = classify(rgba)
        m = read(c, sc, hat=M.get(n, {}).get("hat", False))
        img = (rgba[..., :3] * 255 * rgba[..., 3:4] + 60 * (1 - rgba[..., 3:4])).astype(np.uint8)
        img[sc] = (img[sc] * 0.6 + np.array([200, 0, 200]) * 0.4).astype(np.uint8)
        big = nearest(img, k)

        def hline(y, col, x0=0, x1=None):
            big[int(y * k + k // 2), int(x0 * k):int((x1 if x1 is not None else c.shape[1]) * k)] = col

        def vline(x, col, y0=0, y1=None):
            big[int(y0 * k):int((y1 if y1 is not None else c.shape[0]) * k), int(x * k + k // 2)] = col

        hline(m["y_top"], (255, 0, 0))
        hline(m["y_rim"], (255, 0, 0))
        hline(m["y_floor"], (255, 0, 0))
        vline(m["x0"], (255, 255, 0), 0, m["y_rim"])
        for hp in m["hips"]:
            hline(hp["top"], (0, 255, 0), hp["x"] - 12, hp["x"] + 12)
            hline(hp["bottom"], (0, 160, 255), hp["x"] - 12, hp["x"] + 12)
        for a, b in m["legs"]:
            hline(m["legs_at"], (255, 128, 0), a, b + 1)
        m["eyes"] = eyes_of(c)
        for e in m["eyes"]:
            x0, y0 = e["cx"] - e["w"] / 2, e["cy"] - e["h"] / 2
            big[int(y0 * k):int((y0 + e["h"]) * k), [int(x0 * k), int((x0 + e["w"]) * k)]] = (255, 0, 255)
        for y in range(c.shape[0]):
            for edge in (m["L"][y], m["R"][y]):
                if not np.isnan(edge):
                    big[y * k:(y + 1) * k, int(edge) * k + k // 2] = (0, 255, 0)
        canvas = np.full((300 * k, 210 * k, 3), 60, np.uint8)
        canvas[:big.shape[0], :big.shape[1]] = big
        tiles.append(canvas)
        print(n, {key: (round(v, 1) if isinstance(v, float) else v) for key, v in m.items() if key not in ("L", "R", "ring_rows", "eyes", "body")},
              [(round(e["cx"], 1), round(e["cy"], 1), e["w"], e["h"]) for e in m["eyes"]])
    for i, part in enumerate((tiles[:5], tiles[5:])):
        save_rgb(path.replace(".png", "_%d.png" % i), np.hstack(part))


# ---------------------------------------------------------------- what is measured in a read picture
def _ok(y, side, bad, k):
    return not any(a * k <= y <= b * k for a, b in (bad or {}).get(side, []))


def auto_values(m, eyes, h, bad=None, hat=False, no_head=False):
    """What is found without any hint, the same way in a sprite and in the model's picture. h: the helmet's
    height in the picture's pixels. Lengths come out in shares of h."""
    k, v = m["k"], {}
    top, rim, floor, hip = m["y_top"], m["y_rim"] + 1, m["y_floor"] + 1, m["y_hip"]
    L, R, body, xb, xa = m["L"], m["R"], m["body"], m["xb"], m["x0"] + 0.5
    if not hat:
        v["total_h"], v["torso_h"], v["legs_h"] = (floor - top) / h, (hip - rim) / h, (floor - hip) / h
        mid = range(int(top + 0.2 * (rim - top)), int(top + 0.8 * (rim - top)))
        if all(_ok(y, "L", bad, k) and _ok(y, "R", bad, k) for y in mid) and not no_head:
            v["W_h"] = (np.nanmax(R[top:rim]) + 1 - np.nanmin(L[top:rim])) / h
    v["torso_legs"] = (hip - rim) / (floor - hip)
    v["neck_h"] = m["neck"] / h
    for tag, d in (("28", 0.28), ("18", 0.18), ("08", 0.08)):  # the legs, at three heights over the floor
        y = int(round(m["y_floor"] - d * h))
        rr = runs(body[y])
        one = [r for r in rr if r[0] + 0.15 * h <= xb <= r[1] - 0.15 * h]
        if one:  # the boots run into one another here
            if _ok(y, "L", bad, k) and _ok(y, "R", bad, k):
                v["span" + tag], v["gap" + tag] = (one[0][1] - one[0][0] + 1) / h, 0.0
            continue
        far = [r for r in rr if (r[0] + r[1] + 1) / 2 < xb]
        near = [r for r in rr if (r[0] + r[1] + 1) / 2 >= xb]
        if not far or not near:
            continue
        f, n = far[-1], near[0]
        okL, okR = _ok(y, "L", bad, k), _ok(y, "R", bad, k)
        v["gap" + tag] = (n[0] - f[1] - 1) / h
        if okL:
            v["legF" + tag] = (f[1] - f[0] + 1) / h
        if okR:
            v["legN" + tag] = (n[1] - n[0] + 1) / h
        if okL and okR:
            v["span" + tag] = (n[1] - f[0] + 1) / h
    if len(eyes) == 2:
        e0, e1 = eyes
        v["eyeF_aspect"], v["eyeN_aspect"] = e0["h"] / e0["w"], e1["h"] / e1["w"]
        v["eye_h_h"] = (e0["h"] + e1["h"]) / 2 / h
        v["eye_dx_h"] = (e1["cx"] - e0["cx"]) / h
        if not hat:
            v["eye_y_h"] = ((e0["cy"] + e1["cy"]) / 2 - top) / h
    eh, eb = np.linspace(top, rim, 5), np.linspace(rim, floor, 7)
    for i in range(10):  # the outline's two sides in ten belts: four of the head, six of the body
        a, b = (eh[i], eh[i + 1]) if i < 4 else (eb[i - 4], eb[i - 3])
        ys = range(int(round(a)), int(round(b)))
        if (hat or no_head) and i < 4:
            continue
        axis = xa if i < 4 else xb
        for side, arr, sign in (("L", L, -1), ("R", R, 1)):
            vals = [(arr[y] + (1 if sign > 0 else 0) - axis) * sign for y in ys if not np.isnan(arr[y]) and _ok(y, side, bad, k)]
            if len(vals) >= 0.5 * len(ys):
                v["band%s%d" % (side, i)] = float(np.mean(vals)) / h
    return v


def _torso_values(half, m, h, W=None):
    """half: {row: the torso's far half-width there}."""
    v = {}
    if not half:
        return v
    rim, hip = m["y_rim"] + 1, m["y_hip"]
    v["torso_half_max_h"] = max(half.values()) / h
    for tag, f in (("50", 0.5), ("65", 0.65), ("80", 0.8), ("92", 0.92)):
        y = rim + f * (hip - rim)
        near = [half[r] for r in half if abs(r - y) <= 1.5 * m["k"]]
        if near:
            v["torso_half" + tag] = float(np.median(near)) / h
    if W:
        v["torso_w_W"] = 2 * max(half.values()) / W
    return v


def sprite_values(name, M=None):
    """Everything measured in a sprite: {metric: value}, and its read landmarks."""
    M = M or marks()
    mk = M[name]
    rgba, sc = sprite(name)
    c = classify(rgba)
    m = read(c, sc, hat=mk.get("hat", False))
    return rgba, c, m, mk


def sprite_table():
    """{sprite: {metric: value}} for the nine, and what was read in each."""
    M = marks()
    raw = {n: sprite_values(n, M) for n in NAMES}
    hB = np.median([m["h"] / (m["y_floor"] - m["y_rim"]) for n, (_, _, m, mk) in raw.items() if not mk.get("hat")])
    out, reads = {}, {}
    Wh = np.median([w for w in (auto_values(m, [], float(m["h"]), mk.get("bad"), False, bool(mk.get("no_head_bands"))).get("W_h")
                                for n, (_, _, m, mk) in raw.items() if not mk.get("hat")) if w])
    for n, (rgba, c, m, mk) in raw.items():
        hat = bool(mk.get("hat"))
        h = float(m["h"]) if not hat else hB * (m["y_floor"] - m["y_rim"])  # under a hat: by the body's height
        m["h_used"] = h
        v = auto_values(m, eyes_of(c), h, mk.get("bad"), hat, bool(mk.get("no_head_bands")))
        light = m["body"] & (rgba[..., :3].max(-1) > 0.5)
        dark = m["body"] & (rgba[..., :3].max(-1) < 0.45)
        W = v.get("W_h", Wh) * h  # the head's width: its own, or (its sides hidden) the other sprites' share of h
        t = mk.get("torso")
        if t:
            half = {}
            for y in range(t["rows"][0], t["rows"][1] + 1):
                x = t["start_x"]
                if not light[y, x]:
                    continue
                while x > 0 and light[y, x - 1]:
                    x -= 1
                half[y] = m["xb"] - x
            v.update(_torso_values(half, m, h, W))
        for key, far in (("arm_far", True), ("arm_near", False)):
            a = mk.get(key)
            if a:
                v.update(_sprite_arm(light, dark, m, a, far, h))
                v.update(sprite_arm_axes(light, dark, m, a, far, h))
        v.update(leg_axes34(light, rgba[..., 3] > 0.5, m, h, mk.get("bad")))
        for key, far in (("seam_far", True), ("seam_near", False)):
            if key in mk:
                y = mk[key]
                rr = [r for r in runs(m["body"][y]) if ((r[0] + r[1] + 1) / 2 < m["xb"]) == far]
                if rr:
                    a, b = rr[-1] if far else rr[0]
                    cols = m["body"][:, a + (b - a) // 4:b - (b - a) // 4 + 1]
                    bottom = int(np.nonzero(cols.any(1))[0][-1]) + 1
                    v["bootF_h" if far else "bootN_h"] = (bottom - y) / h
        out[n], reads[n] = v, m
    return out, reads


def ring_height(dark, x, y, reach=3):
    """How tall a dark band is at a column, through (or next to) a point; and its middle's row."""
    hs = []
    for xx in (x - 1, x, x + 1):
        col = dark[:, xx]
        ys = [yy for yy in range(y - reach, y + reach + 1) if col[yy]]
        if not ys:
            continue
        y0 = y1 = min(ys, key=lambda yy: abs(yy - y))
        while y0 > 0 and col[y0 - 1]:
            y0 -= 1
        while y1 < len(col) - 1 and col[y1 + 1]:
            y1 += 1
        hs.append((y1 - y0 + 1, (y0 + y1 + 1) / 2))
    if not hs:
        return None
    hs.sort()
    return hs[len(hs) // 2]


def _sprite_arm(light, dark, m, a, far, h):
    pre = "armF_" if far else "armN_"
    rim, hip = m["y_rim"] + 1, m["y_hip"]

    def width(y):  # the arm's own run of light pixels in a row: the outermost one that is no speck
        rr = [r for r in runs(light[y]) if r[1] - r[0] + 1 >= 0.08 * h]
        if not rr:
            return 0
        r = rr[0] if far else rr[-1]
        return r[1] - r[0] + 1

    v = {}
    up = width(a["upper_y"])
    fore = max(width(y) for y in range(a["fore_rows"][0], a["fore_rows"][1] + 1))
    v[pre + "upper_h"], v[pre + "fore_h"] = up / h, fore / h
    ring = ring_height(dark, *a["ring"])
    if ring:
        v[pre + "ring_ratio"] = ring[0] / up
        v[pre + "ring_y_h"] = (ring[1] - rim) / h
    r = int(0.17 * h)
    box = np.zeros(dark.shape, bool)
    box[max(a["hand"][1] - r, 0):a["hand"][1] + r + 1, max(a["hand"][0] - r, 0):a["hand"][0] + r + 1] = True
    hand = piece(dark & box, a["hand"])
    if hand is not None:
        ys, xs = hand
        if far:  # the near hand lies over the leg's dark ring: only its lowest point is its own
            v[pre + "hand_w_h"], v[pre + "hand_h_h"] = (xs.max() - xs.min() + 1) / h, (ys.max() - ys.min() + 1) / h
        v[pre + "hand_low_h"] = (ys.max() + 1 - hip) / h
        v[pre + "len_h"] = (ys.max() + 1 - a["shoulder_y"]) / h
    return v


# ---------------------------------------------------------------- the form: axes, symmetry, smoothness
def line_angle(xs, ys):
    """The angle from the vertical of the line x(y) fitted through points, in degrees; + when x grows going down.
    None with too few points."""
    xs, ys = np.asarray(xs, float), np.asarray(ys, float)
    if len(ys) < 4 or np.ptp(ys) < 3:
        return None
    return float(np.degrees(np.arctan(np.polyfit(ys, xs, 1)[0])))


def _free(opaque, y, x, step, reach=3):
    """Is there background within `reach` pixels from x along the row, going by step (+1 / -1)?"""
    for i in range(1, reach + 1):
        xx = x + step * i
        if xx < 0 or xx >= opaque.shape[1] or not opaque[y, xx]:
            return True
    return False


def leg_axes34(light, opaque, m, h, bad=None):
    """Each leg's axis above its boot, in a 3/4 picture (sprite or model, the same way): the middles of its light
    runs from a little under the hip ring down to 0.30 h over the floor, on the rows where both of its edges are
    free (background just beyond them: no hand, no other leg on it); the angle of the line through them from the
    vertical, + when the leg goes outwards below. Far: the leg on the picture's left."""
    k, xb = m["k"], m["xb"]
    y_lo = int(m["y_floor"] - 0.30 * h)
    out = {}
    for far, key in ((True, "legF_ax34"), (False, "legN_ax34")):
        hp = [x for x in m["hips"] if (x["x"] < xb) == far]
        if not hp:
            continue
        y0 = int(np.ceil(hp[0]["bottom"])) + max(1, int(round(0.03 * h)))
        pts = []
        for y in range(y0, y_lo + 1):
            if not _ok(y, "L" if far else "R", bad, k):
                continue
            rr = [r for r in runs(light[y]) if ((r[0] + r[1] + 1) / 2 < xb) == far and r[1] - r[0] + 1 >= 0.1 * h]
            if not rr:
                continue
            a, b = rr[-1] if far else rr[0]
            if (far and b >= xb) or (not far and a < xb):
                continue  # the two legs run into one another here
            if _free(opaque, y, a, -1) and _free(opaque, y, b, 1):
                pts.append((y, a, b))
        if len(pts) < max(4, 0.4 * (y_lo - y0 + 1)):
            continue
        w = np.array([b - a for _, a, b in pts])
        pts = [p for p, ww in zip(pts, w) if abs(ww - np.median(w)) <= 0.2 * np.median(w)]  # no stray rows
        ang = line_angle([(a + b + 1) / 2 for _, a, b in pts], [y for y, _, _ in pts])
        if ang is not None:
            out[key] = -ang if far else ang
    return out


def _arm_axis_pts(rows, extent, edge=None):
    """The middles of an arm's rows (extent(y) gives (first, last) or None); edge 0 / 1: its first / last pixel
    instead (the far upper arm: its inner side is the torso's outline that hides it, only the outer edge is its own)."""
    xs, ys = [], []
    for y in rows:
        e = extent(y)
        if e:
            xs.append((e[0] + e[1] + 1) / 2 if edge is None else e[edge] + edge)
            ys.append(y)
    return xs, ys


def _arm_angles(pre, up, fo, far):
    """Upper arm, forearm (and the bend seen between them) from their middles, + going outwards below."""
    v = {}
    s = -1 if far else 1
    a1, a2 = line_angle(*up), line_angle(*fo)
    if a1 is not None:
        v[pre + "up_ax34"] = s * a1
    if a2 is not None:
        v[pre + "fo_ax34"] = s * a2
    if a1 is not None and a2 is not None:
        v[pre + "bend34"] = s * (a1 - a2)
    return v


UPPER_FROM = 0.54  # where an arm's upper part is measured from: this share of the way from its top to the ring (as the sprites' marks)


def sprite_arm_axes(light, dark, m, a, far, h):
    """A sprite's arm (its marks): the upper arm from the marked row down to over the ring, the forearm with its
    cuff on the marked rows; middles of the arm's own run of light pixels (the outermost one that is no speck; not
    where it runs into the picture's edge)."""
    def extent(y):
        rr = [r for r in runs(light[y]) if r[1] - r[0] + 1 >= 0.08 * h]
        if not rr:
            return None
        r = rr[0] if far else rr[-1]
        return None if r[0] == 0 or r[1] == light.shape[1] - 1 else r

    ring = ring_height(dark, *a["ring"])
    if not ring:
        return {}
    r_top = int(ring[1] - ring[0] / 2)
    up = _arm_axis_pts(range(a["upper_y"], r_top - 1), extent, 0 if far else None)
    fo = _arm_axis_pts(range(a["fore_rows"][0], a["fore_rows"][1] + 1), extent)
    return _arm_angles("armF_" if far else "armN_", up, fo, far)


def model_arm_axes(c, ids, part, hand, far, pre=None):
    """The model's arm in a picture, by its own pixels: the upper arm from UPPER_FROM of the way from its top to
    the black ring down to over the ring, the forearm and cuff from under the ring to over the hand."""
    A, Hd = ids[part], ids[hand]
    rows = np.nonzero(A.any(1))[0]
    ring = blobs(A & (c == BLACK))
    if not len(rows) or not ring:
        return {}
    ry, _ = ring[0]
    top, r_top, r_bot = int(rows[0]), int(ry.min()), int(ry.max())
    hand_top = int(np.nonzero(Hd.any(1))[0][0]) if Hd.any() else int(rows[-1]) + 1
    white = A & (c == WHITE)

    def extent(y):
        xs = np.nonzero(white[y])[0]
        return (xs[0], xs[-1]) if len(xs) else None

    up = _arm_axis_pts(range(int(top + UPPER_FROM * (r_top - top)), r_top - 1), extent, 0 if far else None)
    fo = _arm_axis_pts(range(r_bot + 2, min(int(rows[-1]), hand_top) - 1), extent)
    return _arm_angles(pre or ("armF_" if far else "armN_"), up, fo, far)


def trace(mask):
    """The outer boundary of the largest piece of a mask, in order round it (Moore neighbour tracing): (ys, xs)."""
    pcs = blobs(mask)
    if not pcs:
        return None
    ys, xs = pcs[0]
    y0, x0 = ys.min() - 1, xs.min() - 1
    M = np.zeros((ys.max() - y0 + 2, xs.max() - x0 + 2), bool)
    M[ys - y0, xs - x0] = True
    D = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]  # clockwise from up
    IDX = {d: i for i, d in enumerate(D)}
    sy = int(np.nonzero(M.any(1))[0][0])
    sx = int(np.nonzero(M[sy])[0][0])
    path, p, db = [(sy, sx)], (sy, sx), 6  # the background pixel last looked at: at first the one on the left
    for _ in range(4 * M.size):
        for i in range(1, 9):
            d = (db + i) % 8
            q = (p[0] + D[d][0], p[1] + D[d][1])
            if M[q]:
                pd = D[(d - 1) % 8]  # the neighbour looked at just before q (background), seen from q
                db = IDX[(pd[0] - D[d][0], pd[1] - D[d][1])]
                p = q
                break
        else:
            break  # a single pixel
        if p == path[0]:
            break
        path.append(p)
    P = np.array(path)
    return P[:, 0] + y0, P[:, 1] + x0


def corners(mask, touch, h_px, frac=0.02, limit=35.0):
    """Where a part's outline turns by more than `limit` degrees within `frac` of its length (none where the part
    touches another: touch is a mask of such places). [(y, x, degrees)] of each such corner, its sharpest point."""
    t = trace(mask)
    if t is None or len(t[0]) < 20:
        return []
    P = np.stack([t[1], t[0]], 1).astype(float)  # (x, y)
    seg = np.linalg.norm(np.diff(np.vstack([P, P[:1]]), axis=0), axis=1)
    cum = np.concatenate([[0], np.cumsum(seg)])
    L = cum[-1]
    s = np.arange(0, L, 1.0)
    Q = np.stack([np.interp(s, cum, np.append(P[:, 0], P[0, 0])), np.interp(s, cum, np.append(P[:, 1], P[0, 1]))], 1)
    n = len(Q)
    half = max(3, int(round(frac * L / 2)))
    a = Q - np.roll(Q, half, 0)
    b = np.roll(Q, -half, 0) - Q
    turn = np.degrees(np.abs(np.arctan2(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0], (a * b).sum(1))))
    qi = np.clip(np.round(Q[:, 1]).astype(int), 0, touch.shape[0] - 1), np.clip(np.round(Q[:, 0]).astype(int), 0, touch.shape[1] - 1)
    tch = touch[qi]
    near = np.zeros(n, bool)  # a window touching another part anywhere
    for d in range(-half, half + 1):
        near |= np.roll(tch, d)
    bad = (turn > limit) & ~near
    if not bad.any():
        return []
    out, i0 = [], int(np.argmin(bad)) if not bad.all() else 0
    run = []
    for j in range(n + 1):
        i = (i0 + j) % n
        if j < n and bad[i]:
            run.append(i)
        elif run:
            k = max(run, key=lambda r: turn[r])
            out.append((float(Q[k, 1]), float(Q[k, 0]), float(turn[k])))
            run = []
    return out


def dilate(mask, r):
    out = mask.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dy or dx:
                out |= np.roll(np.roll(mask, dy, 0), dx, 1)
    return out


def summary(table):
    """{metric: (median, lowest, highest, how many sprites, their values)}."""
    out = {}
    for key in sorted({k for v in table.values() for k in v}):
        vals = {n: v[key] for n, v in table.items() if v.get(key) is not None}
        xs = list(vals.values())
        out[key] = dict(med=float(np.median(xs)), lo=float(min(xs)), hi=float(max(xs)), n=len(xs), by=vals)
    return out


def legible(mask, xb, rim, hip, floor, px, sides="LR"):
    """The gaps of an outline, in sprite pixels (px of them to one of the mask's): between each arm and the
    torso (the widest it gets from a little under the rim down to the hips, and over how many rows it is 3 px
    or more), and between the legs."""
    out = dict(gap_far=0, rows_far=0, gap_near=0, rows_near=0, gap_legs=0, rows_legs=0)
    for y in range(int(rim + 0.15 * (hip - rim)), int(floor)):
        rr = [r for r in runs(mask[y]) if (r[1] - r[0] + 1) * px >= 3]
        for (a0, a1), (b0, b1) in zip(rr, rr[1:]):
            g = (b0 - a1 - 1) * px
            mid = (a1 + b0 + 1) / 2
            if y >= hip:
                key = "legs" if abs(mid - xb) <= 0.12 * (floor - rim) else None
            else:
                key = "far" if mid < xb else "near"
            if key:
                out["gap_" + key] = max(out["gap_" + key], int(g))
                out["rows_" + key] += int(g >= 3) * px
    if "L" not in sides:
        out["gap_far"] = out["rows_far"] = None
    if "R" not in sides:
        out["gap_near"] = out["rows_near"] = None
    return out


def iou(a, b):
    u = (a | b).sum()
    return float((a & b).sum() / u) if u else 0.0


def fit_to(mask, shape):
    """A mask cut to its own box and stretched to a size (nearest neighbour)."""
    ys, xs = np.nonzero(mask)
    crop = mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    yi = (np.arange(shape[0]) * crop.shape[0] / shape[0]).astype(int)
    xi = (np.arange(shape[1]) * crop.shape[1] / shape[1]).astype(int)
    return crop[yi][:, xi]


# ---------------------------------------------------------------- the model's pictures (inside Blender)
def params():
    with open(os.path.join(HERE, "robot_params.json"), encoding="utf-8") as f:
        return json.load(f)


def project(P, cam=None):
    """Points of the world as the frozen 3/4 camera sees them: (u, v) in the sprite's pixels."""
    from math import radians, sin, cos
    c = cam or params()["camera"]["three_quarter"]
    a, e = radians(c["yaw_deg"]), radians(c["pitch_deg"])
    back = np.array([sin(a) * cos(e), -cos(a) * cos(e), sin(e)])
    right = np.array([cos(a), sin(a), 0.0])
    up = np.cross(back, right)
    s = c["px_per_h"] / params()["meta"]["h_m"]
    P = np.asarray(P, float)
    return c["origin_px"][0] + s * (P @ right), c["origin_px"][1] - s * (P @ up)


def world_verts(ob, with_mat=False):
    dg = bpy.context.evaluated_depsgraph_get()
    e = ob.evaluated_get(dg)
    me = e.to_mesh()
    co = np.empty(len(me.vertices) * 3, dtype=np.float32)
    me.vertices.foreach_get("co", co)
    Mw = np.array(ob.matrix_world)
    w = co.reshape(-1, 3).astype(np.float64) @ Mw[:3, :3].T + Mw[:3, 3]
    e.to_mesh_clear()
    return w


def robot_meshes():
    return [o for o in bpy.data.collections["Robot"].objects if o.type == "MESH"]


def _srgb(x):
    return 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055


def flat_render(path, by_object=False):
    """The robot in flat colours, nothing behind it (Workbench): by its materials, or every part a colour of
    its own. Returns the picture, and for by_object {part: its mask}."""
    sc = bpy.context.scene
    sh = sc.display.shading
    keep = dict(engine=sc.render.engine, light=sh.light, color_type=sh.color_type, aa=sc.display.render_aa,
                dither=sc.render.dither_intensity, path=sc.render.filepath, film=sc.render.film_transparent)
    extra = {k: getattr(sh, k) for k in ("show_shadows", "show_cavity", "show_object_outline", "show_specular_highlight", "show_xray")
             if hasattr(sh, k)}
    cols, old = {}, {}
    try:
        try:
            sc.render.engine = "BLENDER_WORKBENCH"
        except TypeError as e:
            raise RuntimeError("no Workbench engine: %s" % e)
        for k, val in (("light", "FLAT"), ("color_type", "OBJECT" if by_object else "MATERIAL")):
            try:
                setattr(sh, k, val)
            except TypeError as e:
                raise RuntimeError("shading.%s: %s" % (k, e))
        for k in extra:
            setattr(sh, k, False)
        try:
            sc.display.render_aa = "OFF"
        except TypeError as e:
            print("render_aa:", e)
        sc.render.dither_intensity, sc.render.film_transparent, sc.render.filepath = 0.0, True, path
        if by_object:
            lv = (0.05, 0.3, 0.65, 1.0)
            for i, ob in enumerate(robot_meshes()):
                col = (lv[i % 4], lv[(i // 4) % 4], lv[(i // 16) % 4] if i >= 16 else lv[(i * 3 + 1) % 4])
                old[ob.name], cols[ob.name] = tuple(ob.color), col
                ob.color = (*col, 1.0)
        bpy.ops.render.render(write_still=True)
    finally:
        for name, col in old.items():
            bpy.data.objects[name].color = col
        sc.render.engine = keep["engine"]
        sh.light, sh.color_type = keep["light"], keep["color_type"]
        for k, val in extra.items():
            setattr(sh, k, val)
        sc.display.render_aa = keep["aa"]
        sc.render.dither_intensity, sc.render.filepath, sc.render.film_transparent = keep["dither"], keep["path"], keep["film"]
    rgba = load_rgba(path)
    if not by_object:
        return rgba
    masks = {}
    for name, col in cols.items():
        want = np.array([_srgb(x) for x in col])
        masks[name] = (np.abs(rgba[..., :3] - want).max(-1) < 0.03) & (rgba[..., 3] > 0.5)
    return rgba, masks


def model_values(c, ids, eyes, m):
    """Everything measured in the model's picture, as in a sprite's; where a sprite needs a hint by hand
    (which pixels are the torso, an arm, a hand), the model's parts are known."""
    k, h = m["k"], float(m["h"])
    v = auto_values(m, eyes, h)
    W = v["W_h"] * h
    T = ids["Torso"]
    half = {}
    for y in range(m["y_rim"] + 1, int(m["y_hip"])):
        xs = np.nonzero(T[y])[0]
        if len(xs):
            half[y] = m["xb"] - xs[0]
    v.update(_torso_values(half, m, h, W))
    rim, hip = m["y_rim"] + 1, m["y_hip"]
    for pre, arm, hand in (("armF_", "Arm.R", "Hand.R"), ("armN_", "Arm.L", "Hand.L")):
        A, Hd = ids[arm], ids[hand]
        rows = np.nonzero(A.any(1))[0]
        ring = blobs(A & (c == BLACK))
        if not len(rows) or not ring or not Hd.any():
            continue
        ry, rx = ring[0]
        up = int(A[int(round((rows[0] + ry.min()) / 2))].sum())
        hy, hx = np.nonzero(Hd)
        fore = max(int((A & (c == WHITE))[y].sum()) for y in range(int(ry.max()) + 1, int(rows[-1]) + 1))
        v[pre + "upper_h"], v[pre + "fore_h"] = up / h, fore / h
        rg = ring_height(A & (c == BLACK), int(rx.mean()), int(ry.mean()), 3 * k)
        if rg:
            v[pre + "ring_ratio"] = rg[0] / up
            v[pre + "ring_y_h"] = (rg[1] - rim) / h
        if pre == "armF_":
            v[pre + "hand_w_h"], v[pre + "hand_h_h"] = (hx.max() - hx.min() + 1) / h, (hy.max() - hy.min() + 1) / h
        v[pre + "hand_low_h"] = (hy.max() + 1 - hip) / h
        v[pre + "len_h"] = (hy.max() + 1 - rows[0]) / h
    v.update(leg_axes34(c == WHITE, c > 0, m, h))
    v.update(model_arm_axes(c, ids, "Arm.R", "Hand.R", True))
    v.update(model_arm_axes(c, ids, "Arm.L", "Hand.L", False))
    # a boot's height, as in a sprite: from its seam (where the seam's front is seen, in the middle of the leg)
    # down to the boot's lowest point under the middle half of the leg there
    P = params()
    seam = P["leg"].get("seam_z", {}).get("v", 0.0) or P["leg"].get("boot_top", {}).get("v", 0.0)  # no seam: the boot's top
    if seam > 0:
        Hm, cam = P["meta"]["h_m"], P["camera"]["three_quarter"]
        zs = (seam - P["leg"]["foot"]["v"]) * Hm
        for key, leg in (("bootF_h", "Leg.R"), ("bootN_h", "Leg.L")):
            V = world_verts(bpy.data.objects[leg])
            ring = V[np.abs(V[:, 2] - zs) < 0.004 * Hm]
            if not len(ring):
                continue
            pu, pv = project(ring, cam)
            mid = (pu > pu.min() + 0.25 * (pu.max() - pu.min())) & (pu < pu.max() - 0.25 * (pu.max() - pu.min()))
            y = int(round((pv[mid].max() + cam["pad_px"]) * k))
            xs = np.nonzero(ids[leg][y])[0]
            if not len(xs):
                continue
            a, b = xs[0], xs[-1]
            cols = ids[leg][:, a + (b - a) // 4:b - (b - a) // 4 + 1]
            v[key] = (int(np.nonzero(cols.any(1))[0][-1]) + 1 - y) / h
    return v


def _clusters(xs, gap=3):
    out = []
    for x in xs:
        if out and x - out[-1][-1] <= gap:
            out[-1].append(x)
        else:
            out.append([x])
    return [(c[0] + c[-1]) / 2 for c in out]


def drawing_values():
    """The user's drawing: compare_front_outline.png, its left panel (their front screenshot with red lines). The
    inner edge of each upper arm (the line along the arm, under the shoulder's), each leg's two edges above the
    boot: angles from the vertical (+ going outwards below) and the leg's lopsidedness, in the screenshot's h."""
    rgba = load_rgba(os.path.join(HERE, "compare_front_outline.png"))
    a = rgba[38:768, 10:452, :3]
    red = (a[..., 0] > 190 / 255) & (a[..., 1] < 70 / 255) & (a[..., 2] < 70 / 255)
    mx, mn = a.max(-1), a.min(-1)
    col = ((mx - mn) / np.maximum(mx, 1e-6) > 0.45) & (mx > 90 / 255)
    rim = 385
    cw = col[:rim].sum(1)
    top = int(np.nonzero(cw >= 0.2 * cw.max())[0][0])
    h = float(rim - top)
    red[:rim + 10] = False
    red[red.sum(1) > 120] = False
    ys, xs = np.nonzero(red)
    keep = ~((ys >= 688) & (np.abs(xs - 221) <= 13))
    red = np.zeros_like(red)
    red[ys[keep], xs[keep]] = True
    mid = 232  # the screenshot's middle (the viewport's axis line)
    v = {"h_px": h}
    arms = {"L": ([], []), "R": ([], [])}
    for y in range(430, 500):
        cl = _clusters(np.nonzero(red[y])[0])
        lc, rc = [x for x in cl if x < mid], [x for x in cl if x > mid]
        if lc:
            arms["L"][0].append(lc[-1]); arms["L"][1].append(y)
        if rc:
            arms["R"][0].append(rc[0]); arms["R"][1].append(y)
    angs = []
    for side, (xx, yy) in arms.items():
        an = line_angle(xx, yy)
        if an is not None:
            angs.append(-an if side == "L" else an)
    v["arm_inner_front"] = float(np.mean(angs)) if angs else None
    v["arm_inner_front_each"] = angs
    rows = [y for y in range(540, 720) if red[y].any()]
    floor = max(rows)
    legs = {"L": [], "R": []}
    for y in rows:
        cl = _clusters(np.nonzero(red[y])[0])
        lc, rc = [x for x in cl if x < mid], [x for x in cl if x > mid]
        if len(lc) == 2:
            legs["L"].append((y, lc[0], lc[1]))
        if len(rc) == 2:
            legs["R"].append((y, rc[0], rc[1]))
    y_lo = floor - 0.30 * h
    for side, pts in legs.items():
        if not pts:
            continue
        y0 = pts[0][0] + 0.03 * h
        pts = [p for p in pts if y0 <= p[0] <= y_lo]
        midx = np.array([(p[1] + p[2]) / 2 for p in pts])
        an = line_angle(midx, [p[0] for p in pts])
        v["leg_ax_front_" + side] = (-an if side == "L" else an) if an is not None else None
        v["leg_asym_" + side] = float(np.abs(midx - midx.mean()).max() * 2 / h)
    return v


def drawing_lines():
    """The user's red lines, each as [(row, x)] in their screenshot's panel, and the screenshot's head box (its
    colourful pixels over the rim: ears, helmet, the antenna's ball) and h."""
    rgba = load_rgba(os.path.join(HERE, "compare_front_outline.png"))
    a = rgba[38:768, 10:452, :3]
    red = (a[..., 0] > 190 / 255) & (a[..., 1] < 70 / 255) & (a[..., 2] < 70 / 255)
    mx, mn = a.max(-1), a.min(-1)
    col = ((mx - mn) / np.maximum(mx, 1e-6) > 0.45) & (mx > 90 / 255)
    rim = 385
    col[rim:] = False
    cw = col.sum(1)
    top = int(np.nonzero(cw >= 0.2 * cw.max())[0][0])
    ys, xs = np.nonzero(col)
    box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1)
    red[:rim + 10] = False
    red[red.sum(1) > 120] = False
    ys, xs = np.nonzero(red)
    keep = ~((ys >= 688) & (np.abs(xs - 221) <= 13))
    red = np.zeros_like(red)
    red[ys[keep], xs[keep]] = True
    mid = 232
    L = {k: [] for k in ("arm_in_L", "arm_in_R", "arm_out_L", "arm_out_R", "leg_out_L", "leg_in_L", "leg_in_R", "leg_out_R")}
    for y in range(rim + 10, 500):
        cl = _clusters(np.nonzero(red[y])[0])
        lc, rc = [x for x in cl if x < mid], [x for x in cl if x > mid]
        if y >= 430:  # under the shoulders: the outer lines have ended or run on as the arms' outer edges
            if len(lc) == 2:
                L["arm_out_L"].append((y, lc[0]))
            if lc:
                L["arm_in_L"].append((y, lc[-1]))
            if len(rc) == 2:
                L["arm_out_R"].append((y, rc[-1]))
            if rc:
                L["arm_in_R"].append((y, rc[0]))
        else:
            if lc:
                L["arm_out_L"].append((y, lc[0]))
            if rc:
                L["arm_out_R"].append((y, rc[-1]))
    for y in range(540, 720):
        cl = _clusters(np.nonzero(red[y])[0])
        lc, rc = [x for x in cl if x < mid], [x for x in cl if x > mid]
        if len(lc) == 2:
            L["leg_out_L"].append((y, lc[0]))
            L["leg_in_L"].append((y, lc[1]))
        if len(rc) == 2:
            L["leg_in_R"].append((y, rc[0]))
            L["leg_out_R"].append((y, rc[1]))
    floor = max(y for k in L for y, _ in L[k] if k.startswith("leg"))
    return L, box, float(rim - top), floor


RED_REF = os.path.join(HERE, "versions", "red_lines_v17.json")


def red_lines(out):
    """The model's edges against the user's red lines, where the lines were drawn: a render from the camera fitted
    to their screenshot, placed by the head (its width, left edge and top, the head being frozen), each red pixel
    against the model's edge in its row. Per line: the mean signed distance (+ the model further out) and the
    largest, in the screenshot's h. A leg's lines are taken apart at 0.30 h over the floor: above the boot, the boot."""
    L, hb, h, floor = drawing_lines()
    res = tuple(params()["camera"]["shot"]["res"])
    c, ids = _view_render("Camera.Shot", out, "shot", res)
    ys, xs = np.nonzero(c == COLOUR)
    head = ys < np.nonzero(ids["Torso"].any(1))[0][0]
    mb = (xs[head].min(), ys[head].min(), xs[head].max() + 1)
    s = (hb[2] - hb[0]) / (mb[2] - mb[0])
    opaque = c > 0
    # in the screenshot the robot's right is on the left: Arm.R, Leg.R
    which = {"arm_in_L": ("Arm.R", "right"), "arm_in_R": ("Arm.L", "left"), "arm_out_L": (None, "left"), "arm_out_R": (None, "right"),
             "leg_out_L": ("Leg.R", "left"), "leg_in_L": ("Leg.R", "right"), "leg_in_R": ("Leg.L", "left"), "leg_out_R": ("Leg.L", "right")}
    res_ = {}
    for key, pts in L.items():
        part, edge = which[key]
        outward = -1 if key.endswith("_L") else 1
        # a leg's lines: not the sole's curve (under 0.08 h the two lines turn into one another)
        groups = {"": pts} if key.startswith("arm") else {"_top": [p for p in pts if p[0] < floor - 0.30 * h],
                                                           "_boot": [p for p in pts if floor - 0.30 * h <= p[0] < floor - 0.08 * h]}
        if part:
            wid = {y: ids[part][y].sum() for y in range(c.shape[0]) if ids[part][y].any()}
            med = np.median(list(wid.values())) if wid else 0
        for suf, pp in groups.items():
            d = []
            for yp, xp in pp:
                ym = int(round(mb[1] + (yp - hb[1]) / s))
                if not 0 <= ym < c.shape[0]:
                    continue
                M = ids[part][ym] if part else opaque[ym]
                if part and M.sum() < 0.5 * med:
                    continue  # the part mostly hidden in this row (under the torso)
                xx = np.nonzero(M)[0]
                if part is None:  # the silhouette's own edge on that side, under the head
                    xx = xx[(xx < c.shape[1] / 2)] if edge == "left" else xx[(xx > c.shape[1] / 2)]
                if not len(xx):
                    continue
                xm = xx[0] if edge == "left" else xx[-1] + 1
                d.append(((hb[0] + (xm - mb[0]) * s) - xp) * outward / h)
            if d:
                res_[key + suf] = dict(mean=float(np.mean(d)), max=float(np.max(np.abs(d))), n=len(d))
    return res_


def _view_render(cam, out, tag, res=(800, 1200)):
    """Flat renders (classes, parts) of the model through one of the other cameras."""
    sc = bpy.context.scene
    keep = (sc.camera, sc.render.resolution_x, sc.render.resolution_y)
    sc.camera = bpy.data.objects[cam]
    sc.render.resolution_x, sc.render.resolution_y = res
    try:
        rgba = flat_render(os.path.join(out, "classes_%s.png" % tag))
        _, ids = flat_render(os.path.join(out, "ids_%s.png" % tag), by_object=True)
    finally:
        sc.camera, sc.render.resolution_x, sc.render.resolution_y = keep
    return classify(rgba), ids


def _leg_rows(c, L, h, floor):
    """A leg's rows in a strict view: from a little under its hip ring down to 0.30 h over the floor."""
    ring = blobs(L & (c == BLACK))
    if not ring:
        return []
    top_ring = min(ring[:2], key=lambda b: b[0].mean())  # the hip ring (the other dark piece is the sole)
    y0 = int(top_ring[0].max()) + 1 + int(round(0.03 * h))
    return list(range(y0, int(floor - 0.30 * h) + 1))


def _strict_axes(c, ids, h, view):
    """Axes in the front view (both sides, + going outwards below) or the side one (the left parts, the camera's
    side; + going forwards below)."""
    v, floor = {}, max(int(np.nonzero(ids[n].any(1))[0][-1]) for n in ("Leg.L", "Leg.R") if ids[n].any())
    sides = (("L", 1), ("R", -1)) if view == "front" else (("L", -1),)  # front: +X is right; side: forward (-Y) is left
    for nm, s in sides:
        L = ids["Leg." + nm] & (c == WHITE)
        rows = _leg_rows(c, ids["Leg." + nm], h, floor)
        pts = [(y, *np.nonzero(L[y])[0][[0, -1]]) for y in rows if L[y].any()]
        if len(pts) >= 4:
            midx = np.array([(a + b + 1) / 2 for _, a, b in pts])
            an = line_angle(midx, [p[0] for p in pts])
            if an is not None:
                v["leg_ax_%s_%s" % (view, nm)] = s * an
            if view == "front":
                v["leg_asym_" + nm] = float(np.abs(midx - midx.mean()).max() * 2 / h)
        if view == "front":  # the upper arm's inner edge, as the user's lines were drawn
            A = ids["Arm." + nm]
            ring = blobs(A & (c == BLACK))
            rows = np.nonzero(A.any(1))[0]
            if len(rows) and ring:
                top, r_top = int(rows[0]), int(ring[0][0].min())
                Wm = A & (c == WHITE)
                ys_ = [y for y in range(int(top + UPPER_FROM * (r_top - top)), r_top - 1) if Wm[y].any()]
                xs_ = [(np.nonzero(Wm[y])[0][0] if s > 0 else np.nonzero(Wm[y])[0][-1] + 1) for y in ys_]
                an = line_angle(xs_, ys_)
                if an is not None:
                    v["arm_inner_front_" + nm] = s * an
    return v


def arm_axis(name="Arm.L", hand="Hand.L", segs=24):
    """An arm's axis by its own mesh: the arm is a tube of rings of `segs` points (a point closing each end), the
    middle of each ring is a point of its axis. The upper arm: the line through the middles from UPPER_FROM of its
    length (the part in the torso left out) down to the black ring, and how far the middles stray from that line
    (a bumpy, bent shoulder); the forearm: from the ring's last middle to the farthest one along the arm (past it
    the cuff's end turns back in); the hand: from there to the middle of the hand's points. In metres, world."""
    ob = bpy.data.objects[name]
    me = ob.data
    n = len(me.vertices)
    if (n - 2) % segs:
        return None
    co = np.empty(n * 3)
    me.vertices.foreach_get("co", co)
    Mw = np.array(ob.matrix_world)
    co = co.reshape(-1, 3) @ Mw[:3, :3].T + Mw[:3, 3]
    C = co[1:-1].reshape(-1, segs, 3).mean(1)
    fm = np.empty(len(me.polygons), np.int32)
    me.polygons.foreach_get("material_index", fm)
    bands = fm[segs:segs + segs * (len(C) - 1)].reshape(-1, segs)[:, 0] if len(fm) >= segs * (len(C) + 1) else None
    if bands is None or not (bands == 1).any():
        return None
    b0, b1 = int(np.nonzero(bands == 1)[0][0]), int(np.nonzero(bands == 1)[0][-1]) + 1  # rings b0..b1 bound the black band
    arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C[:b0 + 1], axis=0), axis=1))])
    i0 = int(np.searchsorted(arc, UPPER_FROM * arc[-1]))
    up = C[i0:b0 + 1]
    c0 = up.mean(0)
    d_up = np.linalg.svd(up - c0)[2][0]
    d_up *= -1 if d_up[2] > 0 else 1
    off = up - c0 - np.outer((up - c0) @ d_up, d_up)
    pr = (C[b1:] - C[b1]) @ ((C[min(b1 + 2, len(C) - 1)] - C[b1]) / max(np.linalg.norm(C[min(b1 + 2, len(C) - 1)] - C[b1]), 1e-9))
    w = b1 + int(np.argmax(pr))
    Hd = world_verts(bpy.data.objects[hand]).mean(0)
    return dict(up=d_up, fo=C[w] - C[b1], hand=Hd - C[w], stray=float(np.linalg.norm(off, axis=1).max()), E=(C[b0] + C[b1]) / 2, W=C[w])


def arm_geometry(name="Arm.L", hand="Hand.L"):
    """An arm's points by its own surface (as rendered): the elbow, the middle of its black ring's faces; the
    wrist, the middle of its white faces under the ring (the cuff); a point of the upper arm, the middle of its
    white faces in a level band 0.05-0.20 h over the ring (a band of a tube cut by two parallel planes has its middle
    on the tube's axis); the hand's middle. In metres, world."""
    Hm = params()["meta"]["h_m"]
    ob = bpy.data.objects[name]
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = e.to_mesh()
    n = len(me.polygons)
    cen, area, mat = np.empty(n * 3), np.empty(n), np.empty(n, np.int32)
    me.polygons.foreach_get("center", cen)
    me.polygons.foreach_get("area", area)
    me.polygons.foreach_get("material_index", mat)
    e.to_mesh_clear()
    Mw = np.array(ob.matrix_world)
    cen = cen.reshape(-1, 3) @ Mw[:3, :3].T + Mw[:3, 3]
    mid = lambda sel: (cen[sel] * area[sel, None]).sum(0) / area[sel].sum()
    ring = mat == 1
    E = mid(ring)
    zr1 = cen[ring, 2].max()
    U = mid((mat == 0) & (cen[:, 2] > zr1 + 0.05 * Hm) & (cen[:, 2] < zr1 + 0.20 * Hm))
    d = (E - U) / np.linalg.norm(E - U)
    for _ in range(3):  # the cuff: the white faces past the ring along the arm (the way refined by the cuff found)
        pr = (cen - E) @ d
        W = mid((mat == 0) & (pr > pr[ring].max()))
        d = (E - U) / np.linalg.norm(E - U) + (W - E) / np.linalg.norm(W - E)
        d /= np.linalg.norm(d)
    Hd = world_verts(bpy.data.objects[hand]).mean(0)
    return dict(U=U, E=E, W=W, H=Hd)


def _angles(d, side=1):
    """A direction going down: its angle from the vertical seen from the front (+ outwards, for the part on the
    side +1 = +X) and from the side (+ forwards, -Y), degrees."""
    from math import atan2, degrees
    return degrees(atan2(side * d[0], -d[2])), degrees(atan2(-d[1], -d[2]))


PARTS = ("Torso", "Arm.L", "Arm.R", "Leg.L", "Leg.R", "Hand.L", "Hand.R")
WHITE_PARTS = ("Torso", "Arm.L", "Arm.R", "Leg.L", "Leg.R")


def part_corners(c, ids, h):
    """{part: [(y, x, degrees)]} of its outline's corners in one picture (not where it touches another part)."""
    opaque = c > 0
    out = {}
    for nm in PARTS:
        M = ids.get(nm)
        if M is None or M.sum() < 400:
            continue
        out[nm] = corners(M, dilate(opaque & ~M, 2), h)
    return out


def surface():
    """The white parts as they are rendered (their modifiers on): the largest angle between two neighbouring faces,
    shade smooth, Subdivision levels, normals (edges with one face or with faces wound against one another; the
    inside out)."""
    import bmesh
    from math import degrees as dg
    out = {}
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for nm in WHITE_PARTS:
        ob = bpy.data.objects[nm]
        e = ob.evaluated_get(depsgraph)
        me = e.to_mesh()
        bm = bmesh.new()
        bm.from_mesh(me)
        e.to_mesh_clear()
        best, where = 0.0, None
        bad_edges = flipped = 0
        Mw = ob.matrix_world
        for ed in bm.edges:
            if len(ed.link_faces) != 2:
                bad_edges += 1
                continue
            if not ed.is_contiguous:
                flipped += 1
            a = ed.calc_face_angle(0.0)
            if a > best:
                best = a
                p = Mw @ ((ed.verts[0].co + ed.verts[1].co) / 2)
                where = [float(p.x), float(p.y), float(p.z)]
        vol = bm.calc_volume(signed=True)
        bm.free()
        subs = [m for m in ob.modifiers if m.type == "SUBSURF"]
        out[nm] = dict(max_deg=dg(best), where=where, open_edges=bad_edges, flipped=flipped, inside_out=bool(vol < 0),
                       smooth=all(p.use_smooth for p in ob.data.polygons), subsurf=subs[-1].render_levels if subs else 0)
    return out


def form_values(c34, ids34, h34, S, out):
    """The form's measurements beyond the 3/4 table: the strict views' axes and the leg's lopsidedness (by the
    model's parts in the front and side pictures), the outlines' corners (3/4, front, side), the surface. With the
    targets: the user's words and drawing; tolerances where none was given: half the sprites' spread of the same
    part's axis in 3/4 (the only spread there is)."""
    P = params()
    h_strict = 1200 / P["camera"]["front"]["ortho_scale_h"]
    cf, idf = _view_render("Camera.Front", out, "front")
    cs, ids_ = _view_render("Camera.Side", out, "side")
    raw = {}
    raw.update(_strict_axes(cf, idf, h_strict, "front"))
    raw.update(_strict_axes(cs, ids_, h_strict, "side"))
    cor = {"3/4": part_corners(c34, ids34, h34), "спереди": part_corners(cf, idf, h_strict), "сбоку": part_corners(cs, ids_, h_strict)}
    surf = surface()
    dr = drawing_values()
    half = lambda *keys: max((S[k]["hi"] - S[k]["lo"]) / 2 for k in keys if k in S)
    w_leg, w_up, w_fo = half("legF_ax34", "legN_ax34"), half("armN_up_ax34"), half("armF_fo_ax34", "armN_fo_ax34")
    rows = []

    def add(key, label, val, lo, hi, src, note=""):
        rows.append(dict(id=key, label=label, model=None if val is None else float(val), lo=lo, hi=hi, source=src, note=note,
                         ok=None if val is None or lo is None else bool(lo <= val <= hi)))

    mean = lambda *ks: float(np.mean([raw[k] for k in ks if raw.get(k) is not None])) if any(raw.get(k) is not None for k in ks) else None
    add("leg_ax_front", "нога: ось спереди, ° (+ книзу наружу)", mean("leg_ax_front_L", "leg_ax_front_R"), -w_leg, w_leg, "П (вертикальная ось)",
        "допуск — половина разброса спрайтов в 3/4")
    add("leg_ax_side", "нога: ось сбоку, ° (+ книзу вперёд)", raw.get("leg_ax_side_L"), -w_leg, w_leg, "П (вертикальная ось)", "допуск — как спереди")
    add("leg_asym", "нога спереди: разница отступов внутреннего и наружного контура от оси, h", max(raw.get("leg_asym_L", 0), raw.get("leg_asym_R", 0)),
        0.0, 0.02, "П", "ваш рисунок: %.3f h" % max(dr.get("leg_asym_L", 0), dr.get("leg_asym_R", 0)))
    g = arm_axis()
    up, fo, hd = g["up"], g["fo"], g["hand"]
    (raw["up_front"], raw["up_side"]), (raw["fo_front"], raw["fo_side"]), (raw["hand_front"], raw["hand_side"]) = _angles(up), _angles(fo), _angles(hd)
    raw["arm_points"] = {k: [float(x) for x in vv] for k, vv in g.items() if k in ("E", "W")}
    add("up_ax_front", "плечо: ось спереди, ° (+ книзу наружу)", raw["up_front"], None, None, "—", "справочно: решают ваши линии (строка выше)")
    add("up_ax_side", "плечо: ось сбоку, ° (+ книзу вперёд)", raw["up_side"], -w_up, w_up, "П (висят вниз)", "допуск — половина разброса ближнего плеча спрайтов в 3/4")
    add("fo_ax_front", "предплечье: ось спереди, ° (+ книзу наружу)", raw["fo_front"], None, None, "—", "справочно: решает сгиб локтя")
    add("fo_ax_side", "предплечье: ось сбоку, ° (+ книзу вперёд)", raw["fo_side"], -w_fo, w_fo, "П (висят вниз)",
        "допуск — половина разброса предплечий спрайтов в 3/4")
    bend = float(np.degrees(np.arccos(np.clip(up @ fo / np.linalg.norm(up) / np.linalg.norm(fo), -1, 1))))
    add("elbow_bend", "сгиб локтя (между осями плеча и предплечья), °", bend, 10.0, 20.0, "П")
    add("up_stray", "плечо: наибольший отход оси от прямой, h", g["stray"] / P["meta"]["h_m"], None, None, "—",
        "справочно: 0 — прямая капсула; бугры и волна у локтя видны здесь")
    add("hand_side", "кисть сбоку: от запястья к её середине, от вертикали, ° (+ вперёд)", raw["hand_side"], -w_fo, w_fo, "П (вниз)",
        "допуск — как у предплечья; спереди %.1f° (+ наружу)" % raw["hand_front"])
    rl = red_lines(out)
    ref = json.load(open(RED_REF, encoding="utf-8")) if os.path.exists(RED_REF) else None
    names = {"arm_in": "плечо, внутренний край", "arm_out": "плечо и рука снаружи", "leg_in": "нога внутри", "leg_out": "нога снаружи"}
    for key in sorted(rl):
        base, side = key.split("_")[0] + "_" + key.split("_")[1], key.split("_")[2]
        part = key[len(base) + 2:]
        label = "красная линия %s: %s%s (отступ края модели, h; + наружу)" % ("слева" if side == "L" else "справа", names[base],
                                                                            {"": "", "_top": ", над ботинком", "_boot": ", ботинок"}[part])
        r0 = ref.get(key) if ref else None
        info = key.startswith("leg_out") and part == "_top"
        lo, hi = (None, None) if (r0 is None or info) else (r0["mean"] - 0.02, r0["mean"] + 0.02)
        add("red_" + key, label, rl[key]["mean"], lo, hi, "П (как были)",
            ("справочно: спорит с асимметрией ≤ 0,02 h — ваш рисунок здесь сам однобокий; " if info else "")
            + "v17: %s; наибольший отступ %.3f" % ("—" if r0 is None else "%+.3f" % r0["mean"], rl[key]["max"]))
    for nm in PARTS:
        n = sum(len(cor[vw].get(nm, [])) for vw in cor)
        where = "; ".join("%s: %s" % (vw, ", ".join("%.0f°" % t for _, _, t in cor[vw][nm])) for vw in cor if cor[vw].get(nm))
        add("corners_" + nm, "углы контура: %s (3/4 + спереди + сбоку)" % nm, n, 0, 0, "П", where)
    for grp, names in (("torso", ("Torso",)), ("arm", ("Arm.L", "Arm.R")), ("leg", ("Leg.L", "Leg.R"))):
        mx = max(surf[n]["max_deg"] for n in names)
        w = max((surf[n] for n in names), key=lambda r: r["max_deg"])["where"]
        add("dihedral_" + grp, "поверхность %s: наибольший угол между соседними гранями, °" % {"torso": "торса", "arm": "рук", "leg": "ног"}[grp],
            mx, 0.0, 10.0, "П", "где: z = %.3f h над полом" % ((w[2]) / P["meta"]["h_m"]) if w else "")
    ok = all(r["smooth"] and r["subsurf"] >= 2 and not r["open_edges"] and not r["flipped"] and not r["inside_out"] for r in surf.values())
    add("setup", "белые детали: shade smooth, Subdivision ≥ 2, нормали без ошибок (1 = да)", 1.0 if ok else 0.0, 1.0, 1.0, "П",
        ", ".join("%s sub %d%s" % (n, r["subsurf"], "" if r["smooth"] and not r["open_edges"] and not r["flipped"] and not r["inside_out"]
                                       else " (!: smooth %s, открытых рёбер %d, вывернутых %d)" % (r["smooth"], r["open_edges"], r["flipped"]))
                  for n, r in surf.items()))
    return rows, dict(raw=raw, red=rl, corners={vw: {n: [list(x) for x in v] for n, v in d.items()} for vw, d in cor.items()}, surface=surf,
                      drawing=dr, h_strict=h_strict, tol=dict(leg=w_leg, up=w_up, fo=w_fo))


def symmetry():
    """The model's two halves against one another, in metres."""
    from mathutils import kdtree
    out = {}

    def far(a, b):
        kd = kdtree.KDTree(len(b))
        for i, p in enumerate(b):
            kd.insert(p, i)
        kd.balance()
        return max(kd.find(p)[2] for p in a[::3])

    V = {o.name: world_verts(o) for o in robot_meshes()}
    flip = np.array([-1.0, 1.0, 1.0])
    pairs, single = [], []
    for name in sorted(V):
        if name.endswith(".L") and name[:-2] + ".R" in V:
            l, r = bpy.data.objects[name], bpy.data.objects[name[:-2] + ".R"]
            pairs.append(dict(part=name[:-2], origin_x=abs(l.matrix_world.translation.x + r.matrix_world.translation.x),
                              origin_yz=max(abs(l.matrix_world.translation.y - r.matrix_world.translation.y),
                                            abs(l.matrix_world.translation.z - r.matrix_world.translation.z)),
                              mirror=far(V[name] * flip, V[name[:-2] + ".R"])))
        elif not name.endswith(".R"):
            single.append(dict(part=name, mirror=far(V[name] * flip, V[name])))
    out["pairs"], out["middle"] = pairs, single
    out["boots_min_y"] = abs(V["Leg.L"][:, 1].min() - V["Leg.R"][:, 1].min())
    out["boots_min_z"] = abs(V["Leg.L"][:, 2].min() - V["Leg.R"][:, 2].min())
    obs = list(bpy.data.collections["Robot"].objects)
    out["max_rotation"] = max(max(abs(x) for x in o.matrix_world.to_euler()) for o in obs)
    out["max_scale_off"] = max(max(abs(x - 1) for x in o.matrix_world.to_scale()) for o in obs)
    out["mirror_modifiers"] = {o.name: bool(o.modifiers and o.modifiers[0].type == "MIRROR" and o.modifiers[0].use_clip
                                            and o.modifiers[0].use_mirror_merge) for o in robot_meshes()
                               if not o.name.endswith((".L", ".R"))}
    worst = max([p["origin_x"] for p in pairs] + [p["origin_yz"] for p in pairs] + [p["mirror"] for p in pairs]
                + [p["mirror"] for p in single] + [out["boots_min_y"], out["max_rotation"], out["max_scale_off"]])
    out["ok"] = bool(worst < 1e-4 and all(out["mirror_modifiers"].values()))
    out["worst"] = float(worst)
    return out


def shape_values():
    """The model's own sizes, straight on (not through the 3/4 camera), against the protocol's starting targets."""
    P = params()
    Hm = P["meta"]["h_m"]
    g = lambda grp, key: P[grp][key]["v"]
    V = {o.name: world_verts(o) for o in robot_meshes()}
    rows = []

    def add(key, label, val, lo, hi, src, note="", arb=None):
        """arb: what outranks this starting target (the sprites' measurements above, or the user's drawing): the
        row is then shown, not judged."""
        if arb:
            note = (note + "; " if note else "") + "решает " + arb
        rows.append(dict(id=key, label=label, model=None if val is None else float(val), lo=lo, hi=hi, source=src, note=note,
                         ok=None if val is None or arb else bool(lo <= val <= hi)))

    T = V["Torso"]
    z0, z1 = T[:, 2].min(), T[:, 2].max()
    edges = np.linspace(z0, z1, 41)  # the front outline: the widest point of each thin layer, a line through them
    which = np.clip(np.digitize(T[:, 2], edges) - 1, 0, 39)
    prof = [(T[which == i][:, 2].mean(), 2 * np.abs(T[which == i][:, 0]).max()) for i in range(40) if (which == i).any()]
    wz = lambda f: float(np.interp(z0 + f * (z1 - z0), [q[0] for q in prof], [q[1] for q in prof]))
    Wm = 2 * np.abs(V["Helmet"][:, 0]).max()
    wmax, dmax = 2 * np.abs(T[:, 0]).max(), T[:, 1].max() - T[:, 1].min()
    add("torso_top_bottom", "торс спереди: ширина на 80% высоты / на 20%", wz(0.8) / wz(0.2), 0.80, 0.88, "П/И")
    fs = np.linspace(0.2, 0.8, 13)
    ws = np.array([wz(f) for f in fs])
    chord = ws[0] + (ws[-1] - ws[0]) * (fs - fs[0]) / (fs[-1] - fs[0])
    add("torso_bulge", "торс: выпуклость боков (над прямой между 20% и 80%) / ширина", (ws - chord).max() / wmax, 0.01, 0.06, "П/В",
        "0 = прямые бока")
    add("torso_w_W_true", "торс: макс. ширина / W", wmax / Wm, 0.65, 0.75, "И/В", arb="замер спрайта: ширина торса / ширина головы")
    add("torso_depth", "торс: глубина / ширина", dmax / wmax, 0.85, 1.0, "С/В")
    add("torso_p", "торс: показатель скругления сечения (2 = овал)", g("torso", "p"), 2.0, 3.0, "С/В", "больше 3 — уже ящик")
    front = [(T[which == i][:, 2].mean(), -T[which == i][:, 1].min()) for i in range(40) if (which == i).any()]
    fz = lambda f: float(np.interp(z0 + f * (z1 - z0), [q[0] for q in front], [q[1] for q in front]))
    add("torso_front_lean", "торс сбоку: наклон переда между 20% и 80% высоты, °",
        float(np.degrees(np.arctan2(abs(fz(0.2) - fz(0.8)), 0.6 * (z1 - z0)))), 0.0, 8.0, "П/В", "0 = перед прямой; больше 8 — живот или грудь")
    S, E, Wr = (np.array(g("arm", k)) for k in "SEW")
    rim_z = V["Helmet"][:, 2].min() / Hm + g("leg", "foot")  # in the file's heights
    add("shoulder_drop", "плечевой шарнир ниже обода шлема, h", rim_z - S[2], 0.08, 0.15, "В")
    hand_low = V["Hand.L"][:, 2].min() / Hm + g("leg", "foot")
    add("arm_len", "рука: плечо → низ кисти, h", S[2] - hand_low, 0.70, 0.80, "И/В", arb="замер спрайта: низ кисти ниже пояса бёдер")
    add("arm_ratio", "плечо : предплечье", np.linalg.norm(E - S) / np.linalg.norm(Wr - E), 1.0, 1.15, "И", arb="замер спрайта: кольцо локтя ниже обода")
    add("arm_thick", "рука: наибольшая толщина, h", 2 * max(g("arm", "r_fore")), 0.26, 0.30, "С/В", arb="замер спрайта: толщина предплечья")
    leg_top = 2 * g("leg", "rings")[2][3]
    add("arm_vs_leg", "рука не толще ноги (толщина руки / ноги вверху)", 2 * max(g("arm", "r_fore")) / leg_top, 0.0, 1.0, "И")
    d = Wr - S
    add("arm_out", "отведение руки от вертикали (спереди), °", float(np.degrees(np.arctan2(abs(d[0]), abs(d[2])))), 10, 20, "В", arb="рисунок пользователя: линии рук спереди")
    u1, u2 = (E - S) / np.linalg.norm(E - S), (Wr - E) / np.linalg.norm(Wr - E)
    add("elbow_bend", "сгиб локтя, °", float(np.degrees(np.arccos(np.clip(u1 @ u2, -1, 1)))), 10, 20, "И/В")
    add("ring_height", "кольцо локтя: высота / диаметр руки", 2 * g("arm", "elbow") / (2 * g("arm", "r_el")), 0.15, 0.25, "И/В", arb="замер спрайта: высота кольца / толщина плеча")
    cuff = max(r for _, r in g("arm", "cuff"))
    add("cuff_fore", "манжета / толщина предплечья", cuff / g("arm", "r_fore")[-1], 1.05, 1.2, "П/В")
    palm = g("hand", "wrist")[1] * g("hand", "size")
    add("palm_cuff", "основание ладони / манжета", palm / cuff, 0.8, 0.9, "П/В")
    Hd = V["Hand.L"]
    add("hand_len", "кисть: длина вдоль предплечья, h", (Hd @ u2).max() / Hm - (Hd @ u2).min() / Hm, 0.35, 0.5, "И/В", arb="замер спрайта: высота кисти")
    add("leg_top", "нога: толщина вверху, h", leg_top, 0.25, 0.32, "П/И/В")
    Lg = V["Leg.L"]
    foot = Lg[Lg[:, 2] < g("leg", "round_z") * Hm]
    add("boot_len", "ботинок: длина, h", (foot[:, 1].max() - foot[:, 1].min()) / Hm, 0.45, 0.55, "С/В")
    add("boot_wid", "ботинок: ширина, h", (foot[:, 0].max() - foot[:, 0].min()) / Hm, 0.32, 0.40, "С/В", arb="замер спрайта: ширина ботинка у пола")
    seam = P["leg"].get("seam_z", {}).get("v", 0.0)  # the boot's top is the leg's seam (a file height: from the old floor)
    top = seam or P["leg"].get("boot_top", {}).get("v", 0.0)  # no seam: the boot's top as given
    if top > 0:
        add("boot_h", "ботинок: высота, h", top - g("leg", "foot") - Lg[:, 2].min() / Hm, 0.28, 0.35, "С/В", "от шва до подошвы" if seam else "от верха ботинка до подошвы")
    else:
        add("boot_h", "ботинок: высота, h", None, 0.28, 0.35, "С/В", "шва ботинка у этой версии нет")
    axis_y = 0.0
    add("boot_front", "ботинок: доля длины впереди оси ноги", (axis_y - foot[:, 1].min()) / (foot[:, 1].max() - foot[:, 1].min()), 0.60, 0.70, "В")
    add("leg_axis", "оси ног от центра, h", (foot[:, 0].max() + foot[:, 0].min()) / 2 / Hm, 0.20, 0.25, "И/В", arb="замер спрайта: размах и просвет ботинок")
    add("boot_span", "внешний размах ботинок / W", 2 * Lg[:, 0].max() / Wm, 0.75, 0.90, "И/В", arb="замер спрайта: размах ботинок")
    add("W_h_true", "шлем: W / h (истинные)", Wm / (V["Helmet"][:, 2].max() - V["Helmet"][:, 2].min()), 1.4, 1.5, "С/И", "голова заморожена")
    return rows


# ---------------------------------------------------------------- the report
LABELS = [
    ("total_h", "рост: верх шлема → пол"), ("torso_h", "торс: обод шлема → пояс бёдер"), ("legs_h", "ноги: пояс бёдер → пол"),
    ("torso_legs", "торс : ноги (без h)"), ("W_h", "ширина головы с ушами"), ("neck_h", "видимая тёмная шея под ободом"),
    ("torso_half_max_h", "торс: дальняя полуширина, наибольшая"), ("torso_half50", "торс: дальняя полуширина на 50% высоты"),
    ("torso_half65", "… на 65%"), ("torso_half80", "… на 80%"), ("torso_half92", "… на 92%"),
    ("torso_w_W", "ширина торса (2 × полуширина) / ширина головы"),
    ("armF_upper_h", "дальняя рука: толщина плеча (видимая)"), ("armF_fore_h", "дальняя рука: толщина предплечья с манжетой"),
    ("armF_ring_ratio", "дальняя рука: высота кольца (по вертикали) / толщина плеча"), ("armF_ring_y_h", "дальняя рука: кольцо локтя ниже обода"),
    ("armF_len_h", "дальняя рука: верх руки → низ кисти (у спрайтов верх под шарфом: справочно)"), ("armF_hand_low_h", "дальняя рука: низ кисти ниже пояса бёдер"),
    ("armF_hand_w_h", "дальняя кисть (тёмная часть): ширина"), ("armF_hand_h_h", "дальняя кисть (тёмная часть): высота"),
    ("armN_upper_h", "ближняя рука: толщина плеча"), ("armN_fore_h", "ближняя рука: толщина предплечья с манжетой"),
    ("armN_ring_ratio", "ближняя рука: высота кольца (по вертикали) / толщина плеча"), ("armN_ring_y_h", "ближняя рука: кольцо локтя ниже обода"),
    ("armN_len_h", "ближняя рука: верх руки → низ кисти (справочно)"), ("armN_hand_low_h", "ближняя рука: низ кисти ниже пояса бёдер"),
    ("legF28", "дальняя нога: ширина на 0,28 h над полом"), ("legN28", "ближняя нога: ширина на 0,28 h"), ("gap28", "просвет между ногами на 0,28 h"),
    ("span28", "размах ног на 0,28 h"), ("legF18", "дальняя нога: ширина на 0,18 h"), ("legN18", "ближняя нога: ширина на 0,18 h"),
    ("gap18", "просвет между ногами на 0,18 h"), ("span18", "размах ног на 0,18 h"), ("legF08", "дальний ботинок: ширина на 0,08 h"),
    ("legN08", "ближний ботинок: ширина на 0,08 h"), ("gap08", "просвет между ботинками на 0,08 h"), ("span08", "размах ботинок на 0,08 h"),
    ("bootF_h", "дальний ботинок: высота (шов → низ)"), ("bootN_h", "ближний ботинок: высота (шов → низ)"),
    ("legF_ax34", "дальняя нога: ось над ботинком от вертикали, ° (+ книзу наружу)"), ("legN_ax34", "ближняя нога: ось над ботинком, °"),
    ("armF_up_ax34", "дальняя рука: наружный край плеча от вертикали, ° (+ книзу наружу; внутренний край заслонён торсом)"), ("armF_fo_ax34", "дальняя рука: ось предплечья с манжетой, °"),
    ("armF_bend34", "дальняя рука: излом в локте на картинке, °"),
    ("armN_up_ax34", "ближняя рука: ось плеча, °"), ("armN_fo_ax34", "ближняя рука: ось предплечья с манжетой, °"),
    ("armN_bend34", "ближняя рука: излом в локте на картинке, °"),
    ("eyeF_aspect", "дальний глаз: высота / ширина"), ("eyeN_aspect", "ближний глаз: высота / ширина"), ("eye_h_h", "глаз: высота"),
    ("eye_dx_h", "между центрами глаз"), ("eye_y_h", "центры глаз ниже верха шлема"),
]
BANDS = ["голова 1 (макушка)", "голова 2", "голова 3 (визор)", "голова 4 (обод)", "тело 1 (шея, плечи)", "тело 2 (плечо руки)",
         "тело 3 (локоть, предплечье)", "тело 4 (кисть, бёдра)", "тело 5 (нога)", "тело 6 (ботинок)"]


INFO_ONLY = {"armF_len_h", "armN_len_h"}  # the sprites' arm tops are under the scarf: shown, not judged
# a sprite's upper arm between the scarf and the ring is a short round lump (10-20 rows, its edge turning round):
# no axis to be read from it; shown, not judged
INFO_ONLY |= {"armF_up_ax34", "armN_up_ax34", "armF_bend34", "armN_bend34"}
# the head is frozen by the user: judged and shown, never a reason to change the model
FROZEN = {"W_h", "eyeF_aspect", "eyeN_aspect", "eye_h_h", "eye_dx_h", "eye_y_h"} | {"band%s%d" % (sd, i) for sd in "LR" for i in range(4)}


def _verdict(r):
    return {True: "да", False: "нет (голова заморожена)" if r.get("frozen") else "**нет**", None: "—"}[r.get("ok")]


def rows_against(mv, S, h_px):
    """The model's values against the sprites': [{id, label, model, med, lo, hi, n, analyst, ok}]."""
    rows = []
    for key, label in LABELS + [("band%s%d" % (sd, i), "пояс %d %s: %s" % (i + 1, "слева" if sd == "L" else "справа", BANDS[i]))
                                for i in range(10) for sd in "LR"]:
        s, v = S.get(key), mv.get(key)
        if s is None and v is None:
            continue
        r = dict(id=key, label=label, model=v, frozen=key in FROZEN)
        if s:
            slack = 0.0 if s["n"] >= 3 else 2.0 / h_px  # too few sprites for a spread: two of their pixels
            r.update(med=s["med"], lo=s["lo"] - slack, hi=s["hi"] + slack, n=s["n"], analyst=s["by"].get("analyst"))
            r["ok"] = None if v is None or key in INFO_ONLY else bool(r["lo"] <= v <= r["hi"])
        rows.append(r)
    return rows


def _f(x, d=3):
    return "—" if x is None else ("%." + str(d) + "f") % x


def write_report(out, tag, rep):
    L = ["# Замеры %s" % tag, "",
         "Все длины — в h (высота шлема на картинке: верх без антенны → обод под визором), так, как их видит замороженная камера 3/4. "
         "«Цель» — медиана по спрайтам, «допуск» — их разброс (наименьшее–наибольшее); n — у скольких спрайтов это видно. "
         "При n < 3 допуск — значение ± 2 px спрайта.", ""]
    c = rep["camera"]
    L += ["## Камера", "", "Ортографическая, рыскание %.1f°, наклон %.1f°, %.1f px спрайта на h модели, рендер %d×%d (спрайт × %d). "
          "Расчётная проекция и рендер расходятся на %.2f px." % (c["yaw_deg"], c["pitch_deg"], c["px_per_h"], c["res"][0], c["res"][1], c["k"], rep["camera_check_px"]), ""]
    L += ["## Пропорции в камере 3/4", "", "| метрика | сейчас | цель | допуск | n | analyst | в допуске |", "|---|---|---|---|---|---|---|"]
    for r in rep["rows"]:
        if r["id"].startswith("band"):
            continue
        L.append("| %s | %s | %s | %s | %s | %s | %s |" % (
            r["label"], _f(r["model"]), _f(r.get("med")), ("%s–%s" % (_f(r["lo"]), _f(r["hi"]))) if "lo" in r else "—", r.get("n", "—"),
            _f(r.get("analyst")), _verdict(r)))
    L += ["", "## Ширина силуэта по 10 поясам", "",
          "Полуширина от оси (головы — от основания антенны, тела — от середины между ногами); слева на картинке — дальняя сторона робота.", "",
          "| пояс | слева: сейчас | цель | допуск | n | | справа: сейчас | цель | допуск | n | |", "|---|---|---|---|---|---|---|---|---|---|---|"]
    by = {r["id"]: r for r in rep["rows"]}
    for i in range(10):
        cells = []
        for sd in "LR":
            r = by.get("band%s%d" % (sd, i))
            if r is None:
                cells += ["—"] * 5
            else:
                cells += [_f(r["model"]), _f(r.get("med")), ("%s–%s" % (_f(r["lo"]), _f(r["hi"]))) if "lo" in r else "—", str(r.get("n", "—")),
                          {True: "да", False: "нет (замор.)" if r.get("frozen") else "**нет**", None: "—"}[r.get("ok")]]
        L.append("| %d. %s | %s |" % (i + 1, BANDS[i], " | ".join(cells)))
    L += ["", "## Форма: собственные размеры модели против стартовых целей протокола", "",
          "Не через камеру 3/4. Источник цели: П — рисунок пользователя, С — спрайт, И — правило иллюстраторов, В — вывод. "
          "Цели В — стартовые: арбитр — замер спрайта выше.", "", "| метрика | сейчас | цель | источник | в цели | примечание |", "|---|---|---|---|---|---|"]
    for r in rep["shape"]:
        L.append("| %s | %s | %s–%s | %s | %s | %s |" % (r["label"], _f(r["model"]), _f(r["lo"], 2), _f(r["hi"], 2), r["source"],
                                                       {True: "да", False: "**нет**", None: "—"}[r["ok"]], r["note"]))
    L += ["", "## Форма: оси спереди и сбоку, асимметрия ноги, гладкость", "",
          "По деталям модели (виды спереди и сбоку — строгие камеры; углы контура — во всех трёх видах). Цели — ваши слова и рисунок; "
          "допуск там, где вы его не дали, — половина разброса спрайтов по той же оси в 3/4.", "",
          "| метрика | сейчас | цель | источник | в цели | примечание |", "|---|---|---|---|---|---|"]
    for r in rep.get("form", []):
        L.append("| %s | %s | %s | %s | %s | %s |" % (r["label"], _f(r["model"], 2), "—" if r["lo"] is None else "%s…%s" % (_f(r["lo"], 2), _f(r["hi"], 2)),
                                                   r["source"], {True: "да", False: "**нет**", None: "—"}[r["ok"]], r["note"]))
    i = rep["iou"]
    L += ["", "## Силуэт против analyst-idle", "",
          "- IoU выровненный (та же камера, без подгонки): **%.3f**; только по чистым местам спрайта (без шарфа и руки с графиком): **%.3f**" % (i["aligned"], i["aligned_clean"]),
          "- IoU по габаритам (оба силуэта растянуты до одного прямоугольника): **%.3f**" % i["boxed"], "",
          "| ориентир | спрайт, px | модель, px | невязка, px |", "|---|---|---|---|"]
    for name, (sv, mvv) in rep["residuals"].items():
        L.append("| %s | %.1f | %.1f | %+.1f |" % (name, sv, mvv, mvv - sv))
    sy = rep["symmetry"]
    L += ["", "## Симметрия", "", "Наибольшее отклонение: **%.1e м** (порог 1e-4) — %s." % (sy["worst"], "в норме" if sy["ok"] else "**не в норме**"), "",
          "| пара | x_L + x_R | y, z | зеркало вершин (KD-дерево) |", "|---|---|---|---|"]
    L += ["| %s | %.1e | %.1e | %.1e |" % (p["part"], p["origin_x"], p["origin_yz"], p["mirror"]) for p in sy["pairs"]]
    L += ["", "Центральные части, зеркало самих себя: " + ", ".join("%s %.1e" % (p["part"], p["mirror"]) for p in sy["middle"]) + ".",
          "Mirror (Clipping, Merge) на центральных частях: %s. Ботинки: разница передних Y %.1e, нижних Z %.1e. Наибольший поворот части %.1e рад, отклонение масштаба %.1e."
          % ("у всех" if all(sy["mirror_modifiers"].values()) else "НЕ у всех: " + str(sy["mirror_modifiers"]), sy["boots_min_y"], sy["boots_min_z"],
             sy["max_rotation"], sy["max_scale_off"]), ""]
    L += ["## Читаемость силуэта (пиксели спрайта)", "",
          "Просвет — наибольшая ширина прозрачной щели; в скобках — на скольких строках она не уже 3 px. У спрайтов — только там, где рука висит свободно.", "",
          "| | дальняя рука–торс | ближняя рука–торс | между ногами |", "|---|---|---|---|"]
    cell = lambda g, key: "—" if g["gap_" + key] is None else "%d (%d)" % (g["gap_" + key], g["rows_" + key])
    for name, g in rep["legible"].items():
        L.append("| %s | %s | %s | %s |" % (name, cell(g, "far"), cell(g, "near"), cell(g, "legs")))
    L += ["", "Порог: просветы ≥ 3 px. Самая тонкая конечность модели (руки и ноги в местах замера): **%.1f px** (порог 6 px; в 0,5× — вдвое меньше пикселей картинки)." % rep["limb_min_px"], ""]
    with open(os.path.join(out, "metrics.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(L) + "\n")
    with open(os.path.join(out, "metrics.csv"), "w", encoding="utf-8") as f:
        f.write("id;label;model;target;lo;hi;n;analyst;ok\n")
        for r in rep["rows"]:
            f.write(";".join(str(x) for x in (r["id"], r["label"], _f(r["model"], 4), _f(r.get("med"), 4), _f(r.get("lo"), 4), _f(r.get("hi"), 4),
                                               r.get("n", ""), _f(r.get("analyst"), 4), r.get("ok"))) + "\n")
        for r in rep.get("form", []):
            f.write(";".join(str(x) for x in ("form_" + r["id"], r["label"], _f(r["model"], 4), "", r["lo"], r["hi"], "", "", r["ok"])) + "\n")
        for r in rep["shape"]:
            f.write(";".join(str(x) for x in ("shape_" + r["id"], r["label"], _f(r["model"], 4), "", r["lo"], r["hi"], "", "", r["ok"])) + "\n")


def measure(tag, beauty=True, samples=96, prev=None):
    """Renders the model through the frozen camera, measures it against the sprites, writes robots/versions/<tag>/."""
    out = os.path.join(HERE, "versions", tag)
    os.makedirs(out, exist_ok=True)
    P = params()
    cam = P["camera"]["three_quarter"]
    k = cam["k"]
    sc = bpy.context.scene
    sc.camera = bpy.data.objects["Camera"]
    pad = cam["pad_px"]
    sc.render.resolution_x, sc.render.resolution_y = ((n + 2 * pad) * k for n in cam["sprite_px"])
    rgba = flat_render(os.path.join(out, "classes.png"))
    _, ids = flat_render(os.path.join(out, "ids.png"), by_object=True)
    c = classify(rgba)
    m = read(c, k=k)
    solid = rgba[..., 3] > 0.5
    save_rgb(os.path.join(out, "silhouette.png"), np.dstack([np.full(solid.shape, 255, np.uint8)] * 3 + [solid.astype(np.uint8) * 255]))
    eyes = eyes_of(c)
    if beauty:
        keep = (sc.cycles.samples if sc.render.engine == "CYCLES" else None, sc.render.filepath)
        if keep[0] is not None:
            sc.cycles.samples = samples
        sc.render.filepath = os.path.join(out, "render_34.png")
        bpy.ops.render.render(write_still=True)
        if keep[0] is not None:
            sc.cycles.samples = keep[0]
        sc.render.filepath = keep[1]
        eyes = eyes_of(classify(load_rgba(os.path.join(out, "render_34.png"))))
    mv = model_values(c, ids, eyes, m)
    table, reads = sprite_table()
    S = summary(table)
    rep = dict(tag=tag, camera=dict(cam, res=[sc.render.resolution_x, sc.render.resolution_y]))
    rep["rows"] = rows_against(mv, S, m["h"] / k)
    rep["sprites"] = table
    rep["shape"] = shape_values()
    rep["form"], rep["form_raw"] = form_values(c, ids, m["h"], S, out)
    # the camera: what is reckoned against what is rendered
    hu, hv = project(np.vstack([world_verts(bpy.data.objects[n]) for n in ("Helmet", "Ear.L", "Ear.R")]), cam)
    hrows = slice(m["y_top"], m["y_rim"] + 1)
    rep["camera_check_px"] = float(max(abs(hv.max() - ((m["y_rim"] + 1) / k - pad)), abs(hu.min() - (np.nanmin(m["L"][hrows]) / k - pad)),
                                       abs(hu.max() - ((np.nanmax(m["R"][hrows]) + 1) / k - pad))))
    # the outline against analyst-idle
    a = reads["analyst"]
    grow = lambda arr: np.pad(arr, ((pad, pad), (pad, pad)) + ((0, 0),) * (arr.ndim - 2))  # a sprite's picture on the model's canvas
    arg, asc = sprite("analyst")
    full, sp, scf = grow(arg[..., 3] > 0.5), grow(a["body"]), grow(asc)  # the whole sprite; without its scarf; the scarf
    Hs, Ws = sp.shape
    m1 = solid.reshape(Hs, k, Ws, k).mean((1, 3)) >= 0.5
    xs = np.arange(Ws)[None, :]
    ys = np.arange(Hs)[:, None]
    dirty = np.pad(a["ring_rows"], pad)[:, None] | scf
    for side, rngs in marks()["analyst"]["bad"].items():
        for y0, y1 in rngs:
            dirty |= (ys >= y0 + pad) & (ys <= y1 + pad) & ((xs < a["xb"] + pad) if side == "L" else (xs >= a["xb"] + pad))
    bf = np.nonzero(full)
    boxf = full[bf[0].min():bf[0].max() + 1, bf[1].min():bf[1].max() + 1]
    rep["iou"] = dict(aligned=iou(full, m1), aligned_clean=iou(sp & ~dirty, m1 & ~dirty), boxed=iou(boxf, fit_to(m1, boxf.shape)))
    ae, rows = eyes_of(classify(sprite("analyst")[0])), slice(a["y_top"], a["y_rim"] + 1)
    mrows = slice(m["y_top"], m["y_rim"] + 1)
    res = {"верх шлема (y)": (a["y_top"], m["y_top"] / k - pad), "обод шлема (y)": (a["y_rim"] + 1, (m["y_rim"] + 1) / k - pad),
           "пояс бёдер (y)": (a["y_hip"], m["y_hip"] / k - pad), "пол, носки (y)": (a["y_floor"] + 1, (m["y_floor"] + 1) / k - pad),
           "голова слева (x)": (np.nanmin(a["L"][rows]), np.nanmin(m["L"][mrows]) / k - pad),
           "голова справа (x)": (np.nanmax(a["R"][rows]) + 1, (np.nanmax(m["R"][mrows]) + 1) / k - pad),
           "ось головы, антенна (x)": (a["x0"] + 0.5, (m["x0"] + 0.5) / k - pad), "ось тела, между ног (x)": (a["xb"], m["xb"] / k - pad)}
    for i, nm in enumerate(("дальний глаз", "ближний глаз")):
        res[nm + " (x)"] = (ae[i]["cx"], eyes[i]["cx"] / k - pad)
        res[nm + " (y)"] = (ae[i]["cy"], eyes[i]["cy"] / k - pad)
    rep["residuals"] = {n: (float(x), float(y)) for n, (x, y) in res.items()}
    rep["symmetry"] = symmetry()
    even = np.pad(solid, ((0, (Hs % 2) * k), (0, (Ws % 2) * k)))
    m2 = even.reshape(even.shape[0] // (2 * k), 2 * k, even.shape[1] // (2 * k), 2 * k).mean((1, 3)) >= 0.5
    mk1 = (m["xb"] / k, (m["y_rim"] + 1) / k, m["y_hip"] / k, (m["y_floor"] + 1) / k)
    rep["legible"] = {"модель 1×": legible(m1, *mk1, 1), "модель 0,5×": legible(m2, *(x / 2 for x in mk1), 2)}
    MK = marks()
    for n in NAMES:  # the sprites' own gaps, on the sides where an arm hangs free
        sides = ("L" if "arm_far" in MK[n] else "") + ("R" if "arm_near" in MK[n] else "")
        r = reads[n]
        rep["legible"]["спрайт " + n] = legible(sprite(n)[0][..., 3] > 0.5, r["xb"], r["y_rim"] + 1, r["y_hip"], r["y_floor"] + 1, 1, sides)
    limbs = {r["id"]: r["model"] for r in rep["rows"] if r["id"] in ("armF_upper_h", "armN_upper_h", "armF_fore_h", "armN_fore_h",
                                                                   "legF28", "legN28", "legF18", "legN18")}
    rep["limb_min_px"] = min(v for v in limbs.values() if v) * m["h"] / k
    # the pictures: the overlay (red: the sprite alone, green: the model alone), and the row to be shown
    sp4, sc4 = nearest(sp, k), nearest(grow(sprite("analyst")[1]), k)
    ov = np.full(solid.shape + (3,), (40, 40, 44), np.uint8)
    ov[sp4 & ~solid] = (225, 60, 60)
    ov[solid & ~sp4] = (60, 200, 95)
    ov[solid & sp4] = (228, 228, 228)
    ov[sc4 & ~solid] = (95, 55, 60)   # the sprite's scarf: not compared
    ov[sc4 & solid] = (150, 150, 156)
    save_rgb(os.path.join(out, "overlay.png"), ov)
    srgba = nearest(grow(sprite("analyst")[0]), k)
    tile = lambda im: (im[..., :3] * 255 * im[..., 3:4] + 62 * (1 - im[..., 3:4])).astype(np.uint8)
    parts = [tile(srgba)]
    if beauty:
        parts.append(tile(load_rgba(os.path.join(out, "render_34.png"))))
    if prev and os.path.exists(os.path.join(HERE, "versions", prev, "render_34.png")):
        parts.insert(1, tile(load_rgba(os.path.join(HERE, "versions", prev, "render_34.png"))))
    gap = np.full((solid.shape[0], 16, 3), 30, np.uint8)
    row = parts[0]
    for prt in parts[1:] + [ov]:
        row = np.hstack([row, gap, prt])
    save_rgb(os.path.join(out, "compare.png"), row)
    rep["h_px"] = m["h"] / k
    write_report(out, tag, rep)
    with open(os.path.join(out, "metrics.json"), "w", encoding="utf-8") as f:
        json.dump(rep, f, ensure_ascii=False, indent=1, default=lambda o: o.item() if hasattr(o, "item") else str(o))
    with open(os.path.join(out, "robot_params.json"), "w", encoding="utf-8") as f:
        f.write(open(os.path.join(HERE, "robot_params.json"), encoding="utf-8").read())
    bad = [r for r in rep["rows"] if r.get("ok") is False and not r.get("frozen")]
    froz = [r for r in rep["rows"] if r.get("ok") is False and r.get("frozen")]
    print("%s: h %.1f px, IoU %.3f / clean %.3f / boxed %.3f, out of tolerance %d of %d (+ %d of the frozen head), symmetry %s (%.1e)" % (
        tag, rep["h_px"], rep["iou"]["aligned"], rep["iou"]["aligned_clean"], rep["iou"]["boxed"], len(bad),
        len([r for r in rep["rows"] if r.get("ok") is not None and not r.get("frozen")]), len(froz), rep["symmetry"]["ok"], rep["symmetry"]["worst"]))
    return rep


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "debug":
        debug_sheet(os.path.join(sys.argv[2], "sprites_read.png"))
    else:
        table, _ = sprite_table()
        S = summary(table)
        for key, label in LABELS:
            if key in S:
                s = S[key]
                print("%-18s med %.3f  [%.3f .. %.3f] n=%d   %s" % (key, s["med"], s["lo"], s["hi"], s["n"],
                      " ".join("%s=%.3f" % (n[:4], v) for n, v in s["by"].items())))
        for i in range(10):
            print("band %d" % (i + 1), " ".join("%s med %.3f [%.3f..%.3f] n=%d" % (sd, S[k]["med"], S[k]["lo"], S[k]["hi"], S[k]["n"])
                                              for sd in "LR" for k in ["band%s%d" % (sd, i)] if k in S))
