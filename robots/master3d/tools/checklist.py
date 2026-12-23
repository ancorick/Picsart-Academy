"""The checklist in WARDROBE.md, from what there is: the form (data/wear_<id>.npz), the frames (renders/wear2/<id>, 88 of
them), the sheets on the site (frontend/public/piecesV2/wear/<id>.json newer than the form) and the line in wear.ts.
python tools/checklist.py"""
import glob, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = os.path.join(os.path.dirname(os.path.dirname(R)), 'frontend')
NO = dict(zip('hoodie tee sweatshirt shirt bomber denim-jacket deer-sweater jersey jeans cargo shorts trousers skirt overalls sneakers winter-boots bunnies keds shoes rain-boots cowboy-boots sandals rollers lights glasses sunglasses backpack bag scarf tie watch gloves wings cap beanie panama beret graduate santa cat-ears bangs curls necklace chain heart pearls hoops bracelets crown halo star tuxedo headphones'.split(), [1, 2, 3, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20, 51, 52, 53, 54, 55, 56, 57, 21, 22, 23, 24, 25, 26, 27, 29, 30, 31, 32, 33, 34, 35, 36, 38, 39, 40, 41, 42, 43, 44, 45, 46, 48, 49, 50, '–', '–']))
PARTS = [('Верх', ['top']), ('Низ', ['bottom']), ('Обувь', ['feet']), ('Аксессуары', ['eyes', 'ears', 'back', 'bag', 'tie', 'wrists', 'hands']), ('Голова', ['head']), ('Украшения', ['necklace', 'earrings', 'bracelets', 'above'])]
L = re.findall(r'\{ id: "([\w-]+)", name: "([^"]+)", on: "(\w+)"', open(os.path.join(R, 'tools', 'list.js'), encoding='utf8').read()); site = open(os.path.join(F, 'src', 'config', 'wear.ts'), encoding='utf8').read(); age = lambda p: os.path.getmtime(p) if os.path.exists(p) else 0
out, left = ['## Чек-лист', '', 'Обновляется командой `python tools/checklist.py`. «Продолжай» начинает с первой неготовой строки.', ''], 0
for name, on in PARTS:
    out += [f'**{name}**', '']
    for i, n, o in sorted((q for q in L if q[2] in on), key=lambda q: (NO[q[0]] == '–', NO[q[0]] if NO[q[0]] != '–' else 0)):
        form, sheet, fr = age(f'{R}/data/wear_{i}.npz'), age(f'{F}/public/piecesV2/wear/{i}.json'), len(glob.glob(f'{R}/renders/wear2/{i}/*.z.png')); ok = sheet and sheet >= form and f'id: "{i}"' in site; left += not ok
        out.append(f'- [{"x" if ok else " "}] {NO[i]} {n}' + ('' if ok else ' (осталось: ' + ('форма, ' if not form else '') + (f'рендер {fr}/88, ' if not sheet >= form and fr < 88 else '') + 'листы на сайт)'))
    out.append('')
out.insert(3, f'Готово {len(L) - left} из {len(L)}.'); p = os.path.join(R, 'WARDROBE.md'); s = open(p, encoding='utf8').read().split('## Чек-лист')[0].rstrip()
open(p, 'w', encoding='utf8', newline='\n').write(s + '\n\n' + '\n'.join(out)); print(out[3], [q for q in out if '[ ]' in q][:3])
