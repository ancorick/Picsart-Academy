"""The site's own files laid over each other as the map lays them, against whole renders of the robot in the same things:
numbers for every direction, renders/wear/check.png (whole / laid / the difference, 6 times as strong) and
renders/wear/close.png (the same close: neck, shoulders, armpits, elbows, cups). Run after to_site.py: python check_layers.py"""
import json, os
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw, ImageFont
from to_site import half, over, things, F, W, KS, POSES
IDS = [t['id'] for t in things()]; BOX = json.load(open(os.path.join(W, 'box.json'))); BG = np.array([150, 170, 190]) / 255
D = [('front', 'Вперёд'), ('front-left', 'Вперёд-влево'), ('left', 'Влево'), ('back-left', 'Назад-влево'), ('back', 'Назад'), ('back-right', 'Назад-вправо'), ('right', 'Вправо'), ('front-right', 'Вперёд-вправо')]
font = lambda n: ImageFont.truetype('segoeui.ttf', n)


def file(d, k, i=None):
    a = np.asarray(Image.open(os.path.join(F, 'public', 'piecesV2', f'master3d-{d}-' + ('walk' + k if k.isdigit() else k) + (f'.{i}' if i else '') + '.webp')).convert('RGBA')).astype(float) / 255
    a[..., :3] *= a[..., 3:]; return a


def laid(d, k, ids):
    a = file(d, k)
    for i in ids: a = over(file(d, k, i), a)
    return a


def whole(d, k, name):
    a = half(os.path.join(W, name, f'{d}_{k}.png')); x, y = BOX[d + ' ' + k if k in POSES else d]; h, w = file(d, k).shape[:2]; return a[y:y + h, x:x + w]


on = lambda a, bg=BG: a[..., :3] + (1 - a[..., 3:]) * bg
def one(a):
    d, k = a; o = {}
    for name, ids in [(i, [i]) for i in IDS] + [('whole', IDS)]:
        p, q = whole(d, k, name), laid(d, k, ids); r = []
        # (on a light floor and on a dark one: a line of the wrong lightness at an edge shows on one of them)
        for bg in (np.array([.93, .94, .96]), np.array([.16, .16, .18])):
            e = np.abs(on(p, bg) - on(q, bg)).max(-1) * 255; m = p[..., 3] > .01; r.append((e[m].mean(), np.percentile(e[m], 99), (e > 40).sum(), e.max()))
        o[name] = np.max(r, 0)
    return d, k, o


img = lambda a: Image.fromarray((a * 255 + .5).clip(0, 255).astype(np.uint8))
def cut(i, x, y, c, dark):
    o = Image.new('RGB', (c, c), (0, 0, 0) if dark else tuple(int(v * 255 + .5) for v in BG)); o.paste(i, (round(c / 2 - x), round(c / 2 - y))); return o


def three(d, k): p, q = on(whole(d, k, 'whole')), on(laid(d, k, IDS)); return img(p), img(q), img(np.abs(p - q).max(-1, keepdims=True).repeat(3, -1) * 6)


if __name__ == '__main__':
    with ProcessPoolExecutor(6) as ex: res = list(ex.map(one, [(d, k) for d, _ in D for k in KS] + [(d, k) for k, ways in POSES.items() for d, _ in D if not ways or d in ways]))
    print('of 255, of each direction (then of each pose) the worst of its frames: mean | 99% | pixels off by more than 40 | greatest')
    for d, _ in D: print(f'{d:12s}', '   '.join(f'{n}: ' + ' | '.join(f'{v:.1f}' for v in np.max([o[n] for e, k, o in res if e == d and k in KS], 0)) for n in [*IDS, 'whole']))
    for q in POSES: print(f'{q:12s}', '   '.join(f'{n}: ' + ' | '.join(f'{v:.1f}' for v in np.max([o[n] for _, k, o in res if k == q], 0)) for n in [*IDS, 'whole']))
    ks = ('stand', '0', '3'); w, h = 330, 540; o = Image.new('RGB', (180 + 9 * w, 90 + 8 * h), (226, 231, 238)); g = ImageDraw.Draw(o)
    for c, k in enumerate(ks):
        g.text((180 + (c * 3 + 1.5) * w, 28), 'стойка' if k == 'stand' else f'кадр {int(k) + 1}', font=font(34), fill=(29, 42, 68), anchor='mm')
        for j, t in enumerate(('цельный', 'склеенный', 'разница ×6')): g.text((180 + (c * 3 + j + .5) * w, 68), t, font=font(26), fill=(90, 104, 131), anchor='mm')
    for r, (d, t) in enumerate(D):
        g.text((14, 90 + (r + .5) * h), t.replace('-', '-\n'), font=font(28), fill=(29, 42, 68), anchor='lm')
        for c, k in enumerate(ks):
            for j, i in enumerate(three(d, k)): o.paste(i, (180 + (c * 3 + j) * w + (w - i.width) // 2, 90 + r * h + (h - i.height) // 2))
    o.resize((o.width * 2 // 3, o.height * 2 // 3), 3).save(os.path.join(W, 'check.png'))
    # close: (what, direction, frame, the middle from the robot's point on the floor: right, up, in the site's pixels)
    at = json.load(open(os.path.join(os.path.dirname(W), 'walk', 'frames', 'at.json')))
    Z = [('шея', 'front', 'stand', 0, 186), ('шея сзади', 'back-right', '0', 0, 190), ('плечо', 'front-left', '0', 62, 165), ('плечо сзади', 'back', '4', 65, 160), ('подмышка', 'front', '0', -62, 135), ('подмышка сбоку', 'back-left', '4', -45, 135), ('локоть', 'front-left', '4', 85, 125), ('локоть', 'right', '0', -5, 120), ('чашка', 'front', 'stand', 128, 270), ('чашка сбоку', 'left', '3', 30, 270), ('дуга', 'back-right', 'stand', 30, 372), ('низ пиджака', 'front-right', '2', 0, 90)]
    c, z, nc = 84, 3, 3; cw = c * z; o = Image.new('RGB', (nc * (3 * cw + 30), 4 * (cw + 62) + 10), (226, 231, 238)); g = ImageDraw.Draw(o)
    for n, (t, d, k, x, y) in enumerate(Z):
        X, Y = n % nc * (3 * cw + 30) + 10, n // nc * (cw + 62) + 50; ax, ay = at[d][0] - BOX[d][0] + x, at[d][1] - BOX[d][1] - y
        g.text((X, Y - 24), f'{t}: цельный, склеенный, разница ×6', font=font(24), fill=(29, 42, 68), anchor='lm')
        for j, i in enumerate(three(d, k)): o.paste(cut(i, ax, ay, c, j == 2).resize((cw, cw), 3), (X + j * (cw + 4), Y))
    o.save(os.path.join(W, 'close.png'))
