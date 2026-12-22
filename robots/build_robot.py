"""Idea 30, step 1: the trial robot (the analyst, idle), built as a real model.

Rebuilds the whole scene from scratch, from robot_params.json alone. Inside Blender:

    ns = {}
    p = r"...\\robots\\build_robot.py"
    exec(compile(open(p, encoding="utf-8").read(), p, "exec"), ns)
    ns["build"]()
    ns["render"](r"...\\out.png")

The robot faces -Y, its left is +X, it stands on z = 0. Every part is an object of its own, parented by
joints (Torso > Head > Helmet ...; Arm > Hand; Leg), every colour a material of its own. Every part has
rotation 0 and scale 1 (its turn is put into its mesh): the 3/4 look is the camera's alone. The parts on the
middle line are their +X half and a Mirror modifier; the paired parts are built on the left (+X) and the right
ones are their mirror images, point for point.
"""
import bpy
import bmesh
from math import sin, cos, tan, pi, radians, atan2, hypot, sqrt, copysign, log, exp
from mathutils import Vector, Matrix

# ---------------------------------------------------------------- what the robot is made to
# Every size is in robot_params.json beside this file (lengths in shares of h, the helmet's height without the
# antenna); here they are read and turned into metres. Nothing of the robot's form is written in this file.
import json
import os
import sys

PARAMS_PATH = os.path.join(os.path.dirname(os.path.abspath(sys._getframe().f_code.co_filename)), "robot_params.json")
PARAMS = {}
H = 1.0  # metres in one h


def _metres(v):
    if isinstance(v, (list, tuple)):
        return [_metres(x) for x in v]
    return v * H if isinstance(v, (int, float)) and not isinstance(v, bool) else v


def _group(name):
    return {k: (_metres(p["v"]) if p["unit"] == "h" else p["v"]) for k, p in PARAMS[name].items()}


def load_params(path=None, overrides=None):
    """Reads the file of sizes. overrides: {"group.key": value} in the file's units, for a variant to be shown
    (the file itself is not changed)."""
    global PARAMS, H, PAL, HEAD, VIS, EAR, EYES, POLE, WHEEL, BLEND, ANT, NECK, TORSO, LEG, ARM, HANDP, MATS, LIGHTS, CAMS
    global EAR_PROFILE, ANTENNA_PROFILE, HELMET_GLOSS
    with open(path or PARAMS_PATH, encoding="utf-8") as f:
        PARAMS = json.load(f)
    for key, v in (overrides or {}).items():
        g, k = key.split(".")
        PARAMS[g][k]["v"] = v
    H = PARAMS["meta"]["h_m"]
    PAL = PARAMS["palette"]["v"]
    HEAD, VIS, EAR, EYES, ANT, NECK = (_group(n) for n in ("head", "visor", "ear", "eyes", "antenna", "neck"))
    VIS["A"] = radians(VIS["A"])
    hc = _group("helmet_colours")
    POLE, WHEEL, BLEND = dict(az=hc["pole"][0], el=hc["pole"][1]), [tuple(w) for w in hc["wheel"]], hc["blend"]
    EAR_PROFILE, ANTENNA_PROFILE = EAR["profile"], ANT["profile"]
    TORSO, LEG, ARM, HANDP = (_group(n) for n in ("torso", "leg", "arm", "hand"))
    LEG["round"] = dict(z=LEG["round_z"], w=LEG["round_w"], d=LEG["round_d"], out=LEG["round_out"])
    MATS, LIGHTS, CAMS = PARAMS["materials"], PARAMS["lights"]["v"], PARAMS["camera"]
    g = MATS["Helmet"]
    HELMET_GLOSS = {"Roughness": g["roughness"], "Coat Weight": g["coat"], "Coat Roughness": g["coat_roughness"],
                    "Specular IOR Level": g["specular"]}
    return PARAMS


ROBOT = STAGE = None
WM = {}  # an object's name -> its world matrix, as it was built


# ---------------------------------------------------------------- small things
def lin(hexs):
    h = hexs.lstrip("#")

    def f(c):
        c = int(c, 16) / 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (f(h[0:2]), f(h[2:4]), f(h[4:6]))


def smooth(a, b, x):
    t = min(max((x - a) / (b - a), 0.0), 1.0)
    return t * t * (3 - 2 * t)


def TR(pos, quat=None):
    m = Matrix.Translation(Vector(pos))
    return m @ quat.to_matrix().to_4x4() if quat is not None else m


def aim(down, fwd=(0, -1, 0)):
    """The turn that takes a part's -Z to `down` and its -Y towards `fwd`."""
    z = -Vector(down).normalized()
    f = Vector(fwd)
    y = -(f - z * f.dot(z))
    if y.length < 1e-6:
        y = Vector((1, 0, 0)).cross(z)
    y.normalize()
    x = y.cross(z).normalized()
    return Matrix((x, y, z)).transposed().to_quaternion()


def ik2(S, W, L1, L2, pole):
    """Shoulder, wrist wanted, the two lengths, where the elbow leans: the elbow and the wrist reached."""
    S, W = Vector(S), Vector(W)
    d = W - S
    dist = min(d.length, (L1 + L2) * 0.999)
    dn = d.normalized()
    a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist)
    h = sqrt(max(L1 * L1 - a * a, 0.0))
    pp = Vector(pole) - dn * Vector(pole).dot(dn)
    pp.normalize()
    return S + dn * a + pp * h, S + dn * dist


# ---------------------------------------------------------------- shapes (lists of points and faces)
def sq2(d, ax, ay, az, p=2.0, q=None):
    """A direction put on a superellipsoid: p rounds the outline seen from above, q the one seen from the side."""
    q = q or p
    h = (abs(d.x / ax) ** p + abs(d.y / ay) ** p) ** (q / p)
    return d * ((h + abs(d.z / az) ** q) ** (-1.0 / q))


def quadsphere(n=8):
    """A sphere of quads only (a cube blown up): no poles to pinch a glossy surface."""
    verts, idx, faces = [], {}, []

    def vid(p):
        p = p.normalized()
        k = (round(p.x, 6), round(p.y, 6), round(p.z, 6))
        i = idx.get(k)
        if i is None:
            i = idx[k] = len(verts)
            verts.append(p)
        return i

    ax = [Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))]
    for a in range(3):
        for sgn in (1, -1):
            N, U, V = ax[a] * sgn, ax[(a + 1) % 3], ax[(a + 2) % 3]
            g = [[vid(N + U * tan(pi / 4 * (2 * i / n - 1)) + V * tan(pi / 4 * (2 * j / n - 1)))
                  for j in range(n + 1)] for i in range(n + 1)]
            for i in range(n):
                for j in range(n):
                    faces.append((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    return verts, faces


def blob(n, fn):
    vs, fs = quadsphere(n)
    return [fn(v) for v in vs], fs


def stitch(rings, segs):
    faces = []
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 and len(b) == 1:
            continue
        for k in range(segs):
            k2 = (k + 1) % segs
            if len(a) == 1:
                faces.append((a[0], b[k], b[k2]))
            elif len(b) == 1:
                faces.append((a[k], a[k2], b[0]))
            else:
                faces.append((a[k], a[k2], b[k2], b[k]))
    return faces


def lathe(profile, segs=32):
    """A profile [(r, z)] turned round +Z; r = 0 at an end closes it."""
    verts, rings = [], []
    for r, z in profile:
        if r <= 1e-7:
            rings.append([len(verts)])
            verts.append(Vector((0, 0, z)))
        else:
            rings.append(list(range(len(verts), len(verts) + segs)))
            verts += [Vector((r * cos(2 * pi * k / segs), r * sin(2 * pi * k / segs), z)) for k in range(segs)]
    return verts, stitch(rings, segs)


def tube(path, radii, segs=12, ref=(0, 0, 1), n=2.0, section=None):
    """A rounded-off tube along a path; radii [(a, b)]: a across (T x ref), b the other way."""
    path = [Vector(p) for p in path]
    ref = Vector(ref)
    m = len(path)
    frames = []
    for i in range(m):
        T = (path[min(i + 1, m - 1)] - path[max(i - 1, 0)]).normalized()
        S = T.cross(ref)
        if S.length < 1e-6:
            S = T.cross(Vector((1, 0, 0)))
        S.normalize()
        frames.append((T, S, S.cross(T).normalized()))

    def ring(c, S, N, a, b):
        pts = []
        for k in range(segs):
            t = 2 * pi * k / segs
            x = copysign(abs(cos(t)) ** (2 / n), cos(t))
            y = copysign(abs(sin(t)) ** (2 / n), sin(t))
            if section:
                x, y = section(x, y)
            pts.append(c + S * (a * x) + N * (b * y))
        return pts

    verts, rings = [], []

    def add(pts):
        rings.append(list(range(len(verts), len(verts) + len(pts))))
        verts.extend(pts)

    def cap(i, sign, order):
        T, S, N = frames[i]
        a, b = radii[i]
        d = min(a, b)
        steps = [("pole", 90), ("ring", 60), ("ring", 30)]
        for kind, al in (steps if order > 0 else steps[::-1]):
            c = path[i] + T * (sign * d * sin(radians(al)))
            if kind == "pole":
                add([c])
            else:
                add(ring(c, S, N, a * cos(radians(al)), b * cos(radians(al))))

    cap(0, -1, 1)
    for i in range(m):
        T, S, N = frames[i]
        add(ring(path[i], S, N, *radii[i]))
    cap(m - 1, 1, -1)
    return verts, stitch(rings, segs)


def puck(rx, ry, p, profile, segs=48):
    """A flat round piece: a rounded outline (rx, ry) taken at each height as large as s says [(s, z)];
    s = 0 at an end closes it."""
    verts, rings = [], []
    for sc, z in profile:
        if sc <= 1e-7:
            rings.append([len(verts)])
            verts.append(Vector((0, 0, z)))
            continue
        rings.append(list(range(len(verts), len(verts) + segs)))
        for k in range(segs):
            c, sn = cos(2 * pi * k / segs), sin(2 * pi * k / segs)
            r = sc * (abs(c / rx) ** p + abs(sn / ry) ** p) ** (-1.0 / p)
            verts.append(Vector((r * c, r * sn, z)))
    return verts, stitch(rings, segs)


def mirror_x(v):
    return Vector((-v.x, v.y, v.z))


def mirrored(geo):
    """The same shape seen in a mirror (x to -x)."""
    return [mirror_x(Vector(v)) for v in geo[0]], geo[1]


def merge(*parts):
    verts, faces = [], []
    for vs, fs in parts:
        o = len(verts)
        verts += list(vs)
        faces += [tuple(i + o for i in f) for f in fs]
    return verts, faces


def moved(geo, m):
    return [m @ Vector(v) for v in geo[0]], geo[1]


def rounded_plate(w, h, t, r, cs=8):
    """A plate facing -Y (its width along X, its height along Z), corners rounded."""
    pts = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-(w / 2 - r), h / 2 - r, 90),
                       (-(w / 2 - r), -(h / 2 - r), 180), (w / 2 - r, -(h / 2 - r), 270)):
        for k in range(cs + 1):
            a = radians(a0 + 90 * k / cs)
            pts.append((cx + r * cos(a), cz + r * sin(a)))
    n = len(pts)
    verts = [Vector((x, -t / 2, z)) for x, z in pts] + [Vector((x, t / 2, z)) for x, z in pts]
    faces = [tuple(range(n)), tuple(range(n, 2 * n))]
    faces += [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]
    return verts, faces


def thick_line(pts, w):
    """The outline of a line of a width, its corners mitred (2D)."""
    n = len(pts)
    P = [Vector(p) for p in pts]
    left, right = [], []
    for i in range(n):
        if i in (0, n - 1):
            d = (P[1] - P[0] if i == 0 else P[i] - P[i - 1]).normalized()
            off = Vector((-d.y, d.x)) * (w / 2)
        else:
            d1, d2 = (P[i] - P[i - 1]).normalized(), (P[i + 1] - P[i]).normalized()
            n1, n2 = Vector((-d1.y, d1.x)), Vector((-d2.y, d2.x))
            mid = (n1 + n2).normalized()
            off = mid * ((w / 2) / max(mid.dot(n1), 0.4))
        left.append(P[i] + off)
        right.append(P[i] - off)
    return left + right[::-1]


# ---------------------------------------------------------------- objects
def link(ob, parent, world, coll=None):
    (coll or ROBOT).objects.link(ob)
    ob.rotation_mode = "QUATERNION"
    local = world
    if parent is not None:
        ob.parent = parent
        ob.matrix_parent_inverse = Matrix.Identity(4)
        local = WM[parent.name].inverted() @ world
    loc, rot, scl = local.decompose()
    ob.location, ob.rotation_quaternion, ob.scale = loc, rot, scl
    WM[ob.name] = world
    return ob


def empty(name, parent, world, size=0.08):
    ob = bpy.data.objects.new(name, None)
    ob.empty_display_size = size
    return link(ob, parent, world)


def mesh_obj(name, geo, mats, parent, world, in_world=False, subsurf=2, bevel=0.0, solid=0.0,
             face_mats=None, flat=False, coll=None, mirror=False, flip=False):
    """A part. Only its place is the object's: its turn is put into the mesh (rotation 0, scale 1).
    mirror: a part on the middle line: its +X half is kept and a Mirror modifier (clipping, merge) makes the
    other. flip: the shape given is a mirror image (its faces are wound the other way round)."""
    verts, faces = geo
    origin = world.to_translation()
    if not in_world:
        verts = [world @ Vector(v) for v in verts]
    verts = [Vector(v) - origin for v in verts]
    if flip:
        faces = [tuple(reversed(f)) for f in faces]
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    for m in mats if isinstance(mats, (list, tuple)) else [mats]:
        me.materials.append(m)
    if face_mats:
        me.polygons.foreach_set("material_index", face_mats)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if mirror:
        eps = 1e-6
        assert abs(origin.x) < 1e-9, name
        for f in bm.faces:
            xs = [v.co.x for v in f.verts]
            assert not (max(xs) > eps and min(xs) < -eps), name + ": a face across the middle"
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x < -eps], context="VERTS")
        for v in bm.verts:
            if abs(v.co.x) <= eps:
                v.co.x = 0.0
    bm.to_mesh(me)
    bm.free()
    me.polygons.foreach_set("use_smooth", [not flat] * len(me.polygons))
    me.update()
    ob = link(bpy.data.objects.new(name, me), parent, Matrix.Translation(origin), coll)
    if mirror:
        md = ob.modifiers.new("Mirror", "MIRROR")
        md.use_axis[0], md.use_axis[1], md.use_axis[2] = True, False, False
        md.use_clip, md.use_mirror_merge, md.merge_threshold = True, True, 1e-5
    if solid:
        md = ob.modifiers.new("Solidify", "SOLIDIFY")
        md.thickness, md.offset = solid, 0.0
    if bevel:
        md = ob.modifiers.new("Bevel", "BEVEL")
        md.width, md.segments, md.limit_method, md.angle_limit = bevel, 3, "ANGLE", radians(40)
        md = ob.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
        md.keep_sharp = True
    if subsurf:
        md = ob.modifiers.new("Subdivision", "SUBSURF")
        md.levels = md.render_levels = subsurf
    return ob


def baked(geo, world, subsurf=0, voxel=0.0, smooth=None):
    """A shape as its modifiers leave it (subdivided, made one skin, smoothed), in world coordinates: made in
    its own turned frame, as the modifiers want it, then kept as a plain mesh."""
    verts, faces = geo
    me = bpy.data.meshes.new("_tmp")
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob = bpy.data.objects.new("_tmp", me)
    ROBOT.objects.link(ob)
    ob.matrix_world = world
    if subsurf:
        md = ob.modifiers.new("Subdivision", "SUBSURF")
        md.levels = md.render_levels = subsurf
    if voxel:
        md = ob.modifiers.new("Remesh", "REMESH")
        md.mode, md.voxel_size, md.use_smooth_shade = "VOXEL", voxel, True
    if smooth:
        md = ob.modifiers.new("Smooth", "SMOOTH")
        md.factor, md.iterations = smooth[0], int(smooth[1])
    bpy.context.view_layer.update()
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    m = ev.to_mesh()
    out = ([world @ v.co for v in m.vertices], [tuple(p.vertices) for p in m.polygons])
    ev.to_mesh_clear()
    bpy.data.objects.remove(ob, do_unlink=True)
    bpy.data.meshes.remove(me)
    return out


# ---------------------------------------------------------------- materials
def new_mat(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None) or nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        nt.links.new(bsdf.outputs[0], out.inputs[0])
    return m, nt, bsdf


def sset(node, key, val):
    s = node.inputs.get(key)
    if s is not None:
        s.default_value = val


def plastic(name, hexcol, rough=0.26, coat=0.7, coat_rough=0.06):
    m, nt, b = new_mat(name)
    sset(b, "Base Color", (*lin(hexcol), 1))
    sset(b, "Roughness", rough)
    sset(b, "Coat Weight", coat)
    sset(b, "Coat Roughness", coat_rough)
    m.diffuse_color = (*lin(hexcol), 1)
    return m


def mat_from(name):
    """A plastic as the file of sizes gives it."""
    g = MATS[name]
    m = plastic(name, PAL[g["color"]], g["roughness"], g["coat"], g["coat_roughness"])
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    if "specular" in g:
        sset(b, "Specular IOR Level", g["specular"])
    for key in ("Subsurface Weight", "IOR"):
        if key in g:
            sset(b, key, g[key])
    return m


def helmet_plastic(name, hexcol):
    m = plastic(name, hexcol)
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    for key, val in HELMET_GLOSS.items():
        sset(b, key, val)
    return m


def pinwheel(name, helmet, blend=None):
    """The helmet's four colours, met at one point: the angle round that point picks the colour."""
    blend = BLEND if blend is None else blend
    m, nt, b = new_mat(name)
    N, L = nt.nodes, nt.links
    for key, val in HELMET_GLOSS.items():
        sset(b, key, val)
    tc = N.new("ShaderNodeTexCoord")
    tc.object = helmet
    div = N.new("ShaderNodeVectorMath")
    div.operation = "DIVIDE"
    div.inputs[1].default_value = (HEAD["rx"], HEAD["ry"], HEAD["zt"])
    L.new(tc.outputs["Object"], div.inputs[0])
    nrm = N.new("ShaderNodeVectorMath")
    nrm.operation = "NORMALIZE"
    L.new(div.outputs["Vector"], nrm.inputs[0])
    az, el = radians(POLE["az"]), radians(POLE["el"])
    P = Vector((sin(az) * cos(el), -cos(az) * cos(el), sin(el)))
    u = Vector((0, 0, 1)).cross(P).normalized()
    v = P.cross(u).normalized()
    dots = []
    for axis in (u, v):
        d = N.new("ShaderNodeVectorMath")
        d.operation = "DOT_PRODUCT"
        d.inputs[1].default_value = axis
        L.new(nrm.outputs["Vector"], d.inputs[0])
        dots.append(d)
    at = N.new("ShaderNodeMath")
    at.operation = "ARCTAN2"
    L.new(dots[1].outputs["Value"], at.inputs[0])
    L.new(dots[0].outputs["Value"], at.inputs[1])
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -pi
    mr.inputs["From Max"].default_value = pi
    L.new(at.outputs[0], mr.inputs["Value"])
    ramp = N.new("ShaderNodeValToRGB")
    ramp.label = "Helmet colours"
    cr = ramp.color_ramp
    cr.interpolation = "LINEAR"
    stops = [(0.0, WHEEL[-1][1])]
    prev = WHEEL[-1][1]
    for deg, col in WHEEL:
        p = (deg + 180) / 360
        stops += [(p - blend, prev), (p + blend, col)]
        prev = col
    stops.append((1.0, prev))
    cr.elements[0].position, cr.elements[0].color = stops[0][0], (*lin(PAL[stops[0][1]]), 1)
    cr.elements[1].position, cr.elements[1].color = stops[-1][0], (*lin(PAL[stops[-1][1]]), 1)
    for pos, col in stops[1:-1]:
        e = cr.elements.new(pos)
        e.color = (*lin(PAL[col]), 1)
    L.new(mr.outputs["Result"], ramp.inputs["Fac"])
    L.new(ramp.outputs["Color"], b.inputs["Base Color"])
    m.diffuse_color = (*lin(PAL["blue"]), 1)
    return m


def eye_glow(name):
    """An eye's light: full in its core, dying out round it, the glass seen through where it has died."""
    m, nt, b = new_mat(name)
    N, L = nt.nodes, nt.links
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    nt.nodes.remove(b)
    em = N.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*lin(PAL["eye"]), 1)
    em.inputs["Strength"].default_value = MATS["Eye_Glow"]["strength"]
    tr = N.new("ShaderNodeBsdfTransparent")
    at = N.new("ShaderNodeAttribute")
    at.attribute_name = "glow"
    mix = N.new("ShaderNodeMixShader")
    L.new(at.outputs["Fac"], mix.inputs[0])
    L.new(tr.outputs[0], mix.inputs[1])
    L.new(em.outputs[0], mix.inputs[2])
    L.new(mix.outputs[0], out.inputs["Surface"])
    m.diffuse_color = (*lin(PAL["eye"]), 1)
    try:
        m.surface_render_method = "BLENDED"
    except Exception:
        pass
    return m


def knit(name):
    m, nt, b = new_mat(name)
    N, L = nt.nodes, nt.links
    sset(b, "Base Color", (*lin(PAL["scarf"]), 1))
    sset(b, "Roughness", 0.92)
    sset(b, "Coat Weight", 0.0)
    tc = N.new("ShaderNodeTexCoord")
    nz = N.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 220.0
    L.new(tc.outputs["Object"], nz.inputs["Vector"])
    bp = N.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.35
    bp.inputs["Distance"].default_value = 0.004
    L.new(nz.outputs["Fac"], bp.inputs["Height"])
    L.new(bp.outputs["Normal"], b.inputs["Normal"])
    m.diffuse_color = (*lin(PAL["scarf"]), 1)
    return m


# ---------------------------------------------------------------- the head
def head_F(p):
    """Inside (< 1) or outside the helmet (from its centre)."""
    H = HEAD
    rho = (abs(p.x / H["rx"]) ** H["p"] + abs(p.y / (H["ry"] if p.y < 0 else H["ryb"])) ** H["p"]) ** (1 / H["p"])
    h = hypot(p.x, p.y)
    cf = -p.y / h if h > 1e-9 else 0.0  # 1 at the front, -1 at the back
    if p.z > H["z1"]:
        q = H["q_top"]
        a = (rho ** q + ((p.z - H["z1"]) / (H["zt"] - H["z1"])) ** q) ** (1 / q)
    else:
        t, wf = H["z1"] - p.z, smooth(*H["face"], cf)
        kf = (1 - min(t / H["zbf"], 0.999) ** H["q_bot"]) ** (1 / H["q_bot"])
        ks = (1 - min(t / H["zb"], 0.999) ** H["q_bot"]) ** (1 / H["q_bot"])
        a = rho * (wf / kf + (1 - wf) / ks)
    rf, rs, rb = H["fillet"]
    r = (rs + (rf - rs) * smooth(0, 1, cf)) if cf > 0 else (rs + (rb - rs) * smooth(0, 1, -cf))
    qa, qb = (a - 1) * 0.4 + r, -H["cut"] - H["bulge"] * max(0.0, 1 - rho * rho) - p.z + r
    return 1.0 + min(max(qa, qb), 0.0) + hypot(max(qa, 0.0), max(qb, 0.0)) - r


def head_surf(d):
    return d * ray_hit(head_F, Vector((0, 0, 0)), d, 0.75, 48)


def head_wall(az, z):
    """The wall's point at a height, az round the head from its front; and the way out of it there."""
    o, h = Vector((0, 0, z)), Vector((sin(az), -cos(az), 0))
    return o + h * ray_hit(head_F, o, h, 0.75, 48), h


def head_fns():
    V = VIS
    e0 = atan2(V["zc"], HEAD["ry"])
    F = Vector((0, -cos(e0), sin(e0)))  # where the visor's middle is, from the head's centre
    Rt = Vector((1, 0, 0))
    Up = F.cross(Rt).normalized()

    def hdir(a, e):
        rho = hypot(a, e)
        if rho < 1e-9:
            return F.copy()
        th = atan2(e, a)
        return F * cos(rho) + (Rt * cos(th) + Up * sin(th)) * sin(rho)

    def inside(P):
        return abs(atan2(P.x, -P.y) / V["A"]) ** V["n"] + abs((P.z - V["zc"]) / V["hv"]) ** V["n"] < 1.0

    def r0(phi):
        """How far from the visor's middle (an angle at the head's centre) its outline is, towards phi."""
        lo, hi = 0.0, 1.7
        for _ in range(22):
            mid = (lo + hi) / 2
            if inside(head_surf(hdir(mid * cos(phi), mid * sin(phi)))):
                lo = mid
            else:
                hi = mid
        return (lo + hi) / 2

    Ag, hg = V["A"] - V["gap"] / HEAD["ry"], V["hv"] - V["gap"]

    def glass(u, v, off=0.0):
        """A point of the visor's slab: u, v in -1..1 across and up its outline, off metres out of the wall
        (it lies on the helmet's curve)."""
        P, h = head_wall(u * Ag, V["zc"] + v * hg)
        return P + h * off

    return hdir, r0, glass, F


def helmet_geo(M=96):
    """The shell, its rings laid round the visor's opening: the opening's edge is a loop of the mesh itself."""
    hdir, r0, glass, F = head_fns()
    wall, lip = VIS["wall"], VIS["lip"]
    R0 = [r0(2 * pi * k / M) for k in range(M)]
    verts, rings = [], []

    def add(fn):
        rings.append(list(range(len(verts), len(verts) + M)))
        for k in range(M):
            phi = 2 * pi * k / M
            r, s = fn(k)
            verts.append(head_surf(hdir(r * cos(phi), r * sin(phi))) * s)

    # a flange behind the slab's edge, the opening's wall from inside out, then its rounded edge
    add(lambda k: (R0[k] - 0.07, wall))
    for s in (wall, (wall + 0.985) / 2, 0.985):
        add(lambda k, s=s: (R0[k], s))
    add(lambda k: (R0[k], 1.0))
    add(lambda k: (R0[k] + lip, 1.0))
    for t in (0.012, 0.03, 0.055, 0.09, 0.13, 0.18, 0.24, 0.31, 0.39, 0.47, 0.55, 0.63, 0.71, 0.79, 0.86, 0.92, 0.96, 0.985):
        add(lambda k, t=t: ((R0[k] + lip) * (1 - t) + pi * t, 1.0))
    rings.append([len(verts)])
    verts.append(head_surf(-F))
    return verts, stitch(rings, M)


def visor_geo(nx=16, ny=10):
    """The glass: a slab standing a little out of the face, its edge rounded, its sides going back into the
    shell (its thickness is seen from the side). The front is a grid stretched to the outline."""
    hdir, r0, glass, F = head_fns()
    n, out = VIS["n"], VIS["out"]

    def uv(i, j, s):
        u, v = 2 * i / nx - 1, 2 * j / ny - 1
        k = 1.0
        if abs(u) + abs(v) > 1e-9:
            phi = atan2(v, u)
            c, sn = abs(cos(phi)), abs(sin(phi))
            k = ((c ** n + sn ** n) ** (-1.0 / n)) * max(c, sn)
        return u * k * s, v * k * s

    verts, faces = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            verts.append(glass(*uv(i, j, VIS["front"]), out))
    w = nx + 1
    for j in range(ny):
        for i in range(nx):
            faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
    loop = [(i, 0) for i in range(nx)] + [(nx, j) for j in range(ny)] \
        + [(i, ny) for i in range(nx, 0, -1)] + [(0, j) for j in range(ny, 0, -1)]
    L = len(loop)
    prev = [j * w + i for i, j in loop]
    for s, off in [(s, out - d) for s, d in zip(VIS["edge_s"], VIS["edge_drop"])] + [(1.0, -VIS["back"])]:
        cur = list(range(len(verts), len(verts) + L))
        verts += [glass(*uv(i, j, s), off) for i, j in loop]
        faces += [(prev[k], prev[(k + 1) % L], cur[(k + 1) % L], cur[k]) for k in range(L)]
        prev = cur
    return verts, faces


def eye_geo(side, segs=40):
    """An eye on the glass: a lit core and a halo dying out into the glass round it (the "glow" of each point)."""
    hdir, r0, glass, F = head_fns()
    hg = VIS["hv"] - VIS["gap"]
    u0, v0, R = side * EYES["u"], EYES["z"] / hg, EYES["r"]
    off = VIS["out"] + EYES["off"]
    eps = 1e-3
    P0 = glass(u0, v0, off)
    ku = R / ((glass(u0 + eps, v0, off) - P0).length / eps)
    kv = R * EYES["ry_over_rx"] / ((glass(u0, v0 + eps, off) - P0).length / eps)
    steps = EYES["halo"]
    verts, rings, glow = [P0], [[0]], [1.0]
    for f, g in steps:
        rings.append(list(range(len(verts), len(verts) + segs)))
        for k in range(segs):
            t = 2 * pi * k / segs
            verts.append(glass(u0 + f * ku * cos(t), v0 + f * kv * sin(t), off))
            glow.append(g)
    return (verts, stitch(rings, segs)), glow


# ---------------------------------------------------------------- the body: every limb one flowing form
def soft_union(vals, k=5.0):
    """Two shapes run into one another with no seam (each value is under 1 inside its shape)."""
    m = min(vals)
    return m - log(sum(exp(-k * (v - m)) for v in vals)) / k


def sqf(p, c, r, pe=2.0, qt=None, qb=None):
    """Inside (< 1) or outside (> 1) a superellipsoid: centre c, radii r = (x, y, up, down)."""
    x, y, z = p.x - c[0], p.y - c[1], p.z - c[2]
    up = z >= 0
    q = (qt if up else qb) or pe
    return (abs(x / r[0]) ** pe + abs(y / r[1]) ** pe) ** (q / pe) + abs(z / (r[2] if up else r[3])) ** q


def ray_hit(F, o, d, tmax, steps=40):
    """How far from o along d the surface F = 1 is (its outermost crossing)."""
    hi = tmax
    for i in range(steps, -1, -1):
        lo = tmax * i / steps
        if F(o + d * lo) < 1.0:
            for _ in range(20):
                mid = (lo + hi) / 2
                if F(o + d * mid) < 1.0:
                    lo = mid
                else:
                    hi = mid
            return (lo + hi) / 2
        hi = lo
    return 0.0


def spline(points, n=40):
    """A smooth line through the points (Catmull-Rom), n steps between each two."""
    P = [Vector(p) for p in points]
    P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    out = []
    for i in range(1, len(P) - 2):
        for j in range(n):
            t = j / n
            out.append(0.5 * (2 * P[i] + (P[i + 1] - P[i - 1]) * t
                              + (2 * P[i - 1] - 5 * P[i] + 4 * P[i + 1] - P[i + 2]) * t * t
                              + (3 * P[i] - P[i - 1] - 3 * P[i + 1] + P[i + 2]) * t ** 3))
    out.append(P[-2])
    return out


def torso_geo(segs=48):
    """The torso: rounded outlines one over another (TORSO), shut flat below and by a low dome above.
    From the hips."""
    T, h = TORSO, LEG["hip"]
    p = T["p"]
    verts, rings = [Vector((0, 0, T["bottom"] - h))], [[0]]
    for ax, ay, z in T["rings"]:
        rings.append(list(range(len(verts), len(verts) + segs)))
        for k in range(segs):
            c, sn = cos(2 * pi * k / segs), sin(2 * pi * k / segs)
            r = (abs(c / ax) ** p + abs(sn / ay) ** p) ** (-1.0 / p)
            verts.append(Vector((r * c, r * sn, z - h)))
    rings.append([len(verts)])
    verts.append(Vector((0, 0, T["top"] - h)))
    return verts, stitch(rings, segs)


def leg_geo(segs=36):
    """The left leg, one form (LEG): rounded outlines one under another, the ring-joint and the sole bands of the
    same surface. From the hip, in the leg's own frame (turned by the splay). Face materials: 0 white, 1 the
    ring, 2 the sole."""
    L, h = LEG, LEG["hip"]
    turn = Matrix.Rotation(radians(L["splay"]), 4, "Z").inverted()
    keys = sorted(L["rings"], reverse=True)
    b1, sole, foot, R = L["ring"], L["sole"], L["foot"], L["round"]

    def drawn_in(t, flat, n):  # 1 at the top of the rounding, `flat` at the sole, a rounded corner between
        return flat + (1 - flat) * (1 - (1 - t) ** n) ** (1 / n)

    def at(z):  # the outline at a height, between the two given ones
        if z < R["z"] - 1e-9:
            t = max((z - foot) / (R["z"] - foot), 0.0)
            _, xc, yc, a, bf, bb = at(R["z"])
            gw, gd = drawn_in(t, *R["w"]), drawn_in(t, *R["d"])
            return [z, xc + R.get("out", 0.0) * (1 - t), yc, a * gw, bf * gd, bb * gd]
        for k0, k1 in zip(keys, keys[1:]):
            if k1[0] <= z <= k0[0]:
                t = (k0[0] - z) / (k0[0] - k1[0])
                return [k0[i] + (k1[i] - k0[i]) * t for i in range(6)]
        raise ValueError(z)

    marks = {b1 + 0.003, b1, b1 - 0.004, sole + 0.004, sole, sole - 0.003}
    # the boot: its outline squarer than the leg's (p_boot, coming in below p_boot_from), and a seam round it
    # (a thin band set in a little, seam_z; 0: none)
    pb, pfrom = L.get("p_boot", L["p"]), L.get("p_boot_from", R["z"])
    seam, seam_in = L.get("seam_z", 0.0), L.get("seam_in", 1.0)
    if seam > 0:
        marks |= {seam + L["seam_w"], seam, seam - L["seam_w"]}
    low = {foot + t * (R["z"] - foot) for t in (0.86, 0.72, 0.58, 0.45, 0.33, 0.23, 0.14, 0.07, 0.025, 0.0)}
    zs = sorted({k[0] for k in keys} | marks | {z for z in low if all(abs(z - m) > 0.0025 for m in marks)}, reverse=True)
    verts, rings = [Vector((0, 0, L["top"] - h))], [[0]]
    c0 = None
    for z in zs:
        _, xc, yc, a, bf, bb = at(z)
        k = 0.965 if z > b1 else (seam_in if seam > 0 and abs(z - seam) < 1e-9 else 1.0)  # the ring, the seam: set in a little
        pz = L["p"] + (pb - L["p"]) * smooth(pfrom, R["z"], z) if z < pfrom and pb != L["p"] else L["p"]
        c = turn @ Vector((xc - L["x"], yc, 0))
        c0 = c if c0 is None else c0
        rings.append(list(range(len(verts), len(verts) + segs)))
        for i in range(segs):
            cs, sn = cos(2 * pi * i / segs), sin(2 * pi * i / segs)
            b = bf if sn < 0 else bb
            r = k * (abs(cs / a) ** pz + abs(sn / b) ** pz) ** (-1.0 / pz)
            verts.append(Vector((c.x + r * cs, c.y + r * sn, z - h)))
    verts[0] = Vector((c0.x, c0.y, L["top"] - h))
    for sc in (0.6, 0.0):  # the flat underside
        if sc:
            rings.append(list(range(len(verts), len(verts) + segs)))
            verts += [Vector((c.x + (verts[j].x - c.x) * sc, c.y + (verts[j].y - c.y) * sc, foot - h)) for j in rings[-2]]
        else:
            rings.append([len(verts)])
            verts.append(Vector((c.x, c.y, foot - h)))
    rz = [L["top"]] + zs + [foot, foot]
    fm = sum(([1 if rz[i + 1] >= b1 - 1e-9 else (2 if rz[i] <= sole + 1e-9 else 0)] * segs for i in range(len(rz) - 1)), [])
    return (verts, stitch(rings, segs)), fm


def leg_geo2(segs=36):
    """The left leg, second form: one smooth body from the hip to the sole. The ring table's values run through
    smooth lines in height (no break at any ring); the white rounds in to the black joint at its top (a soft
    waist, no cut); no seam; the sole's edge rounded (a quarter round of sole_r into the flat underside); the dome
    of the top inside the torso. Face materials: 0 white, 1 the ring, 2 the sole."""
    L, h = LEG, LEG["hip"]
    turn = Matrix.Rotation(radians(L["splay"]), 4, "Z").inverted()
    keys = sorted(L["rings"])
    zk = [k[0] for k in keys]
    col = [pchip(zk, [k[i] for k in keys]) for i in range(1, 6)]
    b1, sole, foot, R = L["ring"], L["sole"], L["foot"], L["round"]
    pb, pfrom = L.get("p_boot", L["p"]), L.get("p_boot_from", R["z"])
    q, qw = L.get("waist", [0.035, 0.0])
    rho = L.get("sole_r", 0.0)

    def drawn_in(t, flat, n):  # 1 at the top of the rounding, `flat` at the sole, a rounded corner between
        return flat + (1 - flat) * (1 - (1 - t) ** n) ** (1 / n)

    def at(z):  # centre x, y and the half widths at a height
        if z < R["z"] - 1e-9:
            t = max((z - foot) / (R["z"] - foot), 0.0)
            xc, yc, a, bf, bb = at(R["z"])
            gw, gd = drawn_in(t, *R["w"]), drawn_in(t, *R["d"])
            return [xc + R.get("out", 0.0) * (1 - t), yc, a * gw, bf * gd, bb * gd]
        return [c(min(z, zk[-1])) for c in col]

    def waist(z):  # the white drawn in to the black joint: a smooth step, no cut
        return 1 - q * (smooth(b1 - qw, b1 + qw, z) if qw > 0 else (1.0 if z > b1 else 0.0))

    def fillet(z):  # how far the sole's round edge takes the outline in
        d = foot + rho - z
        return rho - sqrt(max(rho * rho - d * d, 0.0)) if rho > 0 and d > 0 else 0.0

    zt = zk[-1]
    zs = {zt, b1, sole, L.get("boot_top", zt)}  # a ring at the boot's top: its height is measured there
    z = foot + rho
    while z < zt - 1e-9:
        zs.add(round(z, 6))
        z += 0.0035 if abs(z - b1) < qw + 0.01 else 0.009
    for k in range(13):  # the sole's round edge
        zs.add(round(foot + rho - rho * sin(radians(90 * k / 12)), 6))
    zs = sorted([x for x in zs if x >= foot - 1e-9], reverse=True)
    dense = [zs[0]]
    for x in zs[1:]:
        if dense[-1] - x > 0.0008:
            dense.append(x)
        elif x in (b1, sole):
            dense[-1] = x
    zs = dense

    verts, rings = [], []

    def ring(z, scale=1.0, zz=None):
        xc, yc, a, bf, bb = at(z)
        pz = L["p"] + (pb - L["p"]) * smooth(pfrom, R["z"], z) if z < pfrom and pb != L["p"] else L["p"]
        c = turn @ Vector((xc - L["x"], yc, 0))
        k, d = waist(z), fillet(z)
        rings.append(list(range(len(verts), len(verts) + segs)))
        for i in range(segs):
            cs, sn = cos(2 * pi * i / segs), sin(2 * pi * i / segs)
            b = bf if sn < 0 else bb
            r = (k * (abs(cs / a) ** pz + abs(sn / b) ** pz) ** (-1.0 / pz) - d) * scale
            verts.append(Vector((c.x + r * cs, c.y + r * sn, (z if zz is None else zz) - h)))
        return c

    d_top = L["top"] - zt  # the top: a dome inside the torso, its pole at the leg's top
    c_top = turn @ Vector((at(zt)[0] - L["x"], at(zt)[1], 0))
    verts.append(Vector((c_top.x, c_top.y, L["top"] - h)))
    rings.append([0])
    for ph in (75, 55, 30):
        ring(zt, cos(radians(ph)), zt + d_top * sin(radians(ph)))
    rz = [L["top"], zt + d_top * sin(radians(75)), zt + d_top * sin(radians(55)), zt + d_top * sin(radians(30))]
    for z in zs:
        c = ring(z)
        rz.append(z)
    for sc in (0.6, 0.0):  # the flat underside
        if sc:
            rings.append(list(range(len(verts), len(verts) + segs)))
            verts += [Vector((c.x + (verts[j].x - c.x) * sc, c.y + (verts[j].y - c.y) * sc, foot - h)) for j in rings[-2]]
        else:
            rings.append([len(verts)])
            verts.append(Vector((c.x, c.y, foot - h)))
        rz.append(foot)
    fm = sum(([1 if rz[i + 1] >= b1 - 1e-9 else (2 if rz[i] <= sole + 1e-9 else 0)] * segs for i in range(len(rz) - 1)), [])
    return (verts, stitch(rings, segs)), fm


def arm_geo(side, segs=24):
    """An arm, one mesh: a plump upper arm from inside the torso's side, one thick black ring (a band of the
    same surface), a short fuller forearm under it, its end rounded. World coordinates."""
    A = ARM
    S, E, W = (Vector((side * x, y, z)) for x, y, z in (A["S"], A["E"], A["W"]))
    u1, u2 = (E - S).normalized(), (W - E).normalized()
    b, N = A["bend"], 6
    a0, a1 = E - u1 * b, E + u2 * b
    J = E - u1 * A["join"]
    up = [Vector((side * x, y, z, r)) for x, y, z, r in A["up"]]
    up += [Vector((*(J - u1 * 0.02), A["r_join"] - 0.0015)), Vector((*J, A["r_join"])), Vector((*a0, A["r_join"]))]
    sp = spline(up, N)  # the middle line and the radius along it, as one smooth line
    pts = [p.to_3d() for p in sp]
    nu = len(pts)
    pts += [a0 * (1 - t) ** 2 + E * (2 * t * (1 - t)) + a1 * (t * t) for t in (i / 10 for i in range(1, 11))]
    pts += [a1 + u2 * (((W - E).length - b) * i / 10) for i in range(1, 11)]
    cum = [0.0]
    for p, q in zip(pts, pts[1:]):
        cum.append(cum[-1] + (q - p).length)
    total, sE, sJ = cum[-1], (cum[nu - 1] + cum[nu + 9]) / 2, cum[(len(up) - 2) * N]
    L2 = total - sE
    rf = A["r_fore"]
    keys = [(sJ, A["r_join"]), (sE, A["r_el"]),
            (sE + 0.045, rf[0]), (sE + 0.5 * L2, rf[1]), (sE + 0.82 * L2, rf[2]), (total, rf[3])]

    def at(s):
        i = max(j for j in range(len(cum)) if cum[j] <= s + 1e-12)
        if i >= len(pts) - 1:
            return pts[-1] + u2 * (s - total)
        return pts[i].lerp(pts[i + 1], (s - cum[i]) / (cum[i + 1] - cum[i]))

    def radius(s):
        if s <= sJ:  # the upper arm: as given
            i = min(max(j for j in range(nu) if cum[j] <= s + 1e-12), nu - 2)
            return sp[i].w + (sp[i + 1].w - sp[i].w) * (s - cum[i]) / (cum[i + 1] - cum[i])
        for (k0, r0), (k1, r1) in zip(keys, keys[1:]):
            if s <= k1:
                return r0 + (r1 - r0) * smooth(k0, k1, s)
        return keys[-1][1]

    bands = [(sE - A["elbow"], sE + A["elbow"])]
    marks = sorted(x for lo, hi in bands for x in (lo, lo + 0.003, hi - 0.003, hi))
    st = sorted([s for s in (total * i / 30 for i in range(31)) if all(abs(s - m) > 0.007 for m in marks)] + marks)
    radii = [(radius(s) * (A["ring_inset"] if any(lo < s < hi for lo, hi in bands) else 1.0),) * 2 for s in st]
    st += [total + t for t, _ in A["cuff"]]
    radii += [(r, r) for _, r in A["cuff"]]
    verts, faces = tube([at(s) for s in st], radii, segs, ref=(0, -1, 0))
    for v in verts:  # past the cuff's lip the end turns back into the arm: a dish, the wrist in it
        t = (v - W).dot(u2)
        if t > A["lip"]:
            v -= u2 * (2 * (t - A["lip"]))
    geo = (verts, faces)
    pair = [0, 0, 0] + [1 if any(st[i] >= lo - 1e-9 and st[i + 1] <= hi + 1e-9 for lo, hi in bands) else 0
                        for i in range(len(st) - 1)] + [0, 0, 0]
    return geo, sum(([m] * segs for m in pair), []), S, W, u2


# ---------------------------------------------------------------- the second form of the arm and the leg (form 2)
def pchip(xs, ys, flat_end=False):
    """A smooth line through points that never overshoots between them (monotone cubic): a function of x.
    flat_end: level at its last point (where something round takes over from it)."""
    n = len(xs)
    h = [xs[i + 1] - xs[i] for i in range(n - 1)]
    d = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
    m = [0.0] * n
    m[0], m[-1] = d[0], (0.0 if flat_end else d[-1])
    for i in range(1, n - 1):
        m[i] = 0.0 if d[i - 1] * d[i] <= 0 else 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i])

    def f(x):
        if x <= xs[0]:
            return ys[0] + m[0] * (x - xs[0]) * 0
        if x >= xs[-1]:
            return ys[-1]
        i = max(j for j in range(n - 1) if xs[j] <= x)
        t = (x - xs[i]) / h[i]
        return (ys[i] * (2 * t ** 3 - 3 * t * t + 1) + h[i] * m[i] * (t ** 3 - 2 * t * t + t)
                + ys[i + 1] * (-2 * t ** 3 + 3 * t * t) + h[i] * m[i + 1] * (t ** 3 - t * t))
    return f


def rings_along(path, radii, segs, ref=(0, -1, 0), start_cap=True, end_flat=True):
    """A tube of rings round a path (frames carried along it without twisting); a round cap at its start (inside
    the torso), its end shut flat (a disc: the cuff's end, the hand in it). One point closes each end: the rings'
    middles are the tube's axis."""
    P = [Vector(p) for p in path]
    m = len(P)
    T = [(P[min(i + 1, m - 1)] - P[max(i - 1, 0)]).normalized() for i in range(m)]
    S = T[0].cross(Vector(ref))
    if S.length < 1e-6:
        S = T[0].cross(Vector((1, 0, 0)))
    S.normalize()
    frames = []
    for i in range(m):
        if i:
            S = S - T[i] * S.dot(T[i])
            S.normalize()
        frames.append((S, T[i].cross(S).normalized()))
    verts, rings = [], []
    r0 = radii[0]
    if start_cap:  # a half sphere, its pole first
        verts.append(P[0] - T[0] * r0)
        rings.append([0])
        for al in (60, 30):
            c, rr = P[0] - T[0] * (r0 * sin(radians(al))), r0 * cos(radians(al))
            rings.append(list(range(len(verts), len(verts) + segs)))
            verts += [c + frames[0][0] * (rr * cos(2 * pi * k / segs)) + frames[0][1] * (rr * sin(2 * pi * k / segs)) for k in range(segs)]
    for i in range(m):
        Sx, Nx = frames[i]
        rings.append(list(range(len(verts), len(verts) + segs)))
        verts += [P[i] + Sx * (radii[i] * cos(2 * pi * k / segs)) + Nx * (radii[i] * sin(2 * pi * k / segs)) for k in range(segs)]
    rings.append([len(verts)])
    verts.append(P[-1] if end_flat else P[-1] + T[-1] * radii[-1])
    return verts, stitch(rings, segs), (3 if start_cap else 0)


def arm_geo2(side, segs=24):
    """The arm, second form: the upper arm one smooth curve (a cubic from inside the torso to the elbow, along the
    upper arm's line there) and its girth a smooth line through a few values; the black ring a soft roll between two
    soft grooves; a straight forearm; the cuff a soft roll at its end, its end a flat disc (the hand in it)."""
    A = ARM
    S, E, W = (Vector((side * x, y, z)) for x, y, z in (A["S"], A["E"], A["W"]))
    u1, u2 = (E - S).normalized(), (W - E).normalized()
    if A.get("up_end"):  # the upper arm's way into the elbow, if given: degrees from straight down, out (front view) and forward (side view)
        fa, sa = (radians(x) for x in A["up_end"])
        u1 = Vector((side * tan(fa), -tan(sa), -1.0)).normalized()
    b = A["bend"]
    a0, a1 = E - u1 * b, E + u2 * b
    P0 = Vector((side * A["c0"][0], A["c0"][1], A["c0"][2]))
    P1 = Vector((side * A["c1"][0], A["c1"][1], A["c1"][2]))
    P2 = a0 - u1 * A["c2"]
    bez = lambda t: P0 * (1 - t) ** 3 + P1 * (3 * t * (1 - t) ** 2) + P2 * (3 * t * t * (1 - t)) + a0 * t ** 3
    up = [bez(i / 400) for i in range(401)]
    cum = [0.0]
    for p, q in zip(up, up[1:]):
        cum.append(cum[-1] + (q - p).length)
    L1 = cum[-1]

    def up_at(s):
        i = max(j for j in range(len(cum)) if cum[j] <= s + 1e-12)
        return up[min(i, len(up) - 1)] if i >= len(up) - 1 else up[i].lerp(up[i + 1], (s - cum[i]) / (cum[i + 1] - cum[i]))

    bend_pts = [a0 * (1 - t) ** 2 + E * (2 * t * (1 - t)) + a1 * (t * t) for t in (i / 40 for i in range(41))]
    Lb = sum((q - p).length for p, q in zip(bend_pts, bend_pts[1:]))
    sE = L1 + Lb / 2
    sW = L1 + Lb + ((W - E).length - b)
    w, cl = A["elbow"], A["cuff_len"]
    total = sW + cl

    def at(s):
        if s <= L1:
            return up_at(s)
        if s <= L1 + Lb:
            t = (s - L1) / Lb
            return a0 * (1 - t) ** 2 + E * (2 * t * (1 - t)) + a1 * (t * t)
        return a1 + u2 * (s - L1 - Lb)

    rf = A["r_fore"]
    L2 = sW - sE
    c_r, c_end, c_peak = A["cuff_r"], A["cuff_end"], A["cuff_peak"]
    # the girth from the shoulder to the cuff's roll: one smooth line through the given values, in order along
    # the arm (the upper arm's, the elbow's, the forearm's, the cuff's), level at the roll
    keys = [(L1 * f, r) for f, r in zip(A["r_up_at"], A["r_up"]) if L1 * f < L1 - A["join"]]
    Lf = L2 - w  # the forearm's white, from the ring's lower edge to the cuff
    keys += [(sE, A["r_el"]), (sE + w, rf[0]), (sE + w + 0.45 * Lf, rf[1]), (sE + w + 0.8 * Lf, rf[2]), (sW, rf[3]),
             (sW + c_peak, c_r)]
    one = A.get("cuff_one", 0)  # the white under the ring one roll: up from the ring to its widest, then round to the end
    if one:
        Lw = total - (sE + w)
        s_pk, r_pk = sE + w + one * Lw, max(rf)
        keys = keys[:keys.index((sE + w, rf[0])) + 1] + [(s_pk, r_pk)]
        c_peak, c_r = s_pk - sW, r_pk
    girth = pchip([k for k, _ in keys], [r for _, r in keys], flat_end=True)
    g, sg, bump = A["groove"], A["groove_w"], A["ring_roll"]
    edge = A.get("ring_edge", 0.0)
    sc, wb = sE - A.get("ring_up", 0.0) / 2, w + A.get("ring_up", 0.0) / 2  # the black ring: its middle, half its length

    def radius(s):
        r = girth(s)
        if s > sW + c_peak:  # the cuff: round over from its roll to its flat end
            q = min((s - sW - c_peak) / (cl - c_peak), 1.0)
            r = c_end + (c_r - c_end) * sqrt(max(1 - q * q, 0.0))
        u = (s - sc) / wb  # the grooves and the ring's roll on whatever girth is there (the cuff's too: no step)
        if edge:  # a roll standing out of the tube, level on top, its edges rounded down to the tube at |u| = 1
            roll = bump * smooth(1.0, 1.0 - edge, abs(u))
        else:
            roll = bump * cos(pi * u / 2) ** 2 if abs(u) < 1 else 0.0
        return r * (1 - g * exp(-((abs(u) - 1) / sg) ** 2) + roll)

    marks = {sc - wb, sc + wb}
    st = set()
    s, step = 0.0, A["ring_step"]
    while s < total - 1e-9:
        near = min(abs(s - sc + wb), abs(s - sc - wb), abs(s - sc)) < 2.5 * w or s > sW - 0.01
        st.add(round(s, 6))
        s += step * (0.2 if near else 1.0)
    for k in range(1, 9):  # the cuff's round edge, finer to its end
        st.add(round(sW + c_peak + (cl - c_peak) * (1 - (1 - k / 8) ** 2), 6))
    st = sorted([x for x in st if all(abs(x - mk) > step * 0.2 for mk in marks)] + list(marks) + [total])
    st = [x for x in st if x <= total + 1e-9]
    keep = set(marks) | {total}
    dense = [st[0]]
    for x in st[1:]:  # no two rings nearly on one another (a ring of nil width folds the skin)
        if x - dense[-1] >= step * 0.12:
            dense.append(x)
        elif x in keep:
            dense[-1] = x
    st = dense
    verts, faces, off = rings_along([at(x) for x in st], [radius(x) for x in st], segs)
    bands = [1 if (st[i] >= sc - wb - 1e-9 and st[i + 1] <= sc + wb + 1e-9) else 0 for i in range(len(st) - 1)]
    fm = [0] * (segs * off) + sum(([m] * segs for m in bands), []) + [0] * segs
    if off == 0:
        fm = sum(([m] * segs for m in bands), []) + [0] * segs
    return (verts, faces), fm, S, W, u2


def hand_geo(inw):
    """A glove's hand, a loose half-shut fist, out of the cuff along the forearm (-Z): a small palm, three short
    thick fingers side by side (front to back), their knuckles out, their ends bent in to the leg, and the
    thumb along the front edge, pointing down with them. Its parts overlap: made one skin after (build).
    inw is +1 where the body is at the hand's +X."""
    a, G = inw, HANDP
    size = G["size"]
    verts, faces = [], []

    def put(geo):
        vs, fs = geo
        n0 = len(verts)
        verts.extend(Vector(v) * size for v in vs)
        faces.extend(tuple(i + n0 for i in f) for f in fs)

    for key, n in (("wrist", 6), ("grip", 4), ("palm", 6)):  # the wrist (in the cuff), what the fingers shut on, the palm
        rx, ry, rz, cx, cy, cz = G[key]
        put(blob(n, lambda d, r=(rx, ry, rz), c=(cx * a, cy, cz), p=G[key + "_p"]: sq2(d, *r, p) + Vector(c)))
    (x0, z0), (x1, z1), (x2, zf) = G["finger_line"]
    R = G["finger_curl"]
    for (y, dz), k in zip(G["fingers"], G["finger_k"]):  # the fingers, puffed
        r, z2 = G["finger_r"] * k, zf + dz
        line = [Vector((x0 * a, y, z0)), Vector((x1 * a, y, z1)), Vector((x2 * a, y, z2))]
        line += [Vector(((x2 + R * (1 - cos(radians(t)))) * a, y, z2 - R * sin(radians(t)))) for t in (30, 60, 90, 120, 150)]
        path = spline(line, 4)
        put(tube(path, [(r * (1 - G["finger_taper"] * i / (len(path) - 1)),) * 2 for i in range(len(path))], 12, ref=(0, 1, 0)))
    path = spline([Vector((x * a, y, z)) for x, y, z in G["thumb"]], 5)  # the thumb
    put(tube(path, [(G["thumb_r"] - G["thumb_taper"] * i / (len(path) - 1),) * 2 for i in range(len(path))], 12, ref=(1, 0, 0)))
    return verts, faces


def scarf_geo(segs=56, K=36):
    """The scarf's ring round the neck: a band of three ribs, lying a little unevenly. World coordinates."""
    hw, hh, zc = 0.034, 0.054, 0.722
    Rx, Ry = 0.268, 0.234
    verts, rings = [], []
    for i in range(segs):
        phi = 2 * pi * i / segs
        c = Vector((Rx * cos(phi), Ry * sin(phi), zc + 0.006 * sin(2 * phi + 0.7) + 0.02 * sin(phi)))
        out = Vector((cos(phi) / Rx, sin(phi) / Ry, 0)).normalized()
        rings.append(list(range(len(verts), len(verts) + K)))
        for k in range(K):
            t = 2 * pi * k / K
            dr = hw * copysign(abs(cos(t)) ** (2 / 3.0), cos(t))
            dz = hh * copysign(abs(sin(t)) ** (2 / 3.0), sin(t))
            if cos(t) > 0:
                dr += 0.012 * cos(3 * pi * dz / hh) * smooth(0.0, 0.5, cos(t))
            verts.append(c + out * dr + Vector((0, 0, dz)))
    return verts, stitch(rings + [rings[0]], K)


def scarf_tail_geo():
    """The scarf's end, over the left shoulder and out, and its fringe. World coordinates."""
    path = [Vector(p) for p in ((0.2, 0.15, 0.71), (0.28, 0.12, 0.675), (0.34, 0.11, 0.6), (0.385, 0.11, 0.515), (0.42, 0.115, 0.44))]
    radii = [(0.034, 0.02), (0.044, 0.02), (0.054, 0.02), (0.062, 0.019), (0.068, 0.017)]
    ref = Vector((0.3, -1, 0)).normalized()
    parts = [tube(path, radii, 20, ref=ref, n=3.0, section=lambda x, y: (x, y * (0.6 + 0.4 * cos(3 * pi * x))))]
    T = (path[-1] - path[-2]).normalized()
    S = T.cross(ref).normalized()
    for s in (-0.82, -0.41, 0.0, 0.41, 0.82):
        a = path[-1] + S * (s * radii[-1][0]) + T * 0.004
        d = (T + S * (s * 0.3)).normalized()
        parts.append(tube([a, a + d * 0.035, a + d * 0.07], [(0.012, 0.012), (0.01, 0.01), (0.005, 0.005)], 8, ref=ref))
    return merge(*parts)


# ---------------------------------------------------------------- the build
def wipe():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    for store in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for b in list(store):
            if b.users == 0:
                store.remove(b)
    WM.clear()


def build(overrides=None, path=None):
    """path: another file of sizes (an earlier version's copy), for showing it beside this one."""
    global ROBOT, STAGE
    load_params(path=path, overrides=overrides)
    wipe()
    sc = bpy.context.scene
    ROBOT = bpy.data.collections.new("Robot")
    ACC = bpy.data.collections.new("Accessories (later)")
    STAGE = bpy.data.collections.new("Stage")
    for c in (ROBOT, ACC, STAGE):
        sc.collection.children.link(c)
    ACC.hide_viewport = ACC.hide_render = True

    white, black, hand_m, sole_m, glass, ball = (mat_from(n) for n in ("Body_White", "Joint_Black", "Glove_Grey", "Sole_Dark",
                                                                       "Visor_Glass", "Antenna_Ball"))
    eye_m = eye_glow("Eye_Glow")

    root = empty("Robot", None, TR((0, 0, 0)), 0.3)
    torso = mesh_obj("Torso", torso_geo(), white, root, TR((0, 0, LEG["hip"])), subsurf=3, mirror=True)
    mesh_obj("Neck", lathe(NECK["profile"], 32), black, torso, TR((0, 0, NECK["origin_z"])), in_world=True, subsurf=1, mirror=True)

    # ---- head (it looks straight ahead: the 3/4 look is the camera's)
    HW = TR((0, 0, HEAD["neck"]), Matrix.Rotation(radians(HEAD["yaw"]), 4, "Z").to_quaternion())
    head = empty("Head", torso, TR((0, 0, HEAD["neck"])), 0.12)
    hc = Vector((0, 0, HEAD["c"] - HEAD["neck"]))
    HC = HW @ TR(hc)
    helmet = mesh_obj("Helmet", helmet_geo(), [], head, HC, mirror=True)
    wheel = pinwheel("Helmet_Colours", helmet)
    helmet.data.materials.append(wheel)
    mesh_obj("Visor", visor_geo(), glass, head, HC, mirror=True)
    # an eye, an ear: the left one made, the right one its mirror image
    eye_l, glow = eye_geo(1)
    eye_l = moved(eye_l, HC)
    P, _ = head_wall(pi / 2 - radians(EAR["fwd"]), EAR["z"])
    out = Vector((copysign(abs(P.x / HEAD["rx"]) ** (HEAD["p"] - 1) / HEAD["rx"], P.x),
                  copysign(abs(P.y / HEAD["ry"]) ** (HEAD["p"] - 1) / HEAD["ry"], P.y), 0)).normalized()
    EW = HW @ TR(hc + P - out * EAR["sink"], Vector((0, 0, 1)).rotation_difference(out))
    ear_l = moved(lathe(EAR_PROFILE, 32), EW)  # its dark neck in the shell, its cap out of it
    fm = sum(([0 if i == 0 else 1] * 32 for i in range(len(EAR_PROFILE) - 1)), [])
    for side, nm in ((1, "L"), (-1, "R")):
        eye = mesh_obj("Eye." + nm, eye_l if side > 0 else mirrored(eye_l), eye_m, head, HC, in_world=True,
                       subsurf=0, flip=side < 0)
        at = eye.data.attributes.new("glow", "FLOAT", "POINT")
        at.data.foreach_set("value", glow)
        ear_m = helmet_plastic("Ear_Left" if side > 0 else "Ear_Right", PAL["blue" if side > 0 else "yellow"])
        o = EW.to_translation()
        mesh_obj("Ear." + nm, ear_l if side > 0 else mirrored(ear_l), [black, ear_m], head,
                 TR((side * o.x, o.y, o.z)), in_world=True, face_mats=fm, flip=side < 0)
    top = hc + Vector((0, 0, HEAD["zt"]))
    ant = mesh_obj("Antenna", lathe(ANTENNA_PROFILE, 20), black, head, HW @ TR(top), mirror=True)
    mesh_obj("Antenna.Ball", blob(6, lambda d: d * ANT["ball_r"]), ball, ant, HW @ TR(top + Vector((0, 0, ANT["ball_z"]))), mirror=True)

    # ---- arms and hands: the left ones made, the right ones their mirror images, point for point
    geo, fm, S, W, u2 = (arm_geo2 if ARM.get("form", 1) == 2 else arm_geo)(1)
    t = radians(ARM["turn"])
    hand_l = baked(hand_geo(-1), TR(W, aim(u2, (-sin(t), -cos(t), 0))), subsurf=1,  # the palm, the fingers and the
                   voxel=HANDP["voxel"], smooth=HANDP["smooth"])                     # thumb: one skin, its creases softened
    for side, nm in ((1, "L"), (-1, "R")):
        arm = mesh_obj("Arm." + nm, geo if side > 0 else mirrored(geo), [white, black], torso,
                       TR(S if side > 0 else mirror_x(S)), in_world=True, face_mats=fm, flip=side < 0)
        mesh_obj("Hand." + nm, hand_l if side > 0 else mirrored(hand_l), hand_m, arm,
                 TR(W if side > 0 else mirror_x(W)), in_world=True, subsurf=0, flip=side < 0)

    # ---- legs: the left one made (its toes turned out), the right one its mirror image, point for point
    leg, fm = (leg_geo2 if LEG.get("form", 1) == 2 else leg_geo)()
    leg = moved(leg, TR((LEG["x"], 0, LEG["hip"]), Matrix.Rotation(radians(LEG["splay"]), 4, "Z").to_quaternion()))
    for side, nm in ((1, "L"), (-1, "R")):
        mesh_obj("Leg." + nm, leg if side > 0 else mirrored(leg), [white, black, sole_m], torso,
                 TR((side * LEG["x"], 0, LEG["hip"])), in_world=True, face_mats=fm, flip=side < 0)

    accessories(root, ACC)
    root.location = (0, 0, -LEG["foot"])  # down on the floor (the heights above are from the old floor)
    stage()
    return root


def accessories(root, ACC):
    """The scarf, the badge and the chart: kept for dressing the robot later, in a collection of their own that
    is neither shown nor rendered. (Made for the first body: to be fitted to this one when they are wanted.)"""
    scarf_m = knit("Scarf_Knit")
    badge_m = plastic("Badge_Plate", PAL["badge"], rough=0.35, coat=0.3)
    frame_m = plastic("Badge_Frame", PAL["frame"], rough=0.3, coat=0.5)
    letter_m = plastic("Badge_Letter", PAL["letter"], rough=0.5, coat=0.0)
    board_m = plastic("Chart_Board", PAL["board"], rough=0.35, coat=0.4)
    arrow_m = plastic("Chart_Arrow", PAL["arrow"], rough=0.5, coat=0.0)
    scarf = mesh_obj("Scarf", scarf_geo(), scarf_m, root, TR((0, 0, 0.7)), in_world=True, subsurf=1, coll=ACC)
    mesh_obj("Scarf.Tail", scarf_tail_geo(), scarf_m, scarf, TR((0.2, 0.15, 0.71)), in_world=True, subsurf=1, coll=ACC)
    bq = Matrix.Rotation(radians(-5), 4, "X").to_quaternion()
    bw = TR((0.02, -0.297, 0.69), bq)
    badge = mesh_obj("Badge", rounded_plate(0.176, 0.176, 0.012, 0.034), frame_m, root, bw, subsurf=0, bevel=0.004, coll=ACC)
    mesh_obj("Badge.Plate", moved(rounded_plate(0.162, 0.162, 0.012, 0.029), Matrix.Translation((0, -0.005, 0))),
             badge_m, badge, bw, subsurf=0, bevel=0.003, coll=ACC)
    V = [(-0.5, 1), (-0.23, 1), (0, 0.33), (0.23, 1), (0.5, 1), (0.13, 0), (-0.13, 0)]
    vgeo = ([Vector((x * 0.088, -0.0115, (z - 0.5) * 0.082)) for x, z in V], [tuple(range(len(V)))])
    mesh_obj("Badge.Letter", vgeo, letter_m, badge, bw, subsurf=0, solid=0.004, flat=True, coll=ACC)
    mesh_obj("Badge.Clip", moved(rounded_plate(0.034, 0.03, 0.014, 0.007, 4), Matrix.Translation((0, 0.002, 0.092))),
             frame_m, badge, bw, subsurf=0, bevel=0.002, coll=ACC)
    az = radians(30)  # the chart was turned to the first 3/4 camera
    R, Nc, U = Vector((cos(az), sin(az), 0)), Vector((sin(az), -cos(az), 0)), Vector((0, 0, 1))
    bw_, bh_, bt_ = 0.33, 0.35, 0.018
    cq = (Matrix.Rotation(az, 4, "Z") @ Matrix.Rotation(radians(-7), 4, "X") @ Matrix.Rotation(radians(-4), 4, "Y")).to_quaternion()
    cw = TR(R * 0.15 + Nc * 0.252 + U * 0.545, cq)
    board = mesh_obj("Chart", rounded_plate(bw_, bh_, bt_, 0.03), board_m, root, cw, subsurf=0, bevel=0.005, coll=ACC)
    pts = [((u - 0.5) * bw_, (v - 0.5) * bh_) for u, v in ((0.2, 0.14), (0.44, 0.47), (0.585, 0.345), (0.8, 0.7))]
    tip = Vector(((0.885 - 0.5) * bw_, (0.83 - 0.5) * bh_))
    d = (tip - Vector(pts[-1])).normalized()
    nrm = Vector((-d.y, d.x))
    base = tip - d * 0.062
    line = thick_line(pts[:-1] + [tuple(base + d * 0.004)], 0.018)
    headp = [tip, base + nrm * 0.04, base - nrm * 0.04]
    y = -bt_ / 2 - 0.001
    averts = [Vector((p[0], y, p[1])) for p in line] + [Vector((p.x, y, p.y)) for p in headp]
    afaces = [tuple(range(len(line))), tuple(range(len(line), len(line) + 3))]
    mesh_obj("Chart.Arrow", (averts, afaces), arrow_m, board, cw, subsurf=0, solid=0.004, flat=True, coll=ACC)


# ---------------------------------------------------------------- camera, light, render
def cam_frame(yaw, pitch):
    """A camera's own directions: to its right, up, and back towards it from what it looks at."""
    a, e = radians(yaw), radians(pitch)
    back = Vector((sin(a) * cos(e), -cos(a) * cos(e), sin(e)))
    right = Vector((cos(a), sin(a), 0))
    return right, back.cross(right), back


def cam_obj(name, kind, yaw, pitch, loc):
    c = bpy.data.cameras.new(name)
    try:
        c.type = kind
    except TypeError as e:
        print("camera:", e)
    c.clip_start, c.clip_end = 0.1, 200
    o = bpy.data.objects.new(name, c)
    STAGE.objects.link(o)
    right, up, back = cam_frame(yaw, pitch)
    m = Matrix((right, up, back)).transposed().to_4x4()
    m.translation = loc
    o.matrix_world = m
    return o


def stage():
    """Cameras and lights. The heights of the file are from the old floor: the robot was set down by `foot`,
    and what the file places by those heights goes down with it. The 3/4 camera is placed on the floor as it is."""
    sc = bpy.context.scene
    down = Vector((0, 0, LEG["foot"]))

    # the 3/4 view, the sprite's: orthographic. A point P of the world is seen in the sprite's pixel
    # (ox + s * P.right, oy - s * P.up), s pixels to a metre; (ox, oy) is where the floor's middle is seen
    c = CAMS["three_quarter"]
    pad = c["pad_px"]  # the picture is the sprite's and a margin round it, so that nothing is cut off
    (w, h), s, (ox, oy) = [n + 2 * pad for n in c["sprite_px"]], c["px_per_h"] / H, [n + pad for n in c["origin_px"]]
    right, up, back = cam_frame(c["yaw_deg"], c["pitch_deg"])
    ob = cam_obj("Camera", "ORTHO", c["yaw_deg"], c["pitch_deg"], right * ((w / 2 - ox) / s) + up * ((oy - h / 2) / s) + back * 12)
    ob.data.ortho_scale = max(w, h) / s
    sc.camera = ob

    c = CAMS["shot"]  # the front view of the user's screenshot: a viewport's 50 mm, level
    shot = cam_obj("Camera.Shot", "PERSP", 0, 0, Vector(c["loc_m"]) - down)
    shot.rotation_euler = (radians(c["pitch_deg"]), 0, 0)
    shot.data.lens, shot.data.sensor_width, shot.data.clip_end = c["lens"], c["sensor"], 100
    shot.data.shift_x, shot.data.shift_y = c["shift"]
    for name, key in (("Camera.Side", "side"), ("Camera.Front", "front")):  # strict views, no perspective
        c = CAMS[key]
        right, up, back = cam_frame(c["yaw_deg"], c["pitch_deg"])
        o = cam_obj(name, "ORTHO", c["yaw_deg"], c["pitch_deg"], Vector((0, 0, c["look_z_h"] * H)) - down + back * 6)
        o.data.ortho_scale = c["ortho_scale_h"] * H

    az = radians(CAMS["three_quarter"]["yaw_deg"])
    tgt = Vector(LIGHTS["target"]) - down
    for name in ("Key", "Fill", "Rim"):
        g = LIGHTS[name]
        L = bpy.data.lights.new(name, "AREA")
        L.energy, L.size = g["power"], g["size"]
        o = bpy.data.objects.new(name, L)
        STAGE.objects.link(o)
        o.rotation_mode = "QUATERNION"
        a, e = az + radians(g["daz"]), radians(g["el"])
        o.location = tgt + Vector((sin(a) * cos(e), -cos(a) * cos(e), sin(e))) * g["dist"]
        o.rotation_quaternion = (tgt - o.location).to_track_quat("-Z", "Y")

    w = sc.world or bpy.data.worlds.new("World")
    sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = next((n for n in w.node_tree.nodes if n.type == "BACKGROUND"), None)
    if bg:
        bg.inputs[0].default_value = (*LIGHTS["world"]["color"], 1)
        bg.inputs[1].default_value = LIGHTS["world"]["strength"]

    try:
        sc.render.engine = "CYCLES"
    except TypeError as e:
        print("engine:", e)
    if sc.render.engine == "CYCLES":
        sc.cycles.samples = 160
        sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    for key, val in (("view_transform", "Standard"), ("look", "None")):
        try:
            setattr(sc.view_settings, key, val)
        except TypeError as e:
            print(key, e)
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.resolution_x, sc.render.resolution_y = cam_res()
    sc.render.resolution_percentage = 100


def cam_res(cam=None):
    """The picture's size for a camera: for the 3/4 one the sprite's and its margin, times a whole number
    (one pixel of the sprite is k by k pixels of the picture)."""
    if cam in (None, "Camera"):
        c = CAMS["three_quarter"]
        return tuple((n + 2 * c["pad_px"]) * c["k"] for n in c["sprite_px"])
    return tuple(CAMS["shot"]["res"]) if cam == "Camera.Shot" else (800, 1200)


def render(path, res=None, samples=None, cam=None):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = res or cam_res(cam)
    if samples and sc.render.engine == "CYCLES":
        sc.cycles.samples = samples
    sc.render.filepath = path
    main = sc.camera
    if cam:
        sc.camera = bpy.data.objects[cam]
    try:
        bpy.ops.render.render(write_still=True)
    finally:
        sc.camera = main
        sc.render.resolution_x, sc.render.resolution_y = cam_res()
    return path
