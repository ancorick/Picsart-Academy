"""Tripo step 2-4: the torso rebuilt from Tripo's own profile, the lower body (+X half of Tripo: hips, legs,
boots) and the lowered arm made one symmetric skin (mirror, voxel remesh, smoothing); the neck ring.

Run inside Blender with parts.py and arm.py in the same namespace.
"""
import math
import bpy
import bmesh
import numpy as np
from mathutils import Vector, Matrix

# Tripo.Work's torso, measured (see the session table): half-width at the side (both sides averaged: Tripo's
# torso stands 1.2 cm off to -X), back and front depth. The front above z 0.44 is behind the board: 0.955 of the back
# as below it. Above z 0.60 the scarf hides it: a soft dome to the neck.
PROFILE = [  # z, side, back, front
    (0.26, 0.150, 0.120, 0.110),  # z < 0.36: kept a little inside Tripo's hips (they are the skin there)
    (0.28, 0.210, 0.180, 0.170),
    (0.30, 0.228, 0.205, 0.195),
    (0.32, 0.235, 0.226, 0.212),
    (0.34, 0.240, 0.243, 0.224),
    (0.36, 0.2525, 0.257, 0.241),
    (0.38, 0.259, 0.266, 0.251),
    (0.40, 0.2655, 0.272, 0.258),
    (0.42, 0.270, 0.277, 0.265),
    (0.44, 0.275, 0.280, 0.268),
    (0.46, 0.2795, 0.283, 0.270),
    (0.48, 0.2835, 0.285, 0.272),
    (0.50, 0.2865, 0.286, 0.273),
    (0.52, 0.289, 0.286, 0.273),
    (0.56, 0.290, 0.285, 0.272),
    (0.60, 0.288, 0.281, 0.268),
]
DOME = dict(z0=0.60, top=0.815, neck=0.13, n=2.2)
NECK = dict(r=0.135, z0=0.76, z1=0.885, round=0.025)


def pchip(xs, ys, x):
    """Monotone cubic through the points (no overshoot)."""
    xs, ys = np.asarray(xs, float), np.asarray(ys, float)
    h = np.diff(xs)
    d = np.diff(ys) / h
    m = np.zeros_like(ys)
    for i in range(1, len(ys) - 1):
        if d[i - 1] * d[i] > 0:
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    m[0], m[-1] = d[0], d[-1]
    x = np.asarray(x, float)
    i = np.clip(np.searchsorted(xs, x) - 1, 0, len(xs) - 2)
    t = (x - xs[i]) / h[i]
    h00, h10, h01, h11 = 2 * t**3 - 3 * t**2 + 1, t**3 - 2 * t**2 + t, -2 * t**3 + 3 * t**2, t**3 - t**2
    return h00 * ys[i] + h10 * h[i] * m[i] + h01 * ys[i + 1] + h11 * h[i] * m[i + 1]


# One smooth curve per direction (the measured table above has 2-3 mm of noise, enough for bands in the shading):
# below zc a half ellipse that fits Tripo's torso from z 0.30 to 0.44 within ~0.5 cm, above it a superellipse
# down to the neck (its top, under the neck ring, at zc + cu).
SHAPE = dict(zc=0.51, cl=0.324, cu=0.343, n_up=2.6, side=0.290, back=0.286, front=0.273)


def radii(z):
    """side, back, front half-sizes at height z."""
    S = SHAPE
    if z <= S["zc"]:
        u = min(1.0, (S["zc"] - z) / S["cl"])
        k = math.sqrt(max(0.0, 1 - u * u))
    else:
        u = min(1.0, (z - S["zc"]) / S["cu"])
        k = max(0.0, 1 - u ** S["n_up"]) ** (1 / S["n_up"])
    return [S[d] * k for d in ("side", "back", "front")]


def torso_mesh(name="P.Torso", segs=96, rings=90):
    S = SHAPE
    z0, z1 = S["zc"] - S["cl"], S["zc"] + S["cu"]
    zs = []
    for i in range(1, rings):  # denser near both poles (cosine spacing)
        t = i / rings
        zs.append(z0 + (z1 - z0) * 0.5 * (1 - math.cos(math.pi * t)))
    ring_pts = []
    for z in zs:
        s_, b, f = radii(z)
        ring = []
        for j in range(segs):
            a = 2 * math.pi * j / segs
            x, y = math.sin(a), -math.cos(a)  # a=0: the front (-Y)
            ring.append((s_ * x, (f if y < 0 else b) * y, z))
        ring_pts.append(ring)
    verts = [(0, 0, z0)] + [p for r in ring_pts for p in r] + [(0, 0, z1)]
    faces = []
    n = segs
    for j in range(n):
        faces.append((0, 1 + (j + 1) % n, 1 + j))
    for i in range(len(ring_pts) - 1):
        a0 = 1 + i * n
        a1 = a0 + n
        for j in range(n):
            faces.append((a0 + j, a0 + (j + 1) % n, a1 + (j + 1) % n, a1 + j))
    last = 1 + (len(ring_pts) - 1) * n
    top = len(verts) - 1
    for j in range(n):
        faces.append((last + j, last + (j + 1) % n, top))
    return new_obj(name, verts, faces)


def neck_mesh(name="P.Neck", segs=64):
    """A short dark ring: a cylinder with rounded ends, from inside the torso's top into the helmet."""
    r, z0, z1, rr = NECK["r"], NECK["z0"], NECK["z1"], NECK["round"]
    prof = [(0.0, z0)]
    for i in range(9):
        a = 0.5 * math.pi * i / 8
        prof.append((r - rr + rr * math.sin(a), z0 + rr - rr * math.cos(a)))
    for i in range(9):
        a = 0.5 * math.pi * i / 8
        prof.append((r - rr + rr * math.cos(a), z1 - rr + rr * math.sin(a)))
    prof.append((0.0, z1))
    verts, faces = [], []
    for (pr, pz) in prof:
        for j in range(segs):
            a = 2 * math.pi * j / segs
            verts.append((pr * math.sin(a), -pr * math.cos(a), pz))
    for i in range(len(prof) - 1):
        for j in range(segs):
            a0, a1 = i * segs, (i + 1) * segs
            faces.append((a0 + j, a0 + (j + 1) % segs, a1 + (j + 1) % segs, a1 + j))
    o = new_obj(name, verts, faces)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(o.data)
    bm.free()
    return o


def new_obj(name, verts, faces, coll="Tripo parts"):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.get(name)
    if o is None:
        o = bpy.data.objects.new(name, me)
        bpy.data.collections[coll].objects.link(o)
    else:
        old = o.data
        o.data = me
        if old.users == 0:
            bpy.data.meshes.remove(old)
    o.matrix_world = Matrix.Identity(4)
    return o


def lower_half(ns, z_cut=0.33, sole_cut=0.035):
    """Tripo's hips, legs and boots: the +X half, cut at z_cut, holes closed."""
    src = bpy.data.objects["P.TorsoLegs"]
    o = bpy.data.objects.get("P.LowerHalf")
    me = src.data.copy()
    me.name = "P.LowerHalf"
    if o is None:
        o = bpy.data.objects.new("P.LowerHalf", me)
        bpy.data.collections["Tripo parts"].objects.link(o)
    else:
        o.data = me
    o.matrix_world = Matrix.Identity(4)
    ns["bisect"](o, (0, 0, z_cut), (0, 0, 1), clear_outer=True, fill=True)
    ns["bisect"](o, (0, 0, 0), (1, 0, 0), clear_inner=True)
    sizes = ns["largest_islands"](o, keep=1)
    V = ns_verts(o)
    ring = V[(np.abs(V[:, 2] - (sole_cut + 0.01)) < 0.006) & (V[:, 0] > 0.02)]
    ns["bisect"](o, (0, 0, sole_cut), (0, 0, 1), clear_inner=True, fill=True)  # Tripo's sole plate (with its gap) off
    sole = sole_mesh(ring[:, :2], top=sole_cut + 0.025)
    return o, sizes, sole


def sole_mesh(pts, top, fillet=0.015, segs=96, name="P.SoleL"):
    """A clean sole under the boot: the boot's outline just above the cut (as a smooth radial function about
    its centre), from the floor up to `top`, its lower edge rounded (radius `fillet`)."""
    c = pts.mean(0)
    ang = np.arctan2(pts[:, 1] - c[1], pts[:, 0] - c[0])
    rad = np.hypot(pts[:, 0] - c[0], pts[:, 1] - c[1])
    A = np.linspace(-math.pi, math.pi, segs, endpoint=False)
    R = np.zeros(segs)
    for k, a in enumerate(A):  # the outline: the farthest points in each direction
        d = np.abs((ang - a + math.pi) % (2 * math.pi) - math.pi)
        m = d < (math.pi / segs) * 3
        R[k] = rad[m].max() if m.any() else np.nan
    ok = ~np.isnan(R)
    R = np.interp(A, A[ok], R[ok], period=2 * math.pi)
    for _ in range(3):  # smoothed round the outline (circular)
        R = 0.25 * np.roll(R, 1) + 0.5 * R + 0.25 * np.roll(R, -1)
    zs = [fillet - fillet * math.cos(0.5 * math.pi * i / 8) for i in range(9)] + [top]
    ins = [fillet - fillet * math.sin(0.5 * math.pi * i / 8) for i in range(9)] + [0.0]
    verts = [(float(c[0]), float(c[1]), 0.0)]
    for z, d in zip(zs, ins):
        for k, a in enumerate(A):
            r = R[k] - d
            verts.append((float(c[0] + r * math.cos(a)), float(c[1] + r * math.sin(a)), float(z)))
    verts.append((float(c[0]), float(c[1]), float(top)))
    faces = []
    n = segs
    for k in range(n):
        faces.append((0, 1 + k, 1 + (k + 1) % n))
    for i in range(len(zs) - 1):
        a0, a1 = 1 + i * n, 1 + (i + 1) * n
        for k in range(n):
            faces.append((a0 + k, a1 + k, a1 + (k + 1) % n, a0 + (k + 1) % n))
    last, tp = 1 + (len(zs) - 1) * n, len(verts) - 1
    for k in range(n):
        faces.append((last + k, tp, last + (k + 1) % n))
    o = new_obj(name, verts, faces)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(o.data)
    bm.free()
    return o


def apply_mods(o):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev)
    old = o.data
    o.modifiers.clear()
    o.data = me
    if old.users == 0:
        bpy.data.meshes.remove(old)


def joined(name, objs):
    """A new object: the meshes of objs (world coordinates) in one."""
    bm = bmesh.new()
    for ob in objs:
        me = ob.data.copy()
        me.transform(ob.matrix_world)
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.get(name)
    if o is None:
        o = bpy.data.objects.new(name, me)
        bpy.data.collections["Tripo parts"].objects.link(o)
    else:
        old = o.data
        o.data = me
        if old.users == 0:
            bpy.data.meshes.remove(old)
    o.matrix_world = Matrix.Identity(4)
    return o


def mirror_x(o, merge=0.0005):
    """Keep x >= 0 and mirror it: exact symmetry."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0),
                           plane_no=(1, 0, 0), dist=1e-6, clear_inner=True)
    for v in bm.verts:
        if abs(v.co.x) < 1e-4:
            v.co.x = 0.0
    bm.to_mesh(o.data)
    bm.free()
    md = o.modifiers.new("Mirror", "MIRROR")
    md.use_axis = (True, False, False)
    md.use_clip = True
    md.use_mirror_merge = True
    md.merge_threshold = merge
    apply_mods(o)


def skin(o, voxel=0.0045, smooth=(0.6, 12), lap=None):
    """One closed skin: voxel remesh, then smoothing (plain or Laplacian keeping the volume)."""
    md = o.modifiers.new("Remesh", "REMESH")
    md.mode, md.voxel_size, md.use_smooth_shade = "VOXEL", voxel, True
    md.adaptivity = 0.0
    if smooth:
        sm = o.modifiers.new("Smooth", "SMOOTH")
        sm.factor, sm.iterations = smooth[0], int(smooth[1])
    if lap:
        lp = o.modifiers.new("Laplacian", "LAPLACIANSMOOTH")
        lp.lambda_factor, lp.iterations, lp.use_volume_preserve = lap[0], int(lap[1]), True
    apply_mods(o)


def build_body(ns, voxel=0.0045, smooth=(0.6, 12), lap=None):
    t = torso_mesh()
    lo, sizes, sole = lower_half(ns)
    arm = bpy.data.objects["P.ArmL"]
    b = joined("T.Body", [t, lo, sole, arm])
    mirror_x(b)
    skin(b, voxel=voxel, smooth=smooth, lap=lap)
    mirror_x(b)  # the remesh's grid is not centred on x = 0: symmetric again
    for o in (t, lo, sole):
        o.hide_set(True)
    return b


ANT_BASE = (0.205, -0.02)  # Tripo's antenna: its stem at this x, y, leaning out, the ball 5 cm further out


def build_head_a(ns, voxel=0.003, smooth=(0.5, 6), lap=None):
    """Variant A: Tripo's head, its antenna taken off (it stands off-centre, leaning), its +X half mirrored,
    the bottom closed, one skin, smoothed. The antenna: v23's, at the top's centre (antenna_on)."""
    src = bpy.data.objects["P.HeadA"]
    b = joined("T.HeadA", [src])
    bm = bmesh.new()
    bm.from_mesh(b.data)
    kill = [v for v in bm.verts if v.co.z > 1.468 or
            (v.co.z > 1.40 and math.hypot(v.co.x - ANT_BASE[0], v.co.y - ANT_BASE[1]) < 0.055)]
    bmesh.ops.delete(bm, geom=kill, context="VERTS")
    bnd = [e for e in bm.edges if e.is_boundary]
    bmesh.ops.holes_fill(bm, edges=bnd, sides=100000)
    bm.to_mesh(b.data)
    bm.free()
    ns["largest_islands"](b, keep=1)
    mirror_x(b)
    skin(b, voxel=voxel, smooth=smooth, lap=lap)
    mirror_x(b)
    src.hide_set(True)
    return b


def antenna_on(head, tag):
    """Copies of v23's antenna and its ball, standing on the head's top at x = 0, y as in v23 relative to the
    helmet's top."""
    V = ns_verts(head)
    near = V[np.hypot(V[:, 0], V[:, 1] - 0.0) < 0.02]
    top = Vector((0.0, 0.0, float(near[:, 2].max())))
    hel = bpy.data.objects["Helmet"]
    H = np.array([hel.matrix_world @ v.co for v in hel.data.vertices])
    h_near = H[np.hypot(H[:, 0], H[:, 1]) < 0.06]
    top23 = Vector((0.0, 0.0, float(h_near[:, 2].max())))
    out = []
    ref = bpy.data.collections["v23 reference (head for B)"]
    was = ref.hide_viewport
    ref.hide_viewport = False  # a hidden collection is not evaluated: its modifiers would be lost
    bpy.context.view_layer.update()
    for n in ("Antenna", "Antenna.Ball"):
        s = bpy.data.objects[n]
        me = bpy.data.meshes.new_from_object(s.evaluated_get(bpy.context.evaluated_depsgraph_get()))  # with its modifiers
        me.name = tag + "." + n
        me.transform(s.matrix_world)
        me.transform(Matrix.Translation(top - top23))
        on = tag + "." + n
        o = bpy.data.objects.get(on) or bpy.data.objects.new(on, me)
        if o.name not in bpy.data.collections["Tripo parts"].objects:
            bpy.data.collections["Tripo parts"].objects.link(o)
        o.data = me
        o.matrix_world = Matrix.Identity(4)
        out.append(o)
    ref.hide_viewport = was
    return out, top, top23


def ns_verts(o):
    me = o.data
    a = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", a)
    return a.reshape(-1, 3)


EAR_C = (-0.03, 1.00)  # +X ear (Tripo, measured from its dark disc): y, z of the centre
EAR_R = 0.17


def shell_group(head, detail_npy, near=0.012, far=0.04):
    """Vertex group 'shell': 1 on the helmet's shell, 0 on and near the visor, the eyes and the ears."""
    from mathutils.kdtree import KDTree
    P = np.load(detail_npy)
    P = np.concatenate([P, P * np.array([-1, 1, 1], np.float32)])  # the mirrored half's details too
    kd = KDTree(len(P))
    for i, p in enumerate(P):
        kd.insert(p, i)
    kd.balance()
    V = ns_verts(head)
    w = np.empty(len(V))
    for i, v in enumerate(V):
        d = kd.find(v)[2]
        w[i] = d
    ear = np.hypot(V[:, 1] - EAR_C[0], V[:, 2] - EAR_C[1])
    ear_d = np.where(np.abs(V[:, 0]) > 0.30, np.maximum(ear - EAR_R, 0.0), 1.0)
    d = np.minimum(w, ear_d)
    t = np.clip((d - near) / (far - near), 0, 1)
    wt = t * t * (3 - 2 * t)
    g = head.vertex_groups.get("shell") or head.vertex_groups.new(name="shell")
    for i, x in enumerate(wt):
        g.add([i], float(x), "REPLACE")
    return float((wt > 0.5).mean())


def smooth_shell(head, factor=1.0, iters=60, lap=None):
    if lap:
        md = head.modifiers.new("ShellLap", "LAPLACIANSMOOTH")
        md.lambda_factor, md.iterations, md.use_volume_preserve = lap[0], int(lap[1]), True
        md.vertex_group = "shell"
    else:
        md = head.modifiers.new("Shell", "SMOOTH")
        md.factor, md.iterations, md.vertex_group = factor, int(iters), "shell"
    apply_mods(head)


def outline_points(npy_v, npy_c, out_npy, r=0.012):
    """Points on the borders of Tripo's dark (visor, ear discs) and cyan (eyes) areas of the head's +X half."""
    from mathutils.kdtree import KDTree
    V = np.load(npy_v)
    C = np.load(npy_c)
    h = (V[:, 2] > 0.85) & (V[:, 2] < 1.36) & (V[:, 0] > -0.02)
    L = C.mean(1)
    cls = np.zeros(len(V), int)
    cls[(L < 0.2) & ((V[:, 1] < -0.1) | (np.abs(V[:, 0]) > 0.36))] = 1
    cls[(C[:, 2] > 0.5) & (C[:, 0] < 0.4) & (C[:, 1] > 0.5) & (V[:, 1] < -0.15) & (V[:, 2] < 1.2)] = 2
    idx = np.where(h)[0]
    kd = KDTree(len(idx))
    for j, i in enumerate(idx):
        kd.insert(V[i], j)
    kd.balance()
    edge = []
    for i in idx:
        if cls[i] == 0:
            continue
        for (co, j, d) in kd.find_range(V[i], r):
            if cls[idx[j]] != cls[i]:
                edge.append(V[i])
                break
    E = np.array(edge, np.float32)
    np.save(out_npy, E)
    return len(E)


HEAD_B_PARTS = ("Helmet", "Visor", "Eye.L", "Eye.R", "Ear.L", "Ear.R", "Antenna", "Antenna.Ball")


def head_b(bottom=0.85, tag="B"):
    """Variant B: v23's head as it is (frozen), its helmet's lower edge put where Tripo's was (z = bottom).
    Copies with their modifiers applied and their materials kept."""
    ref = bpy.data.collections["v23 reference (head for B)"]
    was = ref.hide_viewport
    ref.hide_viewport = False
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    hel = bpy.data.objects["Helmet"]
    H = np.array([hel.matrix_world @ v.co for v in hel.data.vertices])
    dz = bottom - float(H[:, 2].min())
    out = []
    for n in HEAD_B_PARTS:
        s = bpy.data.objects[n]
        me = bpy.data.meshes.new_from_object(s.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        me.name = tag + "." + n
        me.transform(s.matrix_world)
        me.transform(Matrix.Translation((0, 0, dz)))
        on = tag + "." + n
        o = bpy.data.objects.get(on)
        if o is None:
            o = bpy.data.objects.new(on, me)
            bpy.data.collections["Tripo parts"].objects.link(o)
        else:
            old = o.data
            o.data = me
            if old.users == 0:
                bpy.data.meshes.remove(old)
        o.matrix_world = Matrix.Identity(4)
        out.append(o)
    ref.hide_viewport = was
    return out, dz
