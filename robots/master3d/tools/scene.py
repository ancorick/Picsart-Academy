"""Builds the robot in the open Blender from data/parts_*.npz, and renders it through the cameras of 1_master.
In Blender: exec(compile(open(path).read(), path, "exec"), ns); ns["build"](); ns["render"]("name", ["front", ...])"""
import bpy, json, math, os, numpy as np
from mathutils import Vector, Matrix

TOOLS = os.path.dirname(os.path.abspath((lambda: 0).__code__.co_filename))  # (where this file is, run by exec too)
ROOT = os.path.dirname(TOOLS)
PAD = 8  # room round the original's edges, in its pixels
SIZE = {'front': (297, 465), 'front-left': (292, 469), 'left': (243, 468), 'right': (250, 468), 'back': (279, 466), 'back-right': (273, 469)}


def lin(r, g, b):
    return tuple((c / 255 / 12.92) if c / 255 <= .04045 else ((c / 255 + .055) / 1.055) ** 2.4 for c in (r, g, b)) + (1.,)


def principled(name, col, rough, coat=0., spec=.5):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = col
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .12
    b.inputs['Specular IOR Level'].default_value = spec
    m.diffuse_color = col
    return m, b


GLOW_BOX = (-.56, .56, 1.24, 1.80)  # x0, x1, z0, z1 of the visor's picture


def glow_image(eye):
    w, h = 1024, 512
    x = np.linspace(GLOW_BOX[0], GLOW_BOX[1], w)[None]
    z = np.linspace(GLOW_BOX[2], GLOW_BOX[3], h)[:, None]
    # the halo follows the eye's own outline as seen from the front (a disc turned with the visor)
    d = np.min([np.hypot((x - s * eye['x']) / .93, z - eye['z']) for s in (1, -1)], 0) - eye['r']
    d = np.maximum(d, 0)
    a, b = np.exp(-(d / .011) ** 1.5)[..., None], np.exp(-(d / .032) ** 1.4)[..., None]
    c = np.clip(a * np.array([20, 105, 110]) + b * np.array([0, 42, 74]), 0, 255) / 255
    px = np.ones((h, w, 4), np.float32)
    px[..., :3] = c
    im = bpy.data.images.get('visor_glow') or bpy.data.images.new('visor_glow', w, h)
    im.colorspace_settings.name = 'sRGB'
    im.pixels.foreach_set(px.ravel())
    im.update()
    im.pack()
    return im


def materials(P):
    M = {}
    M['white'], _ = principled('White plastic', lin(243, 241, 240), .30, 0.)
    M['lined'], b = principled('White plastic, lined', lin(243, 241, 240), .30, 0.)
    nt = M['lined'].node_tree
    if not any(n.type == 'VERTEX_COLOR' for n in nt.nodes):
        a, m = nt.nodes.new('ShaderNodeVertexColor'), nt.nodes.new('ShaderNodeMix')
        a.layer_name = 'Line'
        m.data_type, m.blend_type = 'RGBA', 'MULTIPLY'
        i = [q for q in m.inputs if q.type == 'RGBA']
        m.inputs[0].default_value = 1
        i[1].default_value = lin(243, 241, 240)
        nt.links.new(a.outputs['Color'], i[0])
        nt.links.new(next(q for q in m.outputs if q.type == 'RGBA'), b.inputs['Base Color'])
    M['joint'], _ = principled('Black joint', lin(27, 26, 26), .38, 0., .30)
    M['line'], _ = principled('Black gap', lin(14, 13, 13), .6, 0., .2)
    M['visor'], b = principled('Visor', lin(3, 3, 4), .13, 0., .06)
    nt = M['visor'].node_tree
    t = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None) or nt.nodes.new('ShaderNodeTexImage')
    t.image = glow_image(P['eye'])
    t.extension = 'EXTEND'
    nt.links.new(t.outputs['Color'], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 1.
    M['eye'], b = principled('Eye light', (0, 0, 0, 1), 1., 0., 0.)
    b.inputs['Emission Color'].default_value = lin(151, 254, 247)
    b.inputs['Emission Strength'].default_value = 1.
    return M


# object: (parent, joint, [(part, material)])
def plan(P):
    sh, el, hip = Vector(P['shoulder']['c']), Vector(P['arm']['elb']), Vector(P['hip']['c'])
    o = {'Torso': (None, (0, P['torso_y'], .47), [('Torso', 'lined'), ('Neck', 'joint')], 0),
         'Head': ('Torso', (0, 0, 1.12), [('Helmet', 'white')], 0),
         'Visor': ('Head', (0, 0, 1.55), [('Visor', 'visor')], 0),
         'Eyes': ('Visor', (0, -.55, P['eye']['z']), [('Eye', 'eye')], 2),
         'Ears': ('Head', (0, P['ear']['c'][1], P['ear']['c'][2]), [('Ear', 'white'), ('EarBase', 'white'), ('EarGap', 'line')], 2),
         'Antenna': ('Head', P['ant']['base'], [('AntennaBase', 'joint'), ('AntennaStalk', 'joint'), ('AntennaCup', 'joint')], 0),
         'AntennaBall': ('Antenna', P['ant']['ball'], [('AntennaBall', 'white')], 0)}
    for s, n in ((1, 'L'), (-1, 'R')):  # the robot's own left is +X
        f = lambda v: (v[0] * s, v[1], v[2])
        o['UpperArm.' + n] = ('Torso', f(sh), [('UpperArm', 'white'), ('ShoulderJoint', 'joint')], s)
        o['Forearm.' + n] = ('UpperArm.' + n, f(el), [('Hand', 'white'), ('ElbowRing', 'joint'), ('Fingers', 'joint'), ('ThumbTip', 'joint'), ('Palm', 'joint')], s)
        o['Leg.' + n] = ('Torso', f(hip), [('Leg', 'lined'), ('HipRing', 'joint'), ('Sole', 'line')], s)
    return o


def geo_params():
    ns = {'__file__': os.path.join(TOOLS, 'geo.py'), '__name__': 'geo'}
    exec(compile(open(ns['__file__'], encoding='utf8').read(), 'geo.py', 'exec'), ns)
    return ns['P']


def build(res='hi', col='Robot', clear=True):
    P = geo_params()
    D = np.load(os.path.join(ROOT, 'data', f'parts_{res}.npz'))
    C = bpy.data.collections.get(col) or bpy.data.collections.new(col)
    if C.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(C)
    for o in list(C.objects):
        me = o.data
        bpy.data.objects.remove(o)
        if me and me.users == 0:
            bpy.data.meshes.remove(me)
    M = materials(P)
    made = {}
    for name, (par, org, parts, side) in plan(P).items():
        V, N, F, I, L, slots = [], [], [], [], [], []
        k = 0
        for part, mat in parts:
            for s in ((1, -1) if side == 2 else (side or 1,)):
                v, n, f = (D[f'{part}.{q}'].copy() for q in 'vnf')
                if s < 0:
                    v[:, 0] *= -1
                    n[:, 0] *= -1
                    f = f[:, ::-1]
                if mat not in slots:
                    slots.append(mat)
                L.append(D[part + '.c'] if part + '.c' in D.files else np.zeros(len(v)))
                V.append(v), N.append(n), F.append(f + k), I.append(np.full(len(f), slots.index(mat)))
                k += len(v)
        v, n, f, mi = map(np.concatenate, (V, N, F, I))
        polys = [tuple(dict.fromkeys(q)) for q in f.tolist()]  # caps: triangles
        me = bpy.data.meshes.new(name)
        me.from_pydata((v - np.array(org)).tolist(), [], polys)
        for s in slots:
            me.materials.append(M[s])
        me.polygons.foreach_set('material_index', mi.astype(np.int32))
        me.polygons.foreach_set('use_smooth', np.ones(len(polys), bool))
        me.update()
        me.normals_split_custom_set_from_vertices(n.tolist())
        l = np.concatenate(L)
        if l.max() > 0:  # the thin lines of the torso and the toes: the plastic is darker in them
            c = np.ones((len(v), 4), np.float32)
            c[:, :3] = (1 - .80 * np.clip(l * 1.15, 0, 1))[:, None]
            me.color_attributes.new('Line', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', c.ravel())
            me.color_attributes.active_color = me.color_attributes['Line']
        if name == 'Visor':
            uv = me.uv_layers.new(name='UVMap')
            li = np.empty(len(me.loops), np.int32)
            me.loops.foreach_get('vertex_index', li)
            q = v[li][:, [0, 2]]
            q = (q - np.array([GLOW_BOX[0], GLOW_BOX[2]])) / np.array([GLOW_BOX[1] - GLOW_BOX[0], GLOW_BOX[3] - GLOW_BOX[2]])
            uv.data.foreach_set('uv', q.astype(np.float32).ravel())
        ob = bpy.data.objects.new(name if col == 'Robot' else f'{col} {name}', me)
        C.objects.link(ob)
        ob.location = org
        made[name] = (ob, par, Vector(org))
    for name, (ob, par, org) in made.items():
        if par:
            ob.parent = made[par][0]
            ob.location = org - made[par][2]
    return made


def studio():
    sc = bpy.context.scene
    C = bpy.data.collections.get('Studio') or bpy.data.collections.new('Studio')
    if C.name not in sc.collection.children:
        sc.collection.children.link(C)
    rig = bpy.data.objects.get('Light rig')
    if not rig:
        rig = bpy.data.objects.new('Light rig', None)
        C.objects.link(rig)
    for n, loc, size, power in (('Key', (-2.6, -3.6, 4.6), 2.0, 92.), ('Fill', (3.6, -3.2, 2.2), 3., 26.), ('Top', (0, .6, 5.2), 3., 12.)):
        o = bpy.data.objects.get(n + ' light')
        if not o:
            o = bpy.data.objects.new(n + ' light', bpy.data.lights.new(n + ' light', 'AREA'))
            C.objects.link(o)
            o.parent = rig
        o.data.shape = 'DISK'
        o.data.size, o.data.energy = size, power
        o.location = loc
        o.rotation_euler = (Vector((0, 0, 1.2)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    w = sc.world or bpy.data.worlds.new('World')
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out, bg, ramp, sep, tc = (nt.nodes.new(t) for t in ('ShaderNodeOutputWorld', 'ShaderNodeBackground', 'ShaderNodeValToRGB', 'ShaderNodeSeparateXYZ', 'ShaderNodeTexCoord'))
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = -1
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs['Z'], mr.inputs['Value'])
    nt.links.new(mr.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    nt.links.new(bg.outputs[0], out.inputs[0])
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = .25, (.46, .42, .405, 1)
    e[1].position, e[1].color = .8, (.72, .73, .75, 1)
    bg.inputs[1].default_value = 1.16
    cam = bpy.data.objects.get('Master camera')
    if not cam:
        cam = bpy.data.objects.new('Master camera', bpy.data.cameras.new('Master camera'))
        C.objects.link(cam)
    sc.camera = cam
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'GPU'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'OPTIX'
    p.get_devices()
    for d in p.devices:
        d.use = d.type == 'OPTIX'
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.cycles.denoising_use_gpu = True      # (the same picture, four times sooner)
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0
    sc.view_settings.gamma = 1
    sc.render.use_persistent_data = True


def aim(view=None, az=None, el=None, box=None, scale=4, crop=None):
    """view: a camera of 1_master, scale pixels per pixel of the original; or a free look: az, el, box = (centre, height in h, w px, h px)"""
    sc = bpy.context.scene
    cam = sc.camera
    if view:
        c = json.load(open(os.path.join(TOOLS, 'cameras.json')))[view]
        az, el, D, f = c['az'], c['el'], c['D'], c['f']
        W, H = SIZE[view]
        cx, cy, T = c['cx'], c['cy'], Vector((0, 0, 1.1))
        crop = crop or (-PAD, -PAD, W + PAD, H + PAD)
        if crop:  # x0, y0, x1, y1 in the original's pixels
            cx, cy, W, H = cx - crop[0], cy - crop[1], crop[2] - crop[0], crop[3] - crop[1]
    else:
        T, hh, W, H = Vector(box[0]), box[1], box[2], box[3]
        D, scale = 9., 1
        f, cx, cy = H / hh * D, W / 2, H / 2
    a, e = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    cam.location = T + d * D
    r = Vector((math.cos(a), math.sin(a), 0))
    cam.rotation_euler = Matrix((r, d.cross(r), d)).transposed().to_euler()
    L = max(W, H)
    cam.data.sensor_fit = 'AUTO'
    cam.data.sensor_width = 36
    cam.data.lens = f / L * 36
    cam.data.shift_x, cam.data.shift_y = -(cx - W / 2) / L, (cy - H / 2) / L
    sc.render.resolution_x, sc.render.resolution_y = round(W * scale), round(H * scale)
    sc.render.resolution_percentage = 100
    bpy.data.objects['Light rig'].rotation_euler = (0, 0, a)


def shoot(path, samples=48, **k):
    sc = bpy.context.scene
    aim(**k)
    sc.cycles.samples = samples
    os.makedirs(os.path.dirname(path), exist_ok=True)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def render(tag, views=tuple(SIZE), scale=4, samples=48):
    for v in views:
        shoot(os.path.join(ROOT, 'renders', tag, v + '.png'), samples, view=v, scale=scale)


# ---------- the light file for the site ----------
WEB = {'Torso': 7000, 'Head': 6500, 'Visor': 3000, 'Eyes': 400, 'Ears': 4000, 'Antenna': 2200, 'AntennaBall': 800, 'UpperArm': 2200, 'Forearm': 7000, 'Leg': 7200}


def tris(me):
    return sum(len(p.vertices) - 2 for p in me.polygons)


def mirrored(src):
    """The mirror copy of a mesh with its normals"""
    import bmesh
    me = src.copy()
    old = {tuple(sorted(p.vertices)): {me.loops[i].vertex_index: tuple(me.corner_normals[i].vector) for i in p.loop_indices} for p in me.polygons}
    bm = bmesh.new()
    bm.from_mesh(me)
    for v in bm.verts:
        v.co.x *= -1
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    out = [(0, 0, 0)] * len(me.loops)
    for p in me.polygons:
        m = old[tuple(sorted(p.vertices))]
        for i in p.loop_indices:
            x = m[me.loops[i].vertex_index]
            out[i] = (-x[0], x[1], x[2])
    me.normals_split_custom_set(out)
    return me


def web(path):
    src = bpy.data.collections['Robot']
    W = bpy.data.collections.new('Web')
    bpy.context.scene.collection.children.link(W)
    vl, new = bpy.context.view_layer, {}
    for o in src.objects:
        if o.name.endswith('.R'):
            continue
        q = o.copy()
        q.data = o.data.copy()
        q.parent = None
        q.matrix_world = o.matrix_world
        W.objects.link(q)
        d = q.modifiers.new('d', 'DECIMATE')
        d.ratio = WEB[o.name.split('.')[0]] / tris(o.data)
        if '.' not in o.name:
            d.use_symmetry, d.symmetry_axis = True, 'X'
        t = q.modifiers.new('n', 'DATA_TRANSFER')
        t.object, t.use_loop_data, t.data_types_loops, t.loop_mapping = o, True, {'CUSTOM_NORMAL'}, 'POLYINTERP_NEAREST'
        vl.update()
        me = bpy.data.meshes.new_from_object(q.evaluated_get(vl.depsgraph))
        q.modifiers.clear()
        q.data = me
        new[o.name] = q
    for n in [k for k in new if k.endswith('.L')]:
        r = n[:-1] + 'R'
        new[r] = bpy.data.objects.new(r, mirrored(new[n].data))
        W.objects.link(new[r])
    for n, q in new.items():
        p = src.objects[n].parent
        if p:
            q.parent = new[p.name]
            q.matrix_local = src.objects[n].matrix_local.copy()
    keep = list(src.objects)
    for o in keep:
        o.name += '~hi'
    for n, q in new.items():
        q.name = n
    try:
        bpy.ops.object.select_all(action='DESELECT')
        for q in new.values():
            q.select_set(True)
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_normals=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE')
        n = sum(tris(q.data) for q in new.values())
    finally:
        for q in new.values():
            bpy.data.objects.remove(q)
        bpy.data.collections.remove(W)
        for o in keep:
            o.name = o.name.replace('~hi', '')
    return n


def heads():
    """Head A (master) and head B (the liked one, from robot_analyst.blend, only read) on the same body, in white"""
    with bpy.data.libraries.load(os.path.join(os.path.dirname(ROOT), 'robot_analyst.blend')) as (_, b):
        b.objects = ['Robot', 'Head', 'Helmet', 'Visor', 'Eye.L', 'Eye.R', 'Ear.L', 'Ear.R', 'Antenna', 'Antenna.Ball']
    B = list(b.objects)
    C = bpy.data.collections.new('Head B')
    bpy.context.scene.collection.children.link(C)
    for o in B:
        C.objects.link(o)
        for i, m in enumerate(o.data.materials if o.type == 'MESH' else ()):
            if m.name.startswith(('Helmet_Colours', 'Ear_', 'Antenna_Ball')):
                o.data.materials[i] = bpy.data.materials['White plastic']
            elif m.name.startswith('Joint'):
                o.data.materials[i] = bpy.data.materials['Black joint']
    bpy.context.view_layer.update()
    ext = lambda o: [(o.matrix_world @ Vector(c)).z for c in o.bound_box]
    A = [bpy.data.objects[n] for n in ('Head', 'Visor', 'Eyes', 'Ears', 'Antenna', 'AntennaBall')]
    a, h = ext(A[0]), ext(B[2])
    k = (max(a) - min(a)) / (max(h) - min(h))
    B[0].scale = (k,) * 3
    bpy.context.view_layer.update()
    B[0].location.z += min(a) - min(ext(B[2]))
    for tag in 'AB':
        for o in A:
            o.hide_render = tag == 'B'
        for o in B:
            o.hide_render = tag == 'A'
        for n, (az, el) in {'front': (0, 3), '34': (35, 6), 'side': (80, 3)}.items():
            shoot(os.path.join(ROOT, 'renders', 'heads', f'{tag}_{n}.png'), 32, az=az, el=el, box=((0, 0, 1.24), 2.72, 620, 960))
    for o in A:
        o.hide_render = False
    extra = [o for o in bpy.data.objects if not o.users_collection] + B
    for o in set(extra):
        bpy.data.objects.remove(o)
    bpy.data.collections.remove(C)
