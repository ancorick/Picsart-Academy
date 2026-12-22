"""Idea 30, step 1: the trial robot (the analyst, idle), built as a real model.

Rebuilds the whole scene from scratch. Inside Blender:

    ns = {}
    p = r"...\\robots\\build_robot.py"
    exec(compile(open(p, encoding="utf-8").read(), p, "exec"), ns)
    ns["build"]()
    ns["render"](r"...\\out.png")

The robot faces -Y, its left is +X, it stands on z = 0. Every part is an object of its own, parented by
joints (Torso > Head > Helmet ...; Arm.Upper > Arm.Cuff > Arm.Hand; Leg > Foot), every colour a material
of its own, so a part is repainted by its material and posed by its joint.
"""
import bpy
import bmesh
from math import sin, cos, tan, pi, radians, atan2, hypot, sqrt, copysign, log, exp
from mathutils import Vector, Matrix

# ---------------------------------------------------------------- what the robot is made to (metres, sRGB)
PAL = dict(
    white="#ECEDEF", black="#17181C", glove="#2B2C30", visor="#040507", eye="#4AF2E6",
    yellow="#F8AE14", green="#36A552", blue="#4380EE", red="#E64432",
    ball="#2E9F4C", scarf="#B2B4B8", neck="#23252B",
    badge="#FCFCFD", frame="#C4C8CF", letter="#101012", board="#F6F7F8", arrow="#2FA144",
)
# the helmet: a dome (from z1, its widest level, up to zt); under it the walls round in a little, the face the
# least (as shapes zbf and zb deep would, q_bot); the underside (at `cut`) swells a little towards the neck
# (bulge), and a thick rounded rim joins the two (fillet: front, sides, back)
HEAD = dict(neck=0.862, c=1.097, rx=0.415, ry=0.39, ryb=0.375, zt=0.35, z1=0.02, zb=0.5, zbf=0.8, cut=0.215, bulge=0.03,
            p=2.12, q_top=1.9, q_bot=2.2, face=(0.35, 0.8), fillet=(0.09, 0.09, 0.10), yaw=0)
# the visor: a pill lying on the face and round its curve, A to each side (round the head), hv up and down from
# zc, out of the wall by `out`
VIS = dict(A=radians(43.5), zc=-0.017, hv=0.145, n=2.8, wall=0.93, lip=0.02, out=0.018, gap=0.005)
EAR = dict(fwd=12, z=-0.02, sink=0.014)
EYES = dict(u=0.478, z=-0.012, r=0.038)
# the point of the helmet the four colours meet at, and where each colour starts (degrees round that point:
# 0 is to the robot's left, 90 is up); the colour before the first one is the last one, wrapped
POLE = dict(az=29, el=20)
WHEEL = [(-140, "red"), (-48, "blue"), (58, "green"), (136, "yellow")]
# the torso, by the outline drawn over the front view: a trapezoid, narrow under the neck, its sides straight
# and wider to the hips, its bottom flat, its shoulders sloping. Rounded outlines (p) one over another:
# (half-width, half-depth, height from the floor)
TORSO = dict(p=2.4, rings=[(0.12, 0.095, 0.325), (0.20, 0.155, 0.327), (0.232, 0.18, 0.336), (0.247, 0.192, 0.352),
                           (0.252, 0.197, 0.375), (0.252, 0.197, 0.40), (0.240, 0.191, 0.48), (0.2245, 0.1825, 0.58), (0.209, 0.1745, 0.68),
                           (0.197, 0.168, 0.74), (0.185, 0.158, 0.775), (0.168, 0.146, 0.80), (0.14, 0.125, 0.822),
                           (0.10, 0.092, 0.838), (0.05, 0.048, 0.846)], bottom=0.325, top=0.848)
# a leg (the left one; the right is its mirror image): one smooth form from under the torso to the floor, by the
# outline drawn over the front view: narrow at the top, its inner edge straight and upright, its outer edge
# running out to the foot; the foot is the rounded lower end of the same form (no boot of its own), its toe to
# the front. Outlines one under another: (height, the middle's x from the body's middle, the middle's y,
# half-width, half-depth to the front, to the back). The black ring-joint: a band of the same surface, from
# under the torso down to `ring`; the dark sole: up to `sole`. splay: the toes turned out
LEG = dict(x=0.112, hip=0.342, splay=12, ring=0.274, sole=0.03, p=2.5,
           rings=[(0.376, 0.105, 0.0, 0.066, 0.068, 0.068), (0.36, 0.107, 0.0, 0.076, 0.078, 0.078),
                  (0.325, 0.1115, 0.0, 0.0784, 0.08, 0.08), (0.30, 0.127, -0.002, 0.082, 0.084, 0.084),
                  (0.26, 0.1425, -0.004, 0.0875, 0.09, 0.09), (0.20, 0.1565, -0.006, 0.1015, 0.115, 0.10),
                  (0.14, 0.1632, -0.01, 0.11, 0.17, 0.115), (0.10, 0.1665, -0.012, 0.108, 0.215, 0.12),
                  (0.09, 0.168, -0.012, 0.1055, 0.223, 0.1207)],
           # the foot is the same form's rounded-off bottom: under `z` the outline there is drawn in towards its
           # middle, down to `foot` (the underside's height in these heights; the whole robot is then set down by
           # as much, to stand on the floor). w, d: (how much of the width / the depth is left at the sole, how round);
           # out: the sole's middle further from the body's than the outline's at `z`
           foot=0.016, round=dict(z=0.09, w=(0.22, 1.6), d=(0.6, 2.0), out=0.014),
           top=0.384)
# an arm (the left one; the right is its mirror): shoulder (in the torso's corner), the ring, the forearm's end.
# It lies along the body, a little forward: the upper arm a tube down from the torso's corner to the ring (no
# round shoulder), one thick black ring, a short forearm as long as thick
ARM = dict(S=(0.163, -0.045, 0.751), E=(0.345, -0.09, 0.512), W=(0.355, -0.135, 0.425), bend=0.03, elbow=0.04,
           # the upper arm, a tube down from the torso's corner: its middle line and radius (x, y, z, r); under the
           # last of these it joins the straight line S - E, `join` short of E, with the radius r_join there
           up=[(0.157, -0.042, 0.771, 0.024), (0.176, -0.050, 0.737, 0.0355), (0.2113, -0.065, 0.7007, 0.052),
               (0.2497, -0.076, 0.6553, 0.0725), (0.2694, -0.077, 0.6268, 0.0725), (0.2928, -0.076, 0.5887, 0.076)],
           join=0.045, r_join=0.079, r_el=0.08, r_fore=(0.09, 0.096, 0.095, 0.089),
           # the cuff past the forearm's end: (how far along, radius); past `lip` it turns back in, a dish
           cuff=[(0.011, 0.084), (0.021, 0.0785), (0.028, 0.074), (0.031, 0.07), (0.038, 0.063)], lip=0.028,
           turn=20)  # the hand turned round the forearm by as much (0: its palm to the leg, its knuckles out)
HAND = 1.06  # the glove's size
CAM = dict(az=30, el=12, dist=4.3, lens=250, target=(0.02, 0, 0.796))  # dist is for an 85 mm lens: a longer one stands further by as much

SHOT = dict(loc=(0, -5.01, 0.77), pitch=90.94, shift=(-0.049, 0.0))  # fitted to the screenshot (1223 x 1014)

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
             face_mats=None, flat=False, coll=None):
    verts, faces = geo
    if in_world:
        inv = world.inverted()
        verts = [inv @ Vector(v) for v in verts]
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    for m in mats if isinstance(mats, (list, tuple)) else [mats]:
        me.materials.append(m)
    if face_mats:
        me.polygons.foreach_set("material_index", face_mats)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    me.polygons.foreach_set("use_smooth", [not flat] * len(me.polygons))
    me.update()
    ob = link(bpy.data.objects.new(name, me), parent, world, coll)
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


HELMET_GLOSS = {"Roughness": 0.56, "Coat Weight": 0.08, "Coat Roughness": 0.35, "Specular IOR Level": 0.35}


def helmet_plastic(name, hexcol):
    m = plastic(name, hexcol)
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    for key, val in HELMET_GLOSS.items():
        sset(b, key, val)
    return m


def pinwheel(name, helmet, blend=0.034):
    """The helmet's four colours, met at one point: the angle round that point picks the colour."""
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
    em.inputs["Strength"].default_value = 1.25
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
            verts.append(glass(*uv(i, j, 0.93), out))
    w = nx + 1
    for j in range(ny):
        for i in range(nx):
            faces.append((j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i))
    loop = [(i, 0) for i in range(nx)] + [(nx, j) for j in range(ny)] \
        + [(i, ny) for i in range(nx, 0, -1)] + [(0, j) for j in range(ny, 0, -1)]
    L = len(loop)
    prev = [j * w + i for i, j in loop]
    for s, off in ((0.975, out), (1.0, out - 0.007), (1.0, out - 0.016), (1.0, -0.035)):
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
    off = VIS["out"] + 0.004
    eps = 1e-3
    P0 = glass(u0, v0, off)
    ku = R / ((glass(u0 + eps, v0, off) - P0).length / eps)
    kv = R / ((glass(u0, v0 + eps, off) - P0).length / eps)
    steps = [(0.55, 1.0), (0.9, 1.0), (1.0, 0.96), (1.1, 0.42), (1.3, 0.14), (1.6, 0.0)]
    verts, rings, glow = [P0], [[0]], [1.0]
    for f, g in steps:
        rings.append(list(range(len(verts), len(verts) + segs)))
        for k in range(segs):
            t = 2 * pi * k / segs
            verts.append(glass(u0 + f * ku * cos(t), v0 + f * kv * sin(t), off))
            glow.append(g)
    return (verts, stitch(rings, segs)), glow


EAR_PROFILE = [(0.09, -0.08), (0.09, 0.003), (0.114, 0.003), (0.124, 0.006), (0.128, 0.014), (0.126, 0.022),
               (0.116, 0.028), (0.09, 0.033), (0.05, 0.036), (0.0, 0.037)]
ANTENNA_PROFILE = [(0.05, -0.012), (0.05, 0.004), (0.044, 0.016), (0.03, 0.025), (0.017, 0.03),
                   (0.012, 0.038), (0.012, 0.11), (0.0, 0.112)]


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
    low = {foot + t * (R["z"] - foot) for t in (0.86, 0.72, 0.58, 0.45, 0.33, 0.23, 0.14, 0.07, 0.025, 0.0)}
    zs = sorted({k[0] for k in keys} | marks | {z for z in low if all(abs(z - m) > 0.0025 for m in marks)}, reverse=True)
    verts, rings = [Vector((0, 0, L["top"] - h))], [[0]]
    c0 = None
    for z in zs:
        _, xc, yc, a, bf, bb = at(z)
        k = 0.965 if z > b1 else 1.0  # the ring: a band set in a little
        c = turn @ Vector((xc - L["x"], yc, 0))
        c0 = c if c0 is None else c0
        rings.append(list(range(len(verts), len(verts) + segs)))
        for i in range(segs):
            cs, sn = cos(2 * pi * i / segs), sin(2 * pi * i / segs)
            b = bf if sn < 0 else bb
            r = k * (abs(cs / a) ** L["p"] + abs(sn / b) ** L["p"]) ** (-1.0 / L["p"])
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
    radii = [(radius(s) * (0.96 if any(lo < s < hi for lo, hi in bands) else 1.0),) * 2 for s in st]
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


def hand_geo(inw):
    """A glove's hand, a loose half-shut fist, out of the cuff along the forearm (-Z): a small palm, three short
    thick fingers side by side (front to back), their knuckles out, their ends bent in to the leg, and the
    thumb along the front edge, pointing down with them. Its parts overlap: made one skin after (build).
    inw is +1 where the body is at the hand's +X."""
    a = inw
    verts, faces = [], []

    def put(geo):
        vs, fs = geo
        n0 = len(verts)
        verts.extend(Vector(v) * HAND for v in vs)
        faces.extend(tuple(i + n0 for i in f) for f in fs)

    put(blob(6, lambda d: sq2(d, 0.06, 0.064, 0.034, 2.2) + Vector((0.004 * a, 0.0, -0.018))))      # the wrist, in the cuff
    put(blob(4, lambda d: sq2(d, 0.022, 0.06, 0.022, 2.0) + Vector((-0.004 * a, 0.012, -0.106))))   # what the fingers shut on
    put(blob(6, lambda d: sq2(d, 0.052, 0.056, 0.066, 2.3) + Vector((0.014 * a, 0.006, -0.052))))   # the palm
    for y, dz, k in ((-0.027, 0.0, 1.0), (0.012, -0.004, 1.0), (0.051, 0.008, 0.95)):               # the fingers, puffed
        r, x2, z2, R = 0.0235 * k, -0.034, -0.105 + dz, 0.03
        line = [Vector((-0.014 * a, y, -0.035)), Vector((-0.036 * a, y, -0.07)), Vector((x2 * a, y, z2))]
        line += [Vector(((x2 + R * (1 - cos(radians(t)))) * a, y, z2 - R * sin(radians(t)))) for t in (30, 60, 90, 120, 150)]
        path = spline(line, 4)
        put(tube(path, [(r * (1 - 0.08 * i / (len(path) - 1)),) * 2 for i in range(len(path))], 12, ref=(0, 1, 0)))
    path = spline([Vector((0.024 * a, -0.03, -0.035)), Vector((0.032 * a, -0.052, -0.068)),        # the thumb
                   Vector((0.028 * a, -0.056, -0.106))], 5)
    put(tube(path, [(0.0235 - 0.002 * i / (len(path) - 1),) * 2 for i in range(len(path))], 12, ref=(1, 0, 0)))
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


def build():
    global ROBOT, STAGE
    wipe()
    sc = bpy.context.scene
    ROBOT = bpy.data.collections.new("Robot")
    ACC = bpy.data.collections.new("Accessories (later)")
    STAGE = bpy.data.collections.new("Stage")
    for c in (ROBOT, ACC, STAGE):
        sc.collection.children.link(c)
    ACC.hide_viewport = ACC.hide_render = True

    white = plastic("Body_White", PAL["white"], rough=0.3, coat=0.6)
    black = plastic("Joint_Black", PAL["black"], rough=0.45, coat=0.15)
    hand_m = plastic("Glove_Grey", PAL["glove"], rough=0.6, coat=0.0)  # satin, no mirror highlights
    sset(next(n for n in hand_m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), "Specular IOR Level", 0.3)
    sole_m = plastic("Sole_Dark", PAL["glove"], rough=0.6, coat=0.0)
    glass = plastic("Visor_Glass", PAL["visor"], rough=0.22, coat=0.12, coat_rough=0.15)
    sset(next(n for n in glass.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), "Specular IOR Level", 0.2)
    ball = plastic("Antenna_Ball", PAL["ball"], rough=0.22, coat=0.8)
    eye_m = eye_glow("Eye_Glow")

    root = empty("Robot", None, TR((0, 0, 0)), 0.3)
    torso = mesh_obj("Torso", torso_geo(), white, root, TR((0, 0, LEG["hip"])), subsurf=3)
    mesh_obj("Neck", lathe([(0.12, 0.777), (0.136, 0.792), (0.136, 0.864), (0.12, 0.879)], 32), black, torso,
             TR((0, 0, 0.822)), in_world=True, subsurf=1)

    # ---- head: turned a little to the one who looks
    HW = TR((0, 0, HEAD["neck"]), Matrix.Rotation(radians(HEAD["yaw"]), 4, "Z").to_quaternion())
    head = empty("Head", torso, HW, 0.12)
    hc = Vector((0, 0, HEAD["c"] - HEAD["neck"]))
    helmet = mesh_obj("Helmet", helmet_geo(), [], head, HW @ TR(hc))
    wheel = pinwheel("Helmet_Colours", helmet)
    helmet.data.materials.append(wheel)
    mesh_obj("Visor", visor_geo(), glass, head, HW @ TR(hc))
    for side, nm in ((1, "L"), (-1, "R")):
        geo, glow = eye_geo(side)
        eye = mesh_obj("Eye." + nm, geo, eye_m, head, HW @ TR(hc), subsurf=0)
        at = eye.data.attributes.new("glow", "FLOAT", "POINT")
        at.data.foreach_set("value", glow)
        # an ear: its dark neck in the shell, its cap out of it
        P, _ = head_wall(side * (pi / 2 - radians(EAR["fwd"])), EAR["z"])
        out = Vector((copysign(abs(P.x / HEAD["rx"]) ** (HEAD["p"] - 1) / HEAD["rx"], P.x),
                      copysign(abs(P.y / HEAD["ry"]) ** (HEAD["p"] - 1) / HEAD["ry"], P.y), 0)).normalized()
        fm = sum(([0 if i == 0 else 1] * 32 for i in range(len(EAR_PROFILE) - 1)), [])
        ear_m = helmet_plastic("Ear_Left" if side > 0 else "Ear_Right", PAL["blue" if side > 0 else "yellow"])
        mesh_obj("Ear." + nm, lathe(EAR_PROFILE, 32), [black, ear_m], head,
                 HW @ TR(hc + P - out * EAR.get("sink", 0.006),
                         Vector((0, 0, 1)).rotation_difference(out)), face_mats=fm)
    top = hc + Vector((0, 0, HEAD["zt"]))
    ant = mesh_obj("Antenna", lathe(ANTENNA_PROFILE, 20), black, head, HW @ TR(top))
    mesh_obj("Antenna.Ball", blob(6, lambda d: d * 0.054), ball, ant, HW @ TR(top + Vector((0, 0, 0.152))))

    # ---- arms and hands
    armL = arm_geo(1)
    for side, nm in ((1, "L"), (-1, "R")):
        geo, fm, S, W, u2 = armL  # the right arm: the left one's mirror image, point for point
        if side < 0:
            geo, S, W, u2 = mirrored(geo), mirror_x(S), mirror_x(W), mirror_x(u2)
        arm = mesh_obj("Arm." + nm, geo, [white, black], torso, TR(S), in_world=True, face_mats=fm)
        hand = mesh_obj("Hand." + nm, hand_geo(-side), hand_m, arm, TR(W, aim(u2, (-side * sin(radians(ARM["turn"])), -cos(radians(ARM["turn"])), 0))), subsurf=1)
        md = hand.modifiers.new("Remesh", "REMESH")  # the palm, the fingers and the thumb: one skin
        md.mode, md.voxel_size, md.use_smooth_shade = "VOXEL", 0.0028, True
        md = hand.modifiers.new("Smooth", "SMOOTH")  # ... its creases softened, the grooves left
        md.factor, md.iterations = 0.5, 8

    # ---- legs: the right one is the left one's mirror image, point for point
    legL, fm = leg_geo()
    for side, nm in ((1, "L"), (-1, "R")):
        turn = Matrix.Rotation(radians(side * LEG["splay"]), 4, "Z")
        mesh_obj("Leg." + nm, legL if side > 0 else mirrored(legL), [white, black, sole_m], torso,
                 TR((side * LEG["x"], 0, LEG["hip"]), turn.to_quaternion()), face_mats=fm)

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
    az = radians(CAM["az"])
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
def stage():
    sc = bpy.context.scene
    az, el = radians(CAM["az"]), radians(CAM["el"])
    down = Vector((0, 0, LEG["foot"]))  # the robot was set down by as much: what looks at it goes with it
    tgt = Vector(CAM["target"]) - down

    def at(a, e, d):
        return tgt + Vector((sin(a) * cos(e), -cos(a) * cos(e), sin(e))) * d

    cam = bpy.data.cameras.new("Camera")
    cam.lens, cam.clip_start, cam.clip_end = CAM["lens"], 0.1, 200
    ob = bpy.data.objects.new("Camera", cam)
    STAGE.objects.link(ob)
    ob.rotation_mode = "QUATERNION"
    ob.location = at(az, el, CAM["dist"] * CAM["lens"] / 85.0)
    ob.rotation_quaternion = (tgt - ob.location).to_track_quat("-Z", "Y")
    sc.camera = ob

    cd = bpy.data.cameras.new("Camera.Shot")  # the front view of the user's screenshot: a viewport's 50 mm, level
    cd.lens, cd.sensor_width, cd.clip_start, cd.clip_end = 50, 36, 0.1, 100
    shot = bpy.data.objects.new("Camera.Shot", cd)
    shot.location, shot.rotation_euler = Vector(SHOT["loc"]) - down, (radians(SHOT["pitch"]), 0, 0)
    cd.shift_x, cd.shift_y = SHOT["shift"]
    STAGE.objects.link(shot)
    for name, loc in (("Camera.Side", (6, 0, 0.8)), ("Camera.Front", (0, -6, 0.8))):  # strict views, no perspective
        c = bpy.data.cameras.new(name)
        try:
            c.type = "ORTHO"
        except TypeError as e:
            print("camera:", e)
        c.ortho_scale, c.clip_start, c.clip_end = 1.95, 0.1, 100
        o = bpy.data.objects.new(name, c)
        STAGE.objects.link(o)
        o.rotation_mode = "QUATERNION"
        o.location = Vector(loc) - down
        o.rotation_quaternion = (Vector((0, 0, 0.8)) - Vector(loc)).to_track_quat("-Z", "Y")

    def area(name, daz, de, d, size, power):
        L = bpy.data.lights.new(name, "AREA")
        L.energy, L.size = power, size
        o = bpy.data.objects.new(name, L)
        STAGE.objects.link(o)
        o.rotation_mode = "QUATERNION"
        o.location = at(az + radians(daz), radians(de), d)
        o.rotation_quaternion = (tgt - o.location).to_track_quat("-Z", "Y")

    area("Key", -38, 50, 4.0, 3.2, 200)
    area("Fill", 58, 14, 4.5, 4.0, 45)
    area("Rim", 168, 38, 4.0, 2.5, 110)

    w = sc.world or bpy.data.worlds.new("World")
    sc.world = w
    try:
        w.use_nodes = True
    except Exception:
        pass
    bg = next((n for n in w.node_tree.nodes if n.type == "BACKGROUND"), None)
    if bg:
        bg.inputs[0].default_value = (0.93, 0.95, 1.0, 1)
        bg.inputs[1].default_value = 0.36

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
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 800, 1200, 100


def render(path, res=(800, 1200), samples=None, cam=None):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = res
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
    return path
