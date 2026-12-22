"""t03's stop sheet: python compare3.py  ->  versions/t03/stop_34.png

The 3/4 row: the sprite (analyst-idle, on the canvas the frozen 3/4 camera was fitted to) | v23 | t02 (head B,
clay) | t03 clay | t03 in v23's plain build colours (white, black joints: not the materials step) | t03 over the
sprite (red: sprite only, green: model only; the sprite's scarf, badge and board are red by design)."""
import os

from PIL import Image

from compare import HERE, ROB, on_bg, overlay, sheet, sprite_canvas


def stop_34(tag="t03"):
    sp = sprite_canvas()
    v23 = Image.open(os.path.join(ROB, "versions", "v23", "render_34.png")).convert("RGBA")
    t02 = Image.open(os.path.join(HERE, "versions", "t02", "B", "34.png")).convert("RGBA")
    g = Image.open(os.path.join(HERE, "versions", tag, "grey", "34.png")).convert("RGBA")
    c = Image.open(os.path.join(HERE, "versions", tag, "colour", "34.png")).convert("RGBA")
    ov, iou = overlay(sp, g)
    tiles = [("спрайт analyst-idle", on_bg(sp)), ("v23", on_bg(v23)), ("t02 (голова Б)", on_bg(t02)),
             (tag + ": глина", on_bg(g)), (tag + ": цвета сборки v23", on_bg(c)),
             (tag + " поверх спрайта (красн. — спрайт, зел. — модель)", ov)]
    return sheet(tiles, os.path.join(HERE, "versions", tag, "stop_34.png")), iou


if __name__ == "__main__":
    print(stop_34())
