"""Stop sheets for the Tripo work: python compare.py t02  ->  versions/t02/stop_34.png

The 3/4 row: the sprite (analyst-idle, on the canvas the frozen 3/4 camera was fitted to) | v17 | Tripo as
imported (t00) | the version with head A | with head B | an overlay of B on the sprite (red: sprite only, green:
model only). The sprite carries a scarf, a badge and a board: the overlay's red there is not the model's fault."""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROB = os.path.dirname(HERE)
BG, PAGE = (62, 62, 62), (40, 40, 46)


def font(size=19):
    for n in ("arial.ttf", "segoeui.ttf"):
        try:
            return ImageFont.truetype(n, size)
        except OSError:
            pass
    return ImageFont.load_default()


def on_bg(im):
    im = im.convert("RGBA")
    out = Image.new("RGBA", im.size, BG + (255,))
    out.alpha_composite(im)
    return out.convert("RGB")


def sprite_canvas(name="analyst-idle"):
    sp = Image.open(os.path.join(ROB, "..", "frontend", "public", "piecesV2", name + ".webp")).convert("RGBA")
    cam = json.load(open(os.path.join(ROB, "robot_params.json"), encoding="utf-8"))["camera"]["three_quarter"]
    pad, k = cam["pad_px"], cam["k"]
    c = Image.new("RGBA", (sp.width + 2 * pad, sp.height + 2 * pad), (0, 0, 0, 0))
    c.alpha_composite(sp, (pad, pad))
    return c.resize((c.width * k, c.height * k), Image.NEAREST)


def overlay(sprite, model):
    a = np.array(sprite)[..., 3] > 127
    b = np.array(model.resize(sprite.size))[..., 3] > 127
    out = np.full(a.shape + (3,), BG, np.uint8)
    out[a & b] = (200, 200, 200)
    out[a & ~b] = (220, 60, 60)
    out[~a & b] = (60, 200, 90)
    iou = (a & b).sum() / max(1, (a | b).sum())
    return Image.fromarray(out), iou


def sheet(tiles, path, pad=12, head=34, scale=0.75):
    tiles = [(c, t.resize((int(t.width * scale), int(t.height * scale)), Image.LANCZOS)) for c, t in tiles]
    h = max(t.height for _, t in tiles)
    w = sum(t.width for _, t in tiles) + pad * (len(tiles) + 1)
    out = Image.new("RGB", (w, h + head + pad), PAGE)
    d, x = ImageDraw.Draw(out), pad
    for cap, t in tiles:
        d.text((x, 7), cap, fill=(235, 235, 235), font=font())
        out.paste(t, (x, head))
        x += t.width + pad
    out.save(path)
    return path


def stop_34(tag):
    sp = sprite_canvas()
    v17 = Image.open(os.path.join(ROB, "versions", "v17", "render_34.png")).convert("RGBA")
    t00 = Image.open(os.path.join(HERE, "versions", "t00", "34.png")).convert("RGBA")
    a = Image.open(os.path.join(HERE, "versions", tag, "A", "34.png")).convert("RGBA")
    b = Image.open(os.path.join(HERE, "versions", tag, "B", "34.png")).convert("RGBA")
    ov, iou = overlay(sp, b)
    tiles = [("спрайт analyst-idle", on_bg(sp)), ("v17", on_bg(v17)), ("Tripo как есть (t00)", on_bg(t00)),
             (tag + ": голова А", on_bg(a)), (tag + ": голова Б", on_bg(b)),
             ("Б поверх спрайта: красное — спрайт, зелёное — модель", ov)]
    return sheet(tiles, os.path.join(HERE, "versions", tag, "stop_34.png")), iou


if __name__ == "__main__":
    p, iou = stop_34(sys.argv[1])
    print(p, "IoU(B, sprite with its accessories) = %.3f" % iou)
