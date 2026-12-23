"""The sheets shown at a stop: python show.py v00 v17  ->  robots/show/

    34.png            the sprite | the earlier version | this one | this one's overlay (red: sprite only, green: model only)
    front_lines.png   the user's screenshot with their red lines | this version from the same camera with the same red
                      pixels over it | the earlier version likewise
    side.png          the earlier version | this one, strictly from the side
    legs_closeup.png  the legs close: 3/4, front, side; the earlier version over this one
    arms_closeup.png  the arms likewise
    before_after.md   every metric: was / is / tolerance (the form's measurements too)

The front and side renders are made in Blender beforehand (show/raw/<tag>_shot.png, _side.png)."""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "show")
BG = (62, 62, 62)
PAGE = (40, 40, 46)


def font(size=20):
    for name in ("arial.ttf", "segoeui.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def on_bg(im, bg=BG):
    im = im.convert("RGBA")
    out = Image.new("RGBA", im.size, bg + (255,))
    out.alpha_composite(im)
    return out.convert("RGB")


def sheet(tiles, path, pad=12, head=34):
    """tiles: [(caption, image)], side by side, a caption over each."""
    h = max(t.height for _, t in tiles)
    w = sum(t.width for _, t in tiles) + pad * (len(tiles) + 1)
    out = Image.new("RGB", (w, h + head + pad), PAGE)
    d, x = ImageDraw.Draw(out), pad
    for cap, t in tiles:
        d.text((x, 7), cap, fill=(235, 235, 235), font=font(19))
        out.paste(t, (x, head))
        x += t.width + pad
    out.save(path)
    return out.size


def three_quarter(a, b):
    sp = Image.open(os.path.join(HERE, "..", "frontend", "public", "piecesV2", "analyst-idle.webp")).convert("RGBA")
    cam = json.load(open(os.path.join(HERE, "robot_params.json"), encoding="utf-8"))["camera"]["three_quarter"]
    pad, k = cam["pad_px"], cam["k"]
    canvas = Image.new("RGBA", (sp.width + 2 * pad, sp.height + 2 * pad), (0, 0, 0, 0))
    canvas.alpha_composite(sp, (pad, pad))
    canvas = canvas.resize((canvas.width * k, canvas.height * k), Image.NEAREST)
    tiles = [("оригинал: analyst-idle", on_bg(canvas))]
    for t in (a, b):
        tiles.append(("было: " + t if t == a else "стало: " + t, on_bg(Image.open(os.path.join(HERE, "versions", t, "render_34.png")))))
    tiles.append(("оверлей %s: красное — спрайт, зелёное — модель" % b, Image.open(os.path.join(HERE, "versions", b, "overlay.png")).convert("RGB")))
    tiles = [(c, t.resize((t.width * 3 // 4, t.height * 3 // 4), Image.LANCZOS)) for c, t in tiles]
    return sheet(tiles, os.path.join(OUT, "34.png"))


def colourful(rgb):
    """The helmet, its ears and the antenna's ball: what is strongly coloured (the body is white, grey and black)."""
    a = np.asarray(rgb).astype(float)
    mx, mn = a.max(-1), a.min(-1)
    return ((mx - mn) / np.maximum(mx, 1) > 0.45) & (mx > 90)


def box(mask):
    ys, xs = np.nonzero(mask)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def front_lines(a, b):
    """The user's red pixels (the left panel of compare_front_outline.png: their screenshot) over renders from the
    camera fitted to that screenshot, each render placed by the helmet in the screenshot itself (its width from ear
    to ear, its left edge, the top of the antenna's ball): the head is frozen, the same in every version."""
    src = Image.open(os.path.join(HERE, "compare_front_outline.png")).convert("RGB")
    y0, y1 = 38, 768
    p1 = src.crop((10, y0, 452, y1))
    a1 = np.asarray(p1).astype(int)
    red = (a1[..., 0] > 190) & (a1[..., 1] < 70) & (a1[..., 2] < 70)
    rim = 385                                # the helmet ends above this row of the screenshot's panel
    red[:rim + 10] = False                   # the helmet's own red is not a drawn line
    red[red.sum(1) > 120] = False            # nor is the viewport's red axis along the floor
    ys, xs = np.nonzero(red)
    keep = ~((ys >= 688) & (np.abs(xs - 221) <= 13))  # nor the 3D cursor's ring (between the boots, under their lines)
    red = np.zeros_like(red)
    red[ys[keep], xs[keep]] = True
    head = colourful(p1)
    head[rim:] = False
    hb = box(head)
    tiles, placed = [("ваш скриншот с красными линиями", p1)], {}
    for t in (b, a):
        r = on_bg(Image.open(os.path.join(OUT, "raw", t + "_shot.png")))
        rb = box(colourful(r))
        s = (hb[2] - hb[0]) / (rb[2] - rb[0])
        rs = r.resize((round(r.width * s), round(r.height * s)), Image.LANCZOS)
        sb = box(colourful(rs))
        pan = Image.new("RGB", p1.size, BG)
        pan.paste(rs, (int(hb[0] - sb[0]), int(hb[1] - sb[1])))
        nb = box(colourful(pan))
        placed[t] = [int(nb[i] - hb[i]) for i in range(4)]  # the helmet's box against the screenshot's: left, top, right, bottom
        arr = np.asarray(pan).copy()
        arr[red] = (255, 0, 0)
        tiles.append((("стало: %s" if t == b else "было: %s") % t + " + те же красные пиксели", Image.fromarray(arr)))
    size = sheet(tiles, os.path.join(OUT, "front_lines.png"))
    return size, placed, int(red.sum())


def side(a, b):
    tiles = []
    for t in (a, b):
        r = Image.open(os.path.join(OUT, "raw", t + "_side.png")).convert("RGBA")
        tiles.append((("было: " if t == a else "стало: ") + t + ", строго сбоку", on_bg(r)))
    tiles = [(c, t.resize((t.width * 3 // 4, t.height * 3 // 4), Image.LANCZOS)) for c, t in tiles]
    return sheet(tiles, os.path.join(OUT, "side.png"))


CROPS = {  # (left, top, right, bottom) of each picture, per close-up
    "legs": {"34": (20, 880, 600, 1232), "front": (170, 840, 630, 1110), "side": (210, 840, 610, 1110)},
    "arms": {"34": (0, 560, 804, 1010), "front": (40, 470, 760, 960), "side": (230, 470, 650, 960)},
}


def closeup(a, b, what):
    """Two rows (was, is), three pictures each (3/4, front, side), the same crop for both versions."""
    rows = []
    for t in (a, b):
        pics = {"34": os.path.join(HERE, "versions", t, "render_34.png"), "front": os.path.join(OUT, "raw", t + "_front.png"),
                "side": os.path.join(OUT, "raw", t + "_side.png")}
        rows.append((t, [(v, on_bg(Image.open(pics[v])).crop(CROPS[what][v])) for v in ("34", "front", "side")]))
    pad, head, lab = 12, 34, 110
    w = lab + sum(im.width for _, im in rows[0][1]) + pad * 4
    hh = max(im.height for _, im in rows[0][1])
    out = Image.new("RGB", (w, head + 2 * (hh + pad) + pad), PAGE)
    d = ImageDraw.Draw(out)
    x = lab + pad
    for v, im in rows[0][1]:
        d.text((x, 7), {"34": "3/4", "front": "спереди", "side": "сбоку"}[v], fill=(235, 235, 235), font=font(19))
        x += im.width + pad
    for r, (t, pics) in enumerate(rows):
        y = head + r * (hh + pad)
        d.text((pad, y + hh // 2 - 12), ("было: " if t == a else "стало: ") + t, fill=(235, 235, 235), font=font(19))
        x = lab + pad
        for _, im in pics:
            out.paste(im, (x, y))
            x += im.width + pad
    path = os.path.join(OUT, what + "_closeup.png")
    out.save(path)
    return out.size


def table(a, b):
    def rows(t):
        rep = json.load(open(os.path.join(HERE, "versions", t, "metrics.json"), encoding="utf-8"))
        out = {r["id"]: r for r in rep["rows"]}
        out.update({"shape_" + r["id"]: r for r in rep["shape"]})
        return out, rep

    (A, ra), (B, rb) = rows(a), rows(b)
    f = lambda x, d=3: "—" if x is None else ("%." + str(d) + "f") % x
    yes = lambda r: "—" if r is None or r.get("ok") is None else ("да" if r["ok"] else ("нет (голова заморожена)" if r.get("frozen") else "**нет**"))
    L = ["# Было / стало: %s → %s" % (a, b), "",
         "Длины в камере 3/4 — в h (высота шлема на картинке). Цель — медиана по спрайтам, допуск — их разброс.", "",
         "## Замеры в камере 3/4", "", "| метрика | было | стало | цель | допуск | было в допуске | стало в допуске |", "|---|---|---|---|---|---|---|"]
    for i, r in B.items():
        if i.startswith("shape_"):
            continue
        r0 = A.get(i)
        L.append("| %s | %s | %s | %s | %s | %s | %s |" % (r["label"], f((r0 or {}).get("model")), f(r.get("model")), f(r.get("med")),
                                                           ("%s–%s" % (f(r["lo"]), f(r["hi"]))) if r.get("lo") is not None else "—", yes(r0), yes(r)))
    L += ["", "## Форма: собственные размеры модели против стартовых целей протокола", "",
          "«—» в последнем столбце: стартовую цель перекрывает замер спрайта или ваш рисунок (сказано в примечании).", "",
          "| метрика | было | стало | цель | источник | стало в цели | примечание |", "|---|---|---|---|---|---|---|"]
    for i, r in B.items():
        if not i.startswith("shape_"):
            continue
        r0 = A.get(i)
        L.append("| %s | %s | %s | %s–%s | %s | %s | %s |" % (r["label"], f((r0 or {}).get("model")), f(r.get("model")), f(r["lo"], 2), f(r["hi"], 2),
                                                              r["source"], yes(r), r.get("note", "")))
    ia, ib = ra["iou"], rb["iou"]
    L += ["", "## Силуэт против analyst-idle", "", "| | было | стало |", "|---|---|---|",
          "| IoU в той же камере | %.3f | %.3f |" % (ia["aligned"], ib["aligned"]),
          "| IoU по чистым местам спрайта | %.3f | %.3f |" % (ia["aligned_clean"], ib["aligned_clean"]),
          "| IoU по габаритам | %.3f | %.3f |" % (ia["boxed"], ib["boxed"]), "",
          "## Читаемость силуэта (пиксели спрайта)", "", "| | было | стало |", "|---|---|---|"]
    la, lb = ra["legible"]["модель 1×"], rb["legible"]["модель 1×"]
    for key, name in (("gap_far", "просвет дальняя рука–торс"), ("gap_near", "просвет ближняя рука–торс"), ("gap_legs", "просвет между ногами")):
        L.append("| %s | %s | %s |" % (name, la[key], lb[key]))
    L.append("| самая тонкая конечность | %.1f | %.1f |" % (ra["limb_min_px"], rb["limb_min_px"]))
    L += ["", "Симметрия: наибольшее отклонение %.1e м (порог 1e-4)." % rb["symmetry"]["worst"], ""]
    FA = {r["id"]: r for r in ra.get("form", [])}
    if rb.get("form"):
        L += ["## Форма: новые метрики шага (оси, асимметрия, углы контура, гладкость, красные линии)", "",
              "«справочно» — без цели (сказано в примечании).", "",
              "| метрика | было | стало | цель, допуск | было в допуске | стало в допуске | примечание |", "|---|---|---|---|---|---|---|"]
        for r in rb["form"]:
            r0 = FA.get(r["id"])
            tol = ("%s–%s" % (f(r["lo"]), f(r["hi"]))) if r.get("lo") is not None else "справочно"
            L.append("| %s | %s | %s | %s | %s | %s | %s |" % (r.get("label", r["id"]), f((r0 or {}).get("model")), f(r.get("model")), tol,
                                                             yes(r0), yes(r), r.get("note", "")))
        L.append("")
    left = [i for i, r in B.items() if r.get("ok") is False and (A.get(i) or {}).get("ok") is True and not r.get("frozen")]
    left += [r["id"] for r in rb.get("form", []) if r.get("ok") is False and (FA.get(r["id"]) or {}).get("ok") is True]
    L += ["## Что вышло из допуска против %s" % a, "", ", ".join(left) if left else "Ничего: всё, что было в допуске в %s, в допуске и в %s." % (a, b), ""]
    with open(os.path.join(OUT, "before_after.md"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(L))
    bad = lambda R: [i for i, r in R.items() if r.get("ok") is False and not r.get("frozen")]
    return len(bad(A)), len(bad(B)), [B[i]["label"] for i in bad(B)]


if __name__ == "__main__":
    a, b = sys.argv[1], sys.argv[2]
    os.makedirs(OUT, exist_ok=True)
    print("34", three_quarter(a, b))
    print("front", front_lines(a, b))
    print("side", side(a, b))
    print("legs", closeup(a, b, "legs"))
    print("arms", closeup(a, b, "arms"))
    print("table", table(a, b))
