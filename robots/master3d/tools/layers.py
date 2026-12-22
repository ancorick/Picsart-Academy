"""blender -b robot_master.blend --python tools/layers.py -- passes <ids|all> [directions] [frames]
   |   -- robot (sitting and with a cup: the robot itself)   |   -- direct <file.json>   |   -- check
Renders what to_site.py needs, in a Blender of its own (the one open is left alone)"""
import sys, os
TOOLS = os.path.dirname(os.path.abspath(__file__))
ns = {'__name__': 'm3d'}
for f in ('scene.py', 'walk.py', 'dress.py'):
    p = os.path.join(TOOLS, f)
    exec(compile(open(p, encoding='utf8').read(), p, 'exec'), ns)
a = sys.argv[sys.argv.index('--') + 1:]
ns['studio'](), ns['build'](), ns['start']()
ALL = [t['id'] for t in ns['things']()]
if a[0] == 'direct':
    import json
    q = json.load(open(a[1], encoding='utf8'))
want = ALL if a[0] == 'check' else {i for s in q['sets'].values() for i in s} if a[0] == 'direct' else () if a[0] in ('robot', 'depth') else ALL if a[1] == 'all' else a[1].split(',')
for i in want:
    ns['put_on'](i)
DIAG = ('front-left', 'front-right', 'back-left', 'back-right')
WAYS = tuple(ns['WAYS'])
if a[0] == 'robot':
    for k, dirs in (('sit', DIAG), ('sofa', DIAG), ('coffee', WAYS)):
        ns['show']([])
        ns['frames'](os.path.join('walk', 'frames'), dirs, (k,))
elif a[0] == 'depth':      # the robot's own depth, for what lies on it as a shadow
    import bpy
    ns['show']([])
    bpy.context.view_layer.material_override = ns['depth_stuff']()
    bpy.context.scene.view_settings.view_transform = 'Raw'
    bpy.context.scene.cycles.use_denoising, bpy.context.scene.cycles.max_bounces = False, 0
    ns['frames'](os.path.join('wear2', '_robot'), WAYS, (None, *range(8), 'coffee'), samples=16)
    ns['frames'](os.path.join('wear2', '_robot'), DIAG, ('sit', 'sofa'), samples=16)
elif a[0] == 'check':
    print('CUT INTO EACH OTHER', ns['touches'](), flush=True)
    print('SEEN THROUGH', ns['peeks'](), flush=True)
elif a[0] == 'direct':
    ns['direct'](q['tag'], q['sets'], q['frames'])
else:
    ids = want
    dirs = a[2].split(',') if len(a) > 2 else WAYS
    want = a[3].split(',') if len(a) > 3 else None
    for i in ids:
        ks = [k for k in (None, *range(8)) if not want or ('stand' if k is None else str(k)) in want]
        if ks:
            ns['passes']('wear2', dirs, ks, [i])
        for k in ('coffee', 'sit', 'sofa'):
            ds = [d for d in dirs if k == 'coffee' or d in DIAG]
            if ds and (not want or k in want):
                ns['passes']('wear2', ds, (k,), [i])
print('ALL DONE', flush=True)
