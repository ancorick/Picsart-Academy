"""Puts the things of wear.py on the robot in Blender, each thing a collection of its own objects in "Accessories", fixed to
the robot's parts (the robot's own meshes are not touched). After scene.py and walk.py in the same namespace:
ns["put_on"]("tuxedo"), ns["show"](["tuxedo"]), ns["layers"](...)."""
import bpy, json, os, re, numpy as np
from mathutils import Vector

PLACE = {'body': 'Torso', 'top': 'Torso', 'neck': 'Torso', 'necklace': 'Torso', 'bracelets': 'Torso', 'earrings': 'Head', 'above': 'Head', 'tie': 'Torso', 'back': 'Torso', 'bag': 'Torso', 'head': 'Head', 'ears': 'Head', 'eyes': 'Head', 'crown': 'Head', 'bottom': 'Torso', 'feet': 'Torso', 'hands': 'Torso', 'wrists': 'Torso'}
LIST = os.environ.get('WEAR_LIST') or os.path.join(os.path.dirname(os.path.dirname(ROOT)), 'frontend', 'src', 'config', 'wear.ts')


def things():
    s = open(LIST, encoding='utf8').read()
    o = [dict(id=m[1], name=m[2], on=m[3], over=int(m[4])) for m in re.finditer(r'^\s*\{ id: "([\w-]+)", name: "([^"]+)", on: "(\w+)", over: (\d+)', s, re.M)]
    return sorted(o, key=lambda t: t['over'])


# What things are made of. The painted ones have no colour of their own: paint() gives them all one (the neutral grey, black,
# or a real colour to compare with), the others are always as they are.
#   key: name, colour (None: painted; (k, r, g, b): painted k times the colour and that much of its own added: lighter turned-up
#   denim, darker ribs), roughness, coat, specular, metallic, sheen, light (1: it shines in its colour, 2: it shines in the
#   thing's second colour, wear.ts: second)
# A mesh with 'k', 'add' and 'k2' (how much of the second colour) of its own at every point (a check, a deer, a number) is
# painted by them: material(..., True).
KINDS = {
    'cloth': ('Suit cloth', None, .78, 0., .28, 0, .12), 'satin': ('Suit satin', (15, 15, 18), .30, .15, .5, 0, 0), 'linen': ('Shirt linen', (243, 243, 244), .62, 0., .35, 0, 0),
    'rubber': ('Headphones black', None, .46, 0., .42, 0, 0), 'pad': ('Headphones pad', (27, 27, 30), .5, 0., .4, 0, 0), 'shell': ('Headphones shell', None, .36, .1, .5, 0, 0), 'metal_grey': ('Headphones grey', (92, 95, 106), .36, .1, .5, 0, 0), 'plate': ('Headphones plate', (70, 73, 84), .40, .1, .5, 0, 0),
    'fleece': ('Fleece', None, .86, 0., .22, 0, .16), 'knit': ('Knit', None, .82, 0., .25, 0, .14), 'cord': ('Cord', (236, 236, 238), .75, 0., .3, 0, .05), 'steel': ('Steel', (196, 199, 206), .26, 0., .5, 1, 0),
    'denim': ('Denim', None, .80, 0., .24, 0, .10), 'thread': ('Thread', (214, 146, 74), .7, 0., .3, 0, 0), 'brass': ('Brass', (206, 160, 92), .30, 0., .5, 1, 0),
    'leather': ('Leather', None, .44, .06, .45, 0, 0), 'sole': ('Sole rubber', None, .55, 0., .4, 0, 0), 'foam': ('Foam white', (238, 238, 240), .55, 0., .4, 0, 0), 'cotton': ('Cotton white', (240, 240, 242), .72, 0., .3, 0, .05),
    'navy': ('Navy thread', (34, 36, 66), .7, 0., .3, 0, 0), 'twill': ('Twill', None, .74, 0., .28, 0, .08), 'metal': ('Painted metal', None, .20, 0., .5, 1, 0),
    'denim_in': ('Denim inside', (.62, .20, .20, .21), .84, 0., .22, 0, .10), 'rib': ('Ribs', (.56, .034, .034, .037), .82, 0., .25, 0, .14), 'nylon': ('Nylon', None, .40, 0., .42, 0, .05), 'darker': ('Darker leather', (.45, .006, .006, .007), .5, 0., .4, 0, 0),
    'gloss': ('Glossy leather', None, .16, .45, .5, 0, 0), 'wet': ('Glossy rubber', None, .12, .35, .5, 0, 0), 'plush': ('Plush', None, .92, 0., .15, 0, .35), 'fur': ('Fur white', (240, 236, 230), .95, 0., .15, 0, .30), 'silk': ('Silk', None, .34, 0., .45, 0, .08), 'hair': ('Hair', None, .42, 0., .42, 0, .05), 'feather': ('Feather', None, .70, 0., .3, 0, .20), 'pearl': ('Pearl', None, .18, .5, .5, 0, .10),
    'black': ('Black rubber', (24, 24, 27), .5, 0., .4, 0, 0), 'dark': ('Dark leather', (46, 36, 32), .45, .05, .45, 0, 0), 'gum': ('Gum sole', (176, 122, 78), .6, 0., .35, 0, 0), 'cream': ('Cream', (240, 228, 204), .7, 0., .3, 0, .05), 'pinkish': ('Pink inside', (246, 158, 178), .8, 0., .25, 0, .10), 'screen': ('Watch screen', (8, 9, 14), .08, .5, .5, 0, 0), 'face': ('Watch face', (96, 214, 240), .4, 0., .3, 0, 0, 3), 'gold': ('Gold', (255, 196, 90), .20, 0., .5, 1, 0), 'gem': ('Gem', (214, 38, 74), .05, .6, .6, 0, 0),
    'gold_thread': ('Gold thread', (238, 182, 62), .55, 0., .4, 0, .10),
    'halo': ('Halo', None, .3, 0., .3, 0, 0, 1), 'strip': ('Light strip', (0, 0, 0), .3, 0., .3, 0, 0, 2),
}
NEUTRAL = .5


def material(key, own=False):
    """one of KINDS; own: painted by its mesh's points"""
    name, col, rough, coat, spec, met, sheen, light = (*KINDS[key], 0)[:8]
    name += ' by points' if own else ''
    m = bpy.data.materials.get(name)
    if m and m.get('made'):
        return m
    painted = own or col is None or len(col) == 4
    m, b = principled(name, lin(*col) if not painted else (NEUTRAL,) * 3 + (1,), rough, coat, spec)
    b.inputs['Metallic'].default_value = met
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Sheen Roughness'].default_value = .5
    nt, new = m.node_tree, m.node_tree.nodes.new
    if own or (col and len(col) == 4):
        c, q = new('ShaderNodeRGB'), new('ShaderNodeVectorMath')
        c.name, q.operation = 'paint', 'MULTIPLY_ADD'
        nt.links.new(c.outputs[0], q.inputs[0])
        end = q
        if own:      # (what of it is in the thing's second colour)
            c2, q2, x2 = new('ShaderNodeRGB'), new('ShaderNodeVectorMath'), new('ShaderNodeAttribute')
            c2.name, q2.operation, x2.attribute_name, c2.outputs[0].default_value = 'second', 'MULTIPLY_ADD', 'k2', (0, 0, 0, 1)
            nt.links.new(c2.outputs[0], q2.inputs[0]), nt.links.new(x2.outputs['Color'], q2.inputs[1]), nt.links.new(q.outputs[0], q2.inputs[2])
            end = q2
        for n, j in (('k', 1), ('add', 2)):
            if own:
                x = new('ShaderNodeAttribute')
                x.attribute_name = n
                nt.links.new(x.outputs['Color'], q.inputs[j])
            else:
                q.inputs[j].default_value = (col[0],) * 3 if j == 1 else col[1:]
        nt.links.new(end.outputs[0], b.inputs['Base Color'])
    if light:
        b.inputs['Emission Strength'].default_value = .9 if light < 3 else .6
        if light == 3:
            b.inputs['Emission Color'].default_value = lin(*col)
    m['made'], m['painted'], m['light'] = 1, int(painted), light
    return m


def tint(m, c, glow=0.):
    """one material in a colour: a number (linear, grey) or (r, g, b) of the screen, and in the thing's second one"""
    c, glow = ((x, x, x, 1) if np.ndim(x) == 0 else lin(*x) for x in (c, glow))
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    if m.get('painted'):
        q = m.node_tree.nodes.get('paint')
        if q:
            q.outputs[0].default_value = c
        else:
            b.inputs['Base Color'].default_value = c
        q = m.node_tree.nodes.get('second')
        if q:
            q.outputs[0].default_value = glow
    if m.get('light') in (1, 2):
        b.inputs['Emission Color'].default_value = c if m['light'] == 1 else glow


def paint(c, glow=0.):
    """all the painted materials in one colour"""
    for m in bpy.data.materials:
        if m.get('made'):
            tint(m, c, glow)


def own(i, c, glow=0.):
    """the thing i's painted materials: copies of its own, in its own colour; returns what they were"""
    was = {}
    for o in bpy.data.collections[i].objects:
        m = o.data.materials[0]
        if m.get('painted') or m.get('light') == 2:
            was[o.name] = m
            q = bpy.data.materials.get(f'{m.name} {i}') or m.copy()
            q.name = f'{m.name} {i}'
            tint(q, c, glow)
            o.data.materials[0] = q
    return was


def clear_glass(name, see, shine):
    """what one looks through: `see` of what is behind it, and its own shine"""
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o, x, t, g, f = (nt.nodes.new('ShaderNode' + n) for n in ('OutputMaterial', 'MixShader', 'BsdfTransparent', 'BsdfGlossy', 'Fresnel'))
    t.inputs['Color'].default_value = (*see, 1)
    g.inputs['Roughness'].default_value = .06
    g.inputs['Color'].default_value = (shine,) * 3 + (1,)
    f.inputs['IOR'].default_value = 1.30
    nt.links.new(f.outputs[0], x.inputs[0]), nt.links.new(t.outputs[0], x.inputs[1]), nt.links.new(g.outputs[0], x.inputs[2]), nt.links.new(x.outputs[0], o.inputs[0])
    return m


GLASS = {'glass': ('Glass clear', (1, 1, 1), .55), 'shade': ('Glass dark', (.44, .45, .49), .8)}


def stuff(key, own=False):
    return clear_glass(*GLASS[key]) if key in GLASS else material(key, own)


def put_on(name):
    t = next(t for t in things() if t['id'] == name)
    top = bpy.data.collections.get('Accessories') or bpy.data.collections.new('Accessories')
    if top.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(top)
    C = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if C.name not in top.children:
        top.children.link(C)
    for o in list(C.objects):
        me = o.data
        REST.pop(o.name, None)
        bpy.data.objects.remove(o)
        if me.users == 0:
            bpy.data.meshes.remove(me)
    D = np.load(os.path.join(ROOT, 'data', f'wear_{name}.npz'))
    R, meta = bpy.data.collections['Robot'].objects, json.loads(str(D['meta']))
    C['second'] = 0
    C['tuck'] = meta.pop('_tuck', None) or (.125, .118)      # (its hem, over the heel and so much higher over the toe: walk.py's tuck)
    bpy.context.view_layer.update()
    for part, (on, mat, side) in meta.items():
        for s in ((1, -1) if side == 1 else (1,) if side == 3 else (-1,) if side == 4 else (0,)):
            V, N_, F, k = [], [], [], 0
            for q in ((1, -1) if side == 2 else (s or 1,)):
                v, n, f = (D[f'{part}.{x}'].copy() for x in 'vnf')
                if q < 0:
                    v[:, 0] *= -1
                    n[:, 0] *= -1
                    f = f[:, ::-1]
                V.append(v), N_.append(n), F.append(f + k)
                k += len(v)
            v, n, f = map(np.concatenate, (V, N_, F))
            bent = (on or '') in ('Leg', 'Pants', 'Skirt')
            end = '' if not s else '.L' if s > 0 else '.R'
            par = None if bent else R[(on or PLACE[t['on']]) + end]
            me = bpy.data.meshes.new(f'{name} {part}')
            me.from_pydata((v - (np.array(par.matrix_world.translation) if par else 0)).tolist(), [], [tuple(dict.fromkeys(x)) for x in f.tolist()])
            dyed = f'{part}.k' in D.files
            me.materials.append(stuff(mat, dyed))
            for q in ('k', 'add', 'k2') if dyed else ():
                x = np.ones((len(D[f'{part}.k']), 4), np.float32)
                x[:, :3] = D[f'{part}.{q}'].reshape(len(x), -1) if f'{part}.{q}' in D.files else 0
                C['second'] = C.get('second', 0) or int(q == 'k2' and x[:, 0].max() > 0)
                me.color_attributes.new(q, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.tile(x, (2 if side == 2 else 1, 1)).ravel())
            me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
            me.update()
            me.normals_split_custom_set_from_vertices(n.tolist())
            o = bpy.data.objects.new(f'{name} {part}' + end, me)
            C.objects.link(o)
            o.visible_glossy = t['on'] != 'head'      # (a hat is not mirrored in the visor: it would seem to be seen through)
            if bent:      # (no parent: walk.py's legs() moves its points)
                o['bend'] = on + end
                bpy.context.view_layer.update()
                rest_of(o)
            else:
                o.parent = par
    return C


def show(names):
    """which of the things are worn"""
    top = bpy.data.collections.get('Accessories')
    for C in top.children if top else ():
        for o in C.objects:
            o.hide_render = o.hide_viewport = C.name not in names


# ---------- the layers ----------
def hold(on):
    """the robot as a mask: what it hides is cut out, itself not drawn"""
    for o in [*bpy.data.collections['Robot'].objects, *(m for m in [bpy.data.objects.get('Mug')] if m)]:
        o.is_holdout = on


NEAR = 1.3      # the depth picture: 1 so much nearer than the robot's middle (0, 0, 1.1), 0 so much farther (h)


def depth_stuff():
    m = bpy.data.materials.get('_depth') or bpy.data.materials.new('_depth')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    o, e, c, r = (nt.nodes.new('ShaderNode' + n) for n in ('OutputMaterial', 'Emission', 'CameraData', 'MapRange'))
    r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = 9. + NEAR, 9. - NEAR
    nt.links.new(c.outputs['View Z Depth'], r.inputs['Value']), nt.links.new(r.outputs[0], e.inputs[0]), nt.links.new(e.outputs[0], o.inputs[0])
    return m


def region(ids, margin=.24):
    """what of the picture the things and their shadows take (the camera set already): x0, y0, x1, y1, 0..1 from below"""
    from bpy_extras.object_utils import world_to_camera_view
    sc, q = bpy.context.scene, []
    for i in ids:
        for o in bpy.data.collections[i].objects:
            v = world(o)
            for x in (0, 1):
                for y in (0, 1):
                    for z in (0, 1):
                        c = world_to_camera_view(sc, sc.camera, Vector([(v.min(0) - margin, v.max(0) + margin)[t][k] for k, t in enumerate((x, y, z))]))
                        q.append((c.x, c.y))
    q = np.array(q)
    return [float(x) for x in (*np.clip(q.min(0), 0, 1), *np.clip(q.max(0), 0, 1))]


def passes(tag, dirs, ks=(None, *range(8)), ids=None, up=2, samples=64):
    """For every frame of walk.py and every thing, at `up` times the site's size: the robot in it, what is painted of it a
    neutral grey (<id>/<frame>.png) and black (<frame>.k.png); its own share of every pixel with the robot as a mask, its
    depth in the colour (<frame>.z.png; one with glass in it: that share apart too, .m.png). to_site.py makes the layers."""
    sc = bpy.context.scene
    ids = ids or [t['id'] for t in things()]
    out = os.path.join(ROOT, 'renders', tag)
    bounces, deep = sc.cycles.max_bounces, depth_stuff()
    lay = bpy.context.view_layer
    for i in ids:
        stuff_ = [m for o in bpy.data.collections[i].objects for m in o.data.materials]
        glass, strip = any(m.name.startswith('Glass') for m in stuff_), bool(bpy.data.collections[i]['second']) or any(m.get('light') == 2 for m in stuff_)
        kept = os.path.join(out, i, 'box.json')
        os.makedirs(os.path.dirname(kept), exist_ok=True)
        B = json.load(open(kept)) if os.path.exists(kept) else {}
        show([i])
        for d in dirs:
            az, el = look(d)
            for k in ks:
                pose(k, way(d) if isinstance(k, int) else (0., 0.))
                f = f"{d}_{'stand' if k is None else k}"
                a = dict(az=az, el=el, box=((0, 0, 1.1), BOX[1] / PXH, BOX[0] * up, BOX[1] * up))
                aim(**a)
                lay.update()      # (else the camera is still where the last picture was taken from)
                B[f] = b = region([i])
                r = sc.render
                r.use_border, r.use_crop_to_border = True, False
                r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = b
                p = lambda e: os.path.join(out, i, f + e + '.png')
                paint(NEUTRAL)
                shoot(p(''), samples, **a)
                paint(0.)
                shoot(p('.k'), samples, **a)
                if strip:
                    paint(0., NEUTRAL)
                    shoot(p('.g'), samples, **a)
                paint(NEUTRAL)
                hold(True)
                sc.cycles.use_denoising, sc.cycles.max_bounces = False, 0
                if glass:
                    shoot(p('.m'), 24, **a)
                lay.material_override = deep
                sc.view_settings.view_transform = 'Raw'
                shoot(p('.z'), 16, **a)
                sc.view_settings.view_transform = 'Standard'
                lay.material_override = None
                sc.cycles.use_denoising, sc.cycles.max_bounces = True, bounces
                hold(False)
                r.use_border = False
        old = json.load(open(kept)) if os.path.exists(kept) else {}
        json.dump({**old, **B}, open(kept, 'w'))
        print('done', i, dirs, ks, flush=True)
    show([])
    pose(None)


def direct(tag, sets, frames_, up=2, samples=64):
    """whole renders to compare the site's layers with: sets: {name: {id: (r, g, b)}}, frames_: 'front_stand', ..."""
    for name, what in sets.items():
        was = {}
        for i, c in what.items():
            was.update(own(i, c[:3], c[3:] or 0.))
        show(list(what))
        for f in frames_:
            d, k = f.rsplit('_', 1)
            k = None if k == 'stand' else int(k) if k.isdigit() else k
            az, el = look(d)
            pose(k, way(d) if isinstance(k, int) else (0., 0.))
            shoot(os.path.join(ROOT, 'renders', tag, name, f + '.png'), samples, az=az, el=el, box=((0, 0, 1.1), BOX[1] / PXH, BOX[0] * up, BOX[1] * up))
        for n, m in was.items():
            bpy.data.objects[n].data.materials[0] = m
    show([])
    pose(None)


def peeks(dirs=None, ks=(None, *range(8))):
    """How many pixels (at the site's size) of what a thing should cover are seen through it: the white of the body and the
    upper arms under the tuxedo, the ears under the headphones"""
    sc = bpy.context.scene
    def flat(n, c):
        m = bpy.data.materials.get(n) or bpy.data.materials.new(n)
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        e, o = nt.nodes.new('ShaderNodeEmission'), nt.nodes.new('ShaderNodeOutputMaterial')
        e.inputs[0].default_value = c
        nt.links.new(e.outputs[0], o.inputs[0])
        return m
    red, blk = flat('_red', (1, 0, 0, 1)), flat('_black', (0, 0, 0, 1))
    under = {'tuxedo': ('Torso', 'UpperArm.L', 'UpperArm.R'), 'headphones': ('Ears',)}
    kept = {o: [s.material for s in o.material_slots] for o in bpy.data.objects if o.type == 'MESH'}
    bad, p = [], os.path.join(ROOT, 'renders', 'wear', '_peek.png')
    sc.cycles.use_denoising = False
    try:
        for i, U in under.items():
            show([i])
            for o, ms in kept.items():
                for s, m in zip(o.material_slots, ms):
                    s.material = red if o.name in U and m.name.startswith('White') else blk
            for d in dirs or WAYS:
                for k in ks:
                    pose(k, way(d) if isinstance(k, int) else (0., 0.))
                    az, el = look(d)
                    shoot(p, 8, az=az, el=el, box=((0, 0, 1.1), BOX[1] / PXH, *BOX))
                    im = bpy.data.images.load(p)
                    x = np.array(im.pixels[:]).reshape(-1, 4)
                    bpy.data.images.remove(im)
                    n = float(x[x[:, 0] > .04, 0].sum())
                    if n > .2:
                        bad.append((i, d, k, round(n, 1), *[int(v) for v in np.divmod(int(x[:, 0].argmax()), BOX[0])]))
    finally:
        for o, ms in kept.items():
            for s, m in zip(o.material_slots, ms):
                s.material = m
        sc.cycles.use_denoising = True
        os.path.exists(p) and os.remove(p)
        show([])
        pose(None)
    return bad


def touches():
    """Over the walk: parts of the things and of the robot which must not cut into each other, and do"""
    from mathutils.bvhtree import BVHTree
    O = bpy.data.objects
    P_ = [('Forearm.' + s, 'tuxedo ' + n) for s in 'LR' for n in ('Jacket', 'Pants', 'Lapels', 'Pockets')] + [('Antenna', 'headphones Band'), ('AntennaBall', 'headphones Band'), ('Head', 'tuxedo Collar'), ('Head', 'tuxedo Lapels'), ('Head', 'tuxedo Bow'), ('Head', 'headphones Band'), ('Visor', 'headphones Cushion')] + [('Head', 'tuxedo Sleeve.' + s) for s in 'LR'] + [('headphones Cushion', 'tuxedo Sleeve.' + s) for s in 'LR'] + [('headphones Cup', 'tuxedo Sleeve.' + s) for s in 'LR']
    F = {n: [tuple(q.vertices) for q in O[n].data.polygons] for n in {x for q in P_ for x in q}}
    bad = {}
    for k in (None, *range(8)):
        pose(k)
        T_ = {n: BVHTree.FromPolygons(world(O[n]).tolist(), f) for n, f in F.items()}
        for a, b in P_:
            if n := len(T_[a].overlap(T_[b])):
                bad.setdefault(f'{a} x {b}', {})[k] = n
    pose(None)
    return bad
