"""The walk of the base robot: 8 frames, posed in the open Blender on the model scene.py builds.
Units: h (helmet height). A foot on the floor keeps to its point of it: from frame to frame it goes back by exactly the
way the robot goes on (STRIDE a cycle). The pictures are for a floor seen from 30 degrees up while the robot itself is
looked at nearly level (as the six pictures of 1_master are): see `way`.
In Blender: exec(compile(open(path).read(), path, "exec"), ns); ns["pose"](k), ns["rest"]()"""
import bpy, math, os, json, numpy as np
from mathutils import Vector, Matrix, Euler

A = .20              # a foot reaches so far before and behind the hips
STRIDE = 4 * A       # the way of a whole cycle (two steps), h
N = 8
LIFT = .052          # a foot's height on its way forward
RISE = .013          # the body goes up and down by so much
LEAN, SHIFT = 2.4, .016   # over the foot it stands on: degrees, h
TURN = 4.5           # hips to the leg going forward, the head stays looking ahead
ARM, ELBOW = 21., 9.
HEEL, TOE, HIP, ANKLE = .172, -.328, .400, .165
# the ways: a camera's azimuth and elevation (cameras.json; two of them mirrored), and where the robot truly goes, from the way to the camera
WAYS = {'front': 0, 'front-left': 45, 'left': 90, 'back-left': 135, 'back': 180, 'back-right': -135, 'right': -90, 'front-right': -45}
rad = math.radians
smooth = lambda x: x * x * (3 - 2 * x)
key = lambda p, ks: float(np.interp(p % 1, [k[0] for k in ks], [k[1] for k in ks]))


def foot(p):
    """A leg at its phase p (0: put down before the body, .5: leaves the floor behind it): forward, lift, pitch (+: heel up)"""
    p %= 1
    pitch = key(p, [(0, -13), (.125, 0), (.30, 0), (.375, 3), (.5, 13), (.625, 10), (.75, 1), (.875, -12), (1, -13)])
    if p <= .5:
        return A * (1 - 4 * p), 0., pitch
    q = (p - .5) * 2
    return -A * math.cos(math.pi * q), LIFT * math.sin(math.pi * q) ** 1.3, pitch


def rx(p, a, y, z):
    """turned round the x axis through y, z; a > 0: what is behind goes up"""
    c, s = math.cos(a), math.sin(a)
    q = p.copy()
    q[:, 1] = y + (p[:, 1] - y) * c - (p[:, 2] - z) * s
    q[:, 2] = z + (p[:, 1] - y) * s + (p[:, 2] - z) * c
    return q


# Poses held still, by name. drop, lean: the body goes down so much, leans back so many degrees; foot: forward, up, pitch
# (-: toes up), how far apart the feet go; arm, elbow, turn, palm: of the left and the right, forward and up; inward; the hand
# turned palm down; the head's nod.
POSES = {
    'sit': dict(drop=.07, lean=0, foot=(.30, 0., -6), apart=.02, arm=(30, 30), elbow=(46, 46), turn=(10, 10), palm=(58, 58), nod=5),
    'sofa': dict(drop=.25, lean=4, foot=(.44, .02, -34), apart=.05, arm=(24, 24), elbow=(26, 26), turn=(6, 6), palm=(50, 50), nod=-1, lap=.36),
    'coffee': dict(drop=0, lean=0, foot=(0., 0., 0.), apart=0, arm=(0, 30), elbow=(0, 72), turn=(0, 10), palm=(0, 0), nod=0),
}


def leg_map(side, ph, body, way, still=None):
    """body: the hips' matrix now against the rest; way: (crab, drop) of the picture's direction; still: foot of a POSE"""
    f, up, pitch = still or (foot(ph + (0 if side > 0 else .5)) if ph is not None else (0., 0., 0.))
    crab, drop = way
    go = np.array([f * math.sin(crab), -f * math.cos(crab), up - drop * f])
    a = rad(pitch)
    R = np.array(body.to_3x3())
    t = np.array(body.translation)
    piv = TOE if a > 0 else HEEL
    ft = lambda p: rx(p, a, piv, 0.) + go
    hip0, ank0 = np.array([[.232 * side, -.037, HIP]]), np.array([[.262 * side, -.030, ANKLE]])
    hip, ank = hip0 @ R.T + t, ft(ank0)
    # the shin: from the hip to the ankle, whatever its length is now
    ax0, ax1 = (ank0 - hip0)[0], (ank - hip)[0]
    k = np.linalg.norm(ax1) / np.linalg.norm(ax0)
    q = np.array(Vector(ax0).rotation_difference(Vector(ax1)).to_matrix())
    u0 = ax0 / np.linalg.norm(ax0)

    def shin(p):
        d = p - hip0
        along = (d @ u0)[:, None] * u0
        return (d + along * (k - 1)) @ q.T + hip

    def m(p):
        z = p[:, 2:3]
        a, b, c, d, e, g, h, hold = *W['boot'], *W['toe'], *W['top']
        fr = smooth(np.clip((c - p[:, 1:2]) / d, 0, 1))     # the toe goes with the sole, all of it
        wf = 1 - smooth(np.clip((z - a - e * fr) / (b - a), 0, 1))   # the boot
        wt = hold * smooth(np.clip((z - g) / (h - g), 0, 1)) * (1 - wf)        # the top, held by the hips
        return ft(p) * wf + (p @ R.T + t) * wt + shin(p) * (1 - wf - wt)
    return m


REST = {}
FOLD = []
W = dict(boot=(.04, .42), toe=(-.20, .14, .05), top=(.28, .44, .4))   # where the leg goes with the sole, with the hips


def rest_of(o):
    if o.name not in REST or REST[o.name][0] != len(o.data.vertices):
        me = o.data
        v = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get('co', v)
        n = np.empty(len(me.loops) * 3, np.float32)
        me.corner_normals.foreach_get('vector', n)
        li = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get('vertex_index', li)
        vn = np.zeros((len(me.vertices), 3))
        vn[li] = n.reshape(-1, 3)
        REST[o.name] = (len(me.vertices), v.reshape(-1, 3).astype(float), vn, o.matrix_world.copy())
    return REST[o.name]


def start():
    """Call once on the model as built, standing"""
    REST.clear()
    bpy.context.view_layer.update()
    for o in bpy.data.collections['Robot'].objects:
        rest_of(o)
        o['loc0'] = tuple(o.location)


def pose(k=None, way=(0., 0.)):
    """frame k of N (None: standing; a name: one of POSES); way: see leg_map, (0, 0): as it is on a real floor"""
    O = bpy.data.collections['Robot'].objects
    if 'mug' in globals():
        mug(k == 'coffee')
    S = POSES.get(k) if isinstance(k, str) else None
    if S:
        return still(O, S)
    ph = None if k is None else k / N
    w = 0 if ph is None else 1
    c, s = (math.cos(2 * math.pi * ph), math.sin(2 * math.pi * ph)) if w else (0, 0)
    c2 = math.cos(4 * math.pi * ph) if w else 0

    def put(n, rot, loc=(0, 0, 0)):
        o = O[n]
        o.location = Vector(o['loc0']) + Vector(loc)
        o.rotation_euler = Euler([rad(r) for r in rot])
    # leg L (+x) is put down before the body at 0, stands under it at .25
    put('Torso', (1.2 * w, LEAN * s, -TURN * c), (SHIFT * s, 0, (-RISE * c2 - RISE * .55) * w))
    put('Head', (-1.2 * w + .8 * c2, -LEAN * .75 * s, TURN * c))
    put('Antenna', (1.8 * math.cos(4 * math.pi * (ph or 0) - 1.2) * w, -2.2 * math.sin(2 * math.pi * (ph or 0) - .7) * w, 0))
    for n, q in (('L', 1), ('R', -1)):
        sw = ARM * c * q                      # against the leg of the same side; + back
        put('UpperArm.' + n, (sw - 3 * w, -2.0 * q * w, 0))
        put('Forearm.' + n, (-ELBOW * (.5 - .5 * c * q) * w, 0, 0))
    legs(O, ph, way, w)


def still(O, S):
    def put(n, rot, loc=(0, 0, 0)):
        O[n].location = Vector(O[n]['loc0']) + Vector(loc)
        O[n].rotation_euler = Euler([rad(r) for r in rot])
    put('Torso', (-S['lean'], 0, 0), (0, 0, -S['drop']))
    put('Head', (S['lean'] + S['nod'], 0, 0))
    put('Antenna', (0, 0, 0))
    for n, q, i in (('L', 1, 0), ('R', -1, 1)):
        put('UpperArm.' + n, (-S['arm'][i], 0, -q * S['turn'][i]))
        f = O['Forearm.' + n]
        put(f.name, (0, 0, 0))
        f.rotation_euler = (Matrix.Rotation(rad(-q * S['turn'][i]), 3, 'Z') @ Matrix.Rotation(rad(-S['elbow'][i]), 3, 'X') @ Matrix.Rotation(rad(-q * S['palm'][i]), 3, 'Z')).to_euler()
    legs(O, 0, (0., 0.), 1, S)


def legs(O, ph, way, w, S=None):
    bpy.context.view_layer.update()
    T = O['Torso'].matrix_world @ REST['Torso'][3].inverted()
    M_ = {}
    for n, q in (('L', 1), ('R', -1)):
        m0 = leg_map(q, ph, T, way, S and S['foot'])
        M_[q] = (lambda p, q=q, m0=m0: m0(p) + np.array([q * S['apart'], 0, 0]) * (1 - smooth(np.clip((p[:, 2:3] - .1) / .35, 0, 1)))) if S else m0
    # what is worn on the legs goes as they do (dress.py put_on); in trousers the leg itself is drawn in under them, or
    # sitting, where the hips fold, it would come through the cloth
    top = bpy.data.collections.get('Accessories')
    hid = next((tuple(C['tuck']) for C in (top.children if top else ()) for o in C.objects if o.get('bend') in ('Pants', 'Skirt') and not o.hide_render), None)
    for n, q in (('L', 1), ('R', -1)):
        bend(O['Leg.' + n], (lambda p, m=M_[q], q=q: m(tuck(p, q, *hid))) if hid else M_[q], w or hid is not None, None if hid else (n, ph))
    if top:
        R, t = np.array(T.to_3x3()), np.array(T.translation)
        for C in top.children:
            for o in C.objects:
                k = o.get('bend')
                if k and not o.hide_render:
                    bend(o, pants_map(M_, R, t) if k == 'Pants' else skirt_map(M_, R, t, S.get('lap', 1.) if S else 1.) if k == 'Skirt' else M_[1 if k == 'Leg.L' else -1], w)
    bpy.context.view_layer.update()


def tuck(p, q, hem=.125, toe=.118):
    x, y, z = p.T
    in_ = .05 * smooth(np.clip((z - hem - toe * smooth(np.clip((-.105 - y) / .115, 0, 1))) / .06, 0, 1))
    top = smooth(np.clip((z - .32) / .08, 0, 1))      # (and the black ring it stands in)
    d = np.stack([q * .25 - x, -.03 - y, 0 * x], 1)
    n = np.maximum(np.linalg.norm(d, axis=1), 1e-6)
    r = p + d / n[:, None] * np.minimum(in_ + .05 * top, .8 * n)[:, None]
    r[:, 2] -= .06 * top
    return r


def pants_map(M_, R, t):
    """trousers: with the hips at the top and between the legs, below with each leg"""
    def m(p):
        x, z = p[:, 0:1], p[:, 2:3]
        side = smooth(np.clip(x / .10 + .5, 0, 1))
        near = smooth(np.clip((.17 - np.abs(x)) / .12, 0, 1))      # (between the legs the hips hold it further down)
        top = smooth(np.clip((z - (.31 - .03 * near)) / (.19 - .09 * near), 0, 1))
        return out_of_hips(p, (p @ R.T + t) * top + (M_[1](p) * side + M_[-1](p) * (1 - side)) * (1 - top), R, t)
    return m


def skirt_map(M_, R, t, lap=1.):
    """a skirt: hangs from the hips, its hem drawn along by both legs, by each on its own side; lap: how much of their way,
    on a sofa, where they are put out before it and it stays on the lap"""
    def m(p):
        x, z = p[:, 0:1], p[:, 2:3]
        side = smooth(np.clip(x / .36 + .5, 0, 1))
        top = smooth(np.clip((z - .20) / .32, 0, 1))
        return out_of_hips(p, (p @ R.T + t) * top + ((M_[1](p) * side + M_[-1](p) * (1 - side)) * lap + (p @ R.T + t) * (1 - lap)) * (1 - top), R, t)
    return m


HIPS = []


def out_of_hips(p, r, R, t):
    """the cloth where a leg going forward or back, or folded, presses it into the hips: laid on them again (what was
    outside of them at rest stays outside, the nearer the closer, in the same order)"""
    if not HIPS:
        import sys
        sys.path.insert(0, TOOLS)
        from geo import Polar, P
        HIPS.append(Polar(P['torso_front'], P['torso_side'], P['torso_z'], P['torso_y'], P['torso_n']).f)
    f, q = HIPS[0], (r - t) @ R
    was = smooth(np.clip((f(p) - .004) / .008, 0, 1))      # (what lies inside at rest, the cloth's own closed top, stays in)
    now = f(q)
    want = np.where(now < .022, .022 - (.022 - now) * .22, now)
    e = 1e-4
    g = np.stack([(f(q + e * d) - f(q - e * d)) / (2 * e) for d in np.eye(3)], -1)
    return (q + g / np.maximum((g * g).sum(-1, keepdims=True), .2) * ((want - now) * was)[:, None]) @ R.T + t


def bend(o, m, w, tell=None):
    """the mesh as m moves its points from where they are at rest (w 0: as it is)"""
    _, v, vn, M = rest_of(o)
    p = v + np.array(M.translation)
    r = m(p) if w else p
    if w:
        e = 1e-4
        J = np.stack([(m(p + e * d) - r) / e for d in np.eye(3)], -1)   # d r / d p
        if tell:
            FOLD.append((float(np.linalg.det(J).min()), *tell))      # (below 0: the leg is folded there)
        nn = np.linalg.solve(np.swapaxes(J, 1, 2), vn[..., None])[..., 0]
        nn /= np.linalg.norm(nn, axis=1, keepdims=True) * np.where(np.linalg.det(J) < 0, -1, 1)[:, None]      # (a lace pressed flat and past it: as its faces lie then)
    else:
        nn = vn
    Mi = np.array(o.matrix_world.inverted())
    me = o.data
    if w and o.get('bend') in ('Pants', 'Skirt'):      # (sitting, the cloth is folded at the hips: its normals as it lies)
        me.vertices.foreach_set('co', r.astype(np.float32).ravel())
        me.update()
        vn = np.empty(len(r) * 3, np.float32)
        me.vertices.foreach_get('normal', vn)
        me.normals_split_custom_set([(0, 0, 0)] * len(me.loops))
        me.vertices.foreach_get('normal', vn)
        nn = vn.reshape(-1, 3).astype(float)
    me.vertices.foreach_set('co', (r @ Mi[:3, :3].T + Mi[:3, 3]).astype(np.float32).ravel())
    me.update()
    me.normals_split_custom_set_from_vertices((nn @ Mi[:3, :3].T).tolist())


def folds(way=(0., 0.), step=7):
    """the smallest volume change anywhere in a leg, over the frames (1: none, 0: flat, below 0: folded); quick, nothing drawn"""
    v = (rest_of(bpy.data.objects['Leg.L'])[1] + np.array(REST['Leg.L'][3].translation))[::step]
    lo = []
    for k in range(N):
        a = 2 * math.pi * k / N
        c, s, c2 = math.cos(a), math.sin(a), math.cos(2 * a)
        B = Euler([rad(1.2), rad(LEAN * s), rad(-TURN * c)]).to_matrix()
        o = Vector((0, -.037, .47))
        T = Matrix.Translation(o + Vector((SHIFT * s, 0, -RISE * c2 - RISE * .55))) @ B.to_4x4() @ Matrix.Translation(-o)
        m = leg_map(1, k / N, T, way)
        r = m(v)
        J = np.stack([(m(v + 1e-4 * d) - r) / 1e-4 for d in np.eye(3)], -1)
        lo.append(round(float(np.linalg.det(J).min()), 2))
    return lo


def rest():
    pose(None)


def mug(on):
    """The cup held in the pose with it, part of the robot's own picture: made once, upright, at the right hand's fingers"""
    o = bpy.data.objects.get('Mug')
    if o is None:
        if not on:
            return
        me = bpy.data.meshes.new('Mug')
        prof = [(0, 0), (.088, 0), (.103, .006), (.108, .020), (.113, .205), (.111, .213), (.104, .213), (.100, .205), (.094, .030), (.080, .022), (0, .020)]
        n, V, F = 64, [], []
        for x, z in prof:
            V += [(x * math.cos(2 * math.pi * i / n), x * math.sin(2 * math.pi * i / n), z - .105) for i in range(n)]
        for a in range(len(prof) - 1):
            F += [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for i in range(n)]
        b, m, t = len(V), 40, 16      # the handle: a tube along an arc, its ends in the wall
        for i in range(m + 1):
            u = math.pi * (i / m) - math.pi / 2
            cx, cz = .100 + .078 * math.cos(u), .066 * math.sin(u)
            for j in range(t):
                w_ = 2 * math.pi * j / t
                q = .0165 * math.cos(w_)
                V.append((cx + q * math.cos(u), .0165 * math.sin(w_), cz + q * math.sin(u)))
        for i in range(m):
            F += [(b + i * t + j, b + (i + 1) * t + j, b + (i + 1) * t + (j + 1) % t, b + i * t + (j + 1) % t) for j in range(t)]
        me.from_pydata(V, [], F)
        me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
        me.materials.append(principled('Mug', lin(240, 240, 241), .32, .2, .5)[0])
        me.update()
        o = bpy.data.objects.new('Mug', me)
        bpy.context.scene.collection.objects.link(o)
    o.hide_render = o.hide_viewport = not on
    if on:
        o.location, o.rotation_euler, o.scale = MUG, Euler([0, 0, rad(MUG_TURN)]), (1.22,) * 3


MUG, MUG_TURN = (-.50, -.44, .82), 205


def cameras():
    return json.load(open(os.path.join(TOOLS, 'cameras.json')))


def way(d):
    """(crab, drop) for a direction's picture. The site's floor is seen from 30 degrees up, this camera looks nearly level
    and not quite along the eight ways: a foot is moved so that on the screen it goes as a point of that floor goes."""
    C = cameras()
    v = {'back-left': 'back-right', 'front-right': 'front-left'}.get(d, d)
    az, el = C[v]['az'] * (-1 if v != d else 1), C[v]['el']
    f = WAYS[d]
    crab = (az - f + 180) % 360 - 180
    return rad(crab), FLOOR * (.5 - math.sin(rad(el))) * math.cos(rad(f))


FLOOR = .85   # how much of the floor's slope the feet follow: all of it would all but fold the leg behind (folds)


# ---------- checks ----------
def world(o):
    me = o.data
    v = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get('co', v)
    M = np.array(o.matrix_world)
    return v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]


def check(ways=(None,), hits=True):
    """Of every frame: how far the lowest point of the foot on the floor is from it, how far a planted foot slides from
    frame to frame against the way gone, and which parts cut into each other that do not at rest."""
    from mathutils.bvhtree import BVHTree
    O = bpy.data.collections['Robot'].objects
    out = []
    groups = {'body': ['Torso'], 'head': ['Head', 'Visor', 'Ears'], 'armL': ['UpperArm.L'], 'armR': ['UpperArm.R'],
              'handL': ['Forearm.L'], 'handR': ['Forearm.R'], 'legL': ['Leg.L'], 'legR': ['Leg.R']}
    pairs = [('handL', 'body'), ('handR', 'body'), ('handL', 'legL'), ('handR', 'legR'), ('handL', 'head'), ('handR', 'head'),
             ('legL', 'legR'), ('armL', 'head'), ('armR', 'head'), ('armL', 'body'), ('armR', 'body')]
    polys = {n: [tuple(p.vertices) for p in o.data.polygons] for n, o in O.items()} if hits else {}
    joint = {n: {i for i, p in enumerate(O[n].data.polygons) if O[n].data.materials[p.material_index].name.startswith('Black')} for n in ('UpperArm.L', 'UpperArm.R')} if hits else {}

    def cuts():
        T = {}
        for g, ns_ in groups.items():
            T[g] = []
            for n in ns_:
                f = polys[n]
                if n in joint:      # (the shoulder's joint is in the body as it should be: the white of the arm only)
                    f = [q for i, q in enumerate(f) if i not in joint[n]]
                T[g].append(BVHTree.FromPolygons(world(O[n]).tolist(), f))
        return {f'{a}-{b}': n for a, b in pairs if (n := sum(len(x.overlap(y)) for x in T[a] for y in T[b]))}
    pose(None)
    base = cuts() if hits else {}
    out.append(('rest', base))
    for d in ways:
        w = way(d) if d else (0., 0.)
        # sole points kept from frame to frame: heel, middle and toe of each foot
        ref = {}
        for n, q in (('L', 1), ('R', -1)):
            v = rest_of(O['Leg.' + n])[1] + np.array(REST['Leg.' + n][3].translation)
            ref[n] = np.where(v[:, 2] < .004)[0]
        prev, floor, slide, bad = {}, [], [], {}
        for k in list(range(N)) + [0]:
            pose(k, w)
            for n, off in (('L', 0), ('R', .5)):
                p = (k / N + off) % 1
                f, up, _ = foot(p)
                v = world(O['Leg.' + n])
                lo = v[:, 2].min() + w[1] * f      # against the floor as that direction's picture has it
                if p <= .5:
                    floor.append(lo)
                else:
                    floor.append(min(lo, 0))
                s = v[ref[n]].copy()
                s[:, 2] += w[1] * f
                touch = s[:, 2] < .003
                if n in prev and p <= .5 and prev[n][2] < p:
                    both = touch & prev[n][1]
                    if both.any():
                        go = np.array([math.sin(w[0]), -math.cos(w[0])]) * STRIDE / N
                        slide.append(np.abs((s - prev[n][0])[both][:, :2] + go).max())
                prev[n] = (s, touch, p)
            if hits and k is not None:
                c = {a: b for a, b in cuts().items() if a not in base}
                if c:
                    bad[k] = c
        out.append((d or 'floor', dict(floor=(round(min(floor), 4), round(max(floor), 4)), slide=(len(slide), round(max(slide), 5) if slide else None), cuts=bad)))
    pose(None)
    return out


# ---------- the pictures ----------
PXH = 181.3          # pixels to h, as 1_master's front
BOX = (400, 560)     # the picture before it is cut, its middle on (0, 0, 1.1)
SPOT = (0., -.03, 0.)  # the robot's point on the floor


def look(d):
    C = cameras()
    v = {'back-left': 'back-right', 'front-right': 'front-left'}.get(d, d)
    return C[v]['az'] * (-1 if v != d else 1), C[v]['el']


def frames(tag, dirs=tuple(WAYS), ks=(None, *range(N)), up=2, samples=64):
    """renders/<tag>/<direction>_<stand|0..7>.png, `up` times the site's size; returns where SPOT is in each (site pixels)"""
    from bpy_extras.object_utils import world_to_camera_view
    os.makedirs(os.path.join(ROOT, 'renders', tag), exist_ok=True)
    kept = os.path.join(ROOT, 'renders', tag, 'at.json')
    at = json.load(open(kept)) if os.path.exists(kept) else {}
    for d in dirs:
        az, el = look(d)
        for k in ks:
            pose(k, way(d) if isinstance(k, int) else (0., 0.))
            shoot(os.path.join(ROOT, 'renders', tag, f"{d}_{'stand' if k is None else k}.png"), samples, az=az, el=el, box=((0, 0, 1.1), BOX[1] / PXH, BOX[0] * up, BOX[1] * up))
        q = world_to_camera_view(bpy.context.scene, bpy.context.scene.camera, Vector(SPOT))
        at[d] = (q.x * BOX[0], (1 - q.y) * BOX[1])
    json.dump(at, open(kept, 'w'), indent=1)
    pose(None)
    return at
