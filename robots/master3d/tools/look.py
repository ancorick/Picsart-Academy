"""blender -b robot_master.blend --python tools/look.py -- <out dir> <id:r,g,b[,r,g,b: its second colour][+id:r,g,b...]> <dir_frame,...> [px scale] [samples]
Quick looks at the robot in things of given colours (to work on their form), nothing kept but the pictures asked for"""
import sys, os
TOOLS = os.path.dirname(os.path.abspath(__file__))
ns = {'__name__': 'm3d'}
for f in ('scene.py', 'walk.py', 'dress.py'):
    p = os.path.join(TOOLS, f)
    exec(compile(open(p, encoding='utf8').read(), p, 'exec'), ns)
a = sys.argv[sys.argv.index('--') + 1:]
ns['studio'](), ns['build'](), ns['start']()
import bpy, re
for nth, look in enumerate(a[1].split('+++')):
    ns['pose'](None)      # (a thing is put on standing)
    what = {}
    for q in look.split('+'):
        i, _, c = q.partition(':')
        what[i] = tuple(map(int, c.split(','))) if c else (128, 128, 128)
    for i, c in what.items():
        ns['put_on'](i)
        ns['own'](i, c[:3], c[3:] or 0.)
    ns['show'](list(what))
    up = float(a[3]) if len(a) > 3 else 1.5
    for fr in a[2].split(','):
        d, k = fr.rsplit('_', 1)
        k = None if k == 'stand' else int(k) if k.isdigit() else k
        az, el = ns['look'](d)
        ns['pose'](k, ns['way'](d) if isinstance(k, int) else (0., 0.))
        ns['shoot'](os.path.join(a[0], f'{nth}_{fr}' + '.png'), int(a[4]) if len(a) > 4 else 24, az=az, el=el, box=((0, 0, 1.1), ns['BOX'][1] / ns['PXH'], ns['BOX'][0] * up, ns['BOX'][1] * up))
