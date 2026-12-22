"""A contact sheet of a Tripo version's renders: python sheet.py t00 [t01 ...] -> versions/<last>/sheet.png"""
import os
import sys
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
BG, PAGE = (62, 62, 62), (40, 40, 46)


def font(size=18):
    for n in ("arial.ttf", "segoeui.ttf"):
        try:
            return ImageFont.truetype(n, size)
        except OSError:
            pass
    return ImageFont.load_default()


def on_bg(p):
    im = Image.open(p).convert("RGBA")
    out = Image.new("RGBA", im.size, BG + (255,))
    out.alpha_composite(im)
    return out.convert("RGB")


def sheet(tags, views=("34", "front", "side", "back"), scale=0.5, sub=""):
    rows = []
    for t in tags:
        rows.append([(v, on_bg(os.path.join(HERE, "versions", t, sub, v + ".png"))) for v in views if os.path.exists(os.path.join(HERE, "versions", t, sub, v + ".png"))])
    rows = [[(v, im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)) for v, im in r] for r in rows]
    W = 90 + max(sum(im.width + 10 for _, im in r) for r in rows)
    H = 30 + sum(max(im.height for _, im in r) + 10 for r in rows)
    out = Image.new("RGB", (W, H), PAGE)
    d = ImageDraw.Draw(out)
    y = 30
    for t, r in zip(tags, rows):
        d.text((8, y + 10), t, fill=(235, 235, 235), font=font(20))
        x = 90
        for v, im in r:
            if y == 30:
                d.text((x, 6), v, fill=(235, 235, 235), font=font())
            out.paste(im, (x, y))
            x += im.width + 10
        y += max(im.height for _, im in r) + 10
    path = os.path.join(HERE, "versions", tags[-1], sub, "sheet.png")
    out.save(path)
    return path


if __name__ == "__main__":
    print(sheet(sys.argv[1:]))
