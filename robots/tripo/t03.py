"""t03: the v23 robot (its torso, arms, hands, neck and head, from robot_params.json with the overrides below)
standing on Tripo's boots (t02) with black hip joints between them and the torso. Run inside Blender (MCP).

build_robot.build() wipes the open file: the Tripo objects are appended back afterwards from the copy saved
after t02 (versions/t02/robot_tripo_after_t02.blend).
"""
import math
import os
import sys

import bpy
import bmesh
import numpy as np
from mathutils import Vector, Matrix

HERE = os.path.dirname(os.path.abspath((lambda: 0).__code__.co_filename))  # (where this file is, run by exec too)
ROB = os.path.dirname(HERE)
BACKUP = os.path.join(HERE, "versions", "t02", "robot_tripo_after_t02.blend")
HM = 0.5917


def br():
    if ROB not in sys.path:
        sys.path.append(ROB)
    import build_robot
    return build_robot


def bent_wrist(bend_deg, P=None):
    """A wrist point W giving the elbow `bend_deg` between S->E and E->W (file units), the forearm's length kept:
    the forearm turned in the plane of the two directions."""
    import json
    P = P or json.load(open(os.path.join(ROB, "robot_params.json"), encoding="utf-8"))
    S, E, W = (np.array(P["arm"][k]["v"]) for k in "SEW")
    u1 = (E - S) / np.linalg.norm(E - S)
    L2 = np.linalg.norm(W - E)
    u2 = (W - E) / L2
    a0 = math.acos(np.clip(u1 @ u2, -1, 1))
    a1 = math.radians(bend_deg)
    # slerp from u1 towards u2 by a1
    perp = u2 - u1 * (u1 @ u2)
    perp /= np.linalg.norm(perp)
    u = u1 * math.cos(a1) + perp * math.sin(a1)
    return [float(x) for x in (E + u * L2)], math.degrees(a0)


def hanging_wrist(front_deg, side_deg, P=None):
    """A wrist point W with the forearm hanging down: `front_deg` out from vertical in the front view, `side_deg`
    forward in the side view, its length kept. Returns W (file units) and the elbow's bend in 3D, degrees."""
    import json
    P = P or json.load(open(os.path.join(ROB, "robot_params.json"), encoding="utf-8"))
    S, E, W = (np.array(P["arm"][k]["v"]) for k in "SEW")
    u1 = (E - S) / np.linalg.norm(E - S)
    L2 = np.linalg.norm(W - E)
    u = np.array([math.tan(math.radians(front_deg)), -math.tan(math.radians(side_deg)), -1.0])
    u /= np.linalg.norm(u)
    return [float(x) for x in (E + u * L2)], math.degrees(math.acos(np.clip(u1 @ u, -1, 1)))


def base(overrides):
    b = br()
    b.build(overrides=overrides)
    sc = bpy.context.scene
    f = bpy.data.objects["Camera.Front"]
    cd = f.data.copy()
    cam = bpy.data.objects.new("Camera.Back", cd)
    bpy.data.collections["Stage"].objects.link(cam)
    cam.matrix_world = Matrix.Rotation(math.pi, 4, "Z") @ f.matrix_world
    return b


def restore_tripo():
    """Tripo's source, work copy and the t02 parts back from the copy saved after t02."""
    names = ("Tripo source", "Tripo work", "Tripo parts")
    with bpy.data.libraries.load(BACKUP, link=False) as (src, dst):
        dst.collections = [c for c in src.collections if c in names]
    for c in dst.collections:
        if c is not None:
            bpy.context.scene.collection.children.link(c)
    for c in dst.collections:
        for o in c.all_objects:
            o.hide_set(True)
            o.hide_render = True
    return [c.name for c in dst.collections if c]


def verts(o):
    me = o.data
    a = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", a)
    return a.reshape(-1, 3)


def apply_mods(o):
    bpy.context.view_layer.update()
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = bpy.data.meshes.new_from_object(ev)
    old = o.data
    o.modifiers.clear()
    o.data = me
    if old.users == 0:
        bpy.data.meshes.remove(old)


def boot_mesh(top=0.205):
    """t02's +X boot as it was shown (T.Body: Tripo's boot, remeshed and smoothed, with its new sole): T.Body cut
    at `top` (the white boot's top; Tripo's dark thigh above it goes), the cut closed, the +X island. World
    coordinates; returns a mesh."""
    src = bpy.data.objects["T.Body"]
    me = src.data.copy()
    me.transform(src.matrix_world)
    bm = bmesh.new()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)
    r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, top), plane_no=(0, 0, 1),
                               dist=1e-6, clear_outer=True)
    bmesh.ops.holes_fill(bm, edges=[e for e in r["geom_cut"] if isinstance(e, bmesh.types.BMEdge)], sides=100000)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x < 0], context="VERTS")  # the other boot
    # t02's egg bottom (down to z 0.186) had fused with the boots' inner tops: cut off, the hole closed
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > 0.15 and v.co.x < 0.062], context="VERTS")
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=100000)
    # the boot only: t02's torso bottom reached down to z 0.186 between the boots
    bm.verts.ensure_lookup_table()
    seen, isl = set(), []
    for v in bm.verts:
        if v.index in seen:
            continue
        st, cur = [v], []
        seen.add(v.index)
        while st:
            x = st.pop()
            cur.append(x)
            for e in x.link_edges:
                y = e.other_vert(x)
                if y.index not in seen:
                    seen.add(y.index)
                    st.append(y)
        isl.append(cur)
    isl.sort(key=len, reverse=True)
    bmesh.ops.delete(bm, geom=[v for i in isl[1:] for v in i], context="VERTS")
    me = bpy.data.meshes.new("Boot.L")
    bm.to_mesh(me)
    bm.free()
    return me


def set_mesh(name, me, mats):
    o = bpy.data.objects[name]
    old = o.data
    mw = o.matrix_world.copy()
    me = me.copy()
    me.transform(mw.inverted())  # into the object's own frame (its place and parent kept, for the measurements)
    me.materials.clear()
    for m in mats:
        me.materials.append(m)
    o.data = me
    o.modifiers.clear()
    if old.users == 0:
        bpy.data.meshes.remove(old)
    return o


def mirrored(me, name):
    m = me.copy()
    m.name = name
    m.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
    m.flip_normals()
    return m


HIP = dict(c=(0.168, -0.016), z0=0.172, z1=0.365, rx=0.084, ry=0.088, n=3.0)


def hip_mesh(name="Hip.L", segs=48, rings=40):
    """The black hip joint: a soft upright capsule over the boot's middle, from inside the boot's top up into the
    torso (its ends a superellipse, n), so only its middle shows between them."""
    H = HIP
    cz, hz = (H["z0"] + H["z1"]) / 2, (H["z1"] - H["z0"]) / 2
    verts = [(H["c"][0], H["c"][1], H["z0"])]
    for i in range(1, rings):
        t = -1 + 2 * i / rings
        z = cz + hz * t
        k = (1 - abs(t) ** H["n"]) ** (1 / H["n"])
        for j in range(segs):
            a = 2 * math.pi * j / segs
            verts.append((H["c"][0] + H["rx"] * k * math.cos(a), H["c"][1] + H["ry"] * k * math.sin(a), z))
    verts.append((H["c"][0], H["c"][1], H["z1"]))
    faces = [(0, 1 + (j + 1) % segs, 1 + j) for j in range(segs)]
    for i in range(rings - 2):
        a0, a1 = 1 + i * segs, 1 + (i + 1) * segs
        faces += [(a0 + j, a0 + (j + 1) % segs, a1 + (j + 1) % segs, a1 + j) for j in range(segs)]
    last, top = 1 + (rings - 2) * segs, len(verts) - 1
    faces += [(last + j, last + (j + 1) % segs, top) for j in range(segs)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return me


def put(name, me, mats, parent=None, coll="Robot"):
    o = bpy.data.objects.get(name)
    if o is None:
        o = bpy.data.objects.new(name, me)
        bpy.data.collections[coll].objects.link(o)
    else:
        old = o.data
        o.data = me
        if old.users == 0:
            bpy.data.meshes.remove(old)
    me.materials.clear()
    for m in mats:
        me.materials.append(m)
    o.matrix_world = Matrix.Identity(4)
    return o


def measure_ns(overrides):
    """robots/measure.py in a namespace of its own, its params() giving the file's sizes with t03's overrides
    (the file itself is not changed)."""
    import copy
    import json
    p = os.path.join(ROB, "measure.py")
    ns = {}
    exec(compile(open(p, encoding="utf-8").read(), p, "exec"), ns)
    P = json.load(open(os.path.join(ROB, "robot_params.json"), encoding="utf-8"))
    for key, v in overrides.items():
        g, k = key.split(".")
        P[g][k]["v"] = v
    ns["params"] = lambda: copy.deepcopy(P)
    return ns


def measure(ns, tag, beauty=False, samples=64):
    """measure.py's measure(), its pictures and numbers written to robots/tripo/versions/<tag>/measure/."""
    return ns["measure"](os.path.join("..", "tripo", "versions", tag, "measure"), beauty=beauty, samples=samples)


def rebuild_arms(overrides):
    """The arms and hands made again by build_robot (arm_geo2, hand_geo) with the given sizes, as build() makes
    them (the left made, the right its mirror image), in place of the old ones."""
    b = br()
    b.load_params(overrides=overrides)
    A = b.ARM
    geo, fm, S, W, u2 = b.arm_geo2(1)
    t = math.radians(A["turn"])
    hand_l = b.baked(b.hand_geo(-1), b.TR(W, b.aim(u2, (-math.sin(t), -math.cos(t), 0))), subsurf=1,
                     voxel=b.HANDP["voxel"], smooth=b.HANDP["smooth"])
    for n in ("Hand.L", "Hand.R", "Arm.L", "Arm.R"):
        o = bpy.data.objects.get(n)
        if o:
            me = o.data
            bpy.data.objects.remove(o, do_unlink=True)
            if me.users == 0:
                bpy.data.meshes.remove(me)
    white, black, hand_m = (bpy.data.materials[n] for n in ("Body_White", "Joint_Black", "Glove_Grey"))
    torso = bpy.data.objects["Torso"]
    for side, nm in ((1, "L"), (-1, "R")):
        arm = b.mesh_obj("Arm." + nm, geo if side > 0 else b.mirrored(geo), [white, black], torso,
                         b.TR(S if side > 0 else b.mirror_x(S)), in_world=True, face_mats=fm, flip=side < 0)
        b.mesh_obj("Hand." + nm, hand_l if side > 0 else b.mirrored(hand_l), hand_m, arm,
                   b.TR(W if side > 0 else b.mirror_x(W)), in_world=True, subsurf=0, flip=side < 0)
    return S, W, u2


SHOW = "t03 show"


def eval_world(o):
    """The object as rendered (modifiers on), world coordinates, as a bmesh."""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = o.evaluated_get(dg)
    me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
    me.transform(o.matrix_world)
    bm = bmesh.new()
    bm.from_mesh(me)
    mats = [m for m in me.materials]
    bpy.data.meshes.remove(me)
    return bm, mats


def split_arm(o, into_ring=0.008):
    """An arm as rendered, in two: the upper arm (from the torso down to just inside the black ring's top) and
    the rest (the ring, the forearm, the cuff), each a new mesh, world coordinates."""
    bm, mats = eval_world(o)
    bm.faces.ensure_lookup_table()
    C = np.array([f.calc_center_median()[:] for f in bm.faces])
    M = np.array([f.material_index for f in bm.faces])
    A = np.array([f.calc_area() for f in bm.faces])
    ring = M == 1
    E = (C[ring] * A[ring, None]).sum(0) / A[ring].sum()
    zr = C[ring, 2].max()
    up = (M == 0) & (C[:, 2] > zr + 0.03) & (C[:, 2] < zr + 0.12)
    U = (C[up] * A[up, None]).sum(0) / A[up].sum()
    d = (U - E) / np.linalg.norm(U - E)
    pr = (C - E) @ d
    top = pr[ring].max()
    upper = pr > top - into_ring
    out = []
    for keep in (upper, ~upper):
        b2 = bm.copy()
        b2.faces.ensure_lookup_table()
        bmesh.ops.delete(b2, geom=[f for f, k in zip(b2.faces, keep) if not k], context="FACES")
        me = bpy.data.meshes.new("_part")
        b2.to_mesh(me)
        b2.free()
        for m in mats:
            me.materials.append(m)
        out.append(me)
    bm.free()
    return out, E, d


def show_obj(name, me, mats=None):
    c = bpy.data.collections.get(SHOW)
    if c is None:
        c = bpy.data.collections.new(SHOW)
        bpy.context.scene.collection.children.link(c)
    o = bpy.data.objects.get(name)
    if o is None:
        o = bpy.data.objects.new(name, me)
        c.objects.link(o)
    else:
        old = o.data
        o.data = me
        if old.users == 0:
            bpy.data.meshes.remove(old)
    me.name = name
    if mats is not None:
        me.materials.clear()
        for m in mats:
            me.materials.append(m)
    o.matrix_world = Matrix.Identity(4)
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return o


def kd_of(P):
    from mathutils.kdtree import KDTree
    kd = KDTree(len(P))
    for i, p in enumerate(P):
        kd.insert(p, i)
    kd.balance()
    return kd


def fuse_body(voxel=0.0035, fillet=0.03, fillet_iters=120, light=(0.5, 6)):
    """The torso and both upper arms as one skin (the shoulder grows out of the torso's top, no crease): voxel
    remesh, the seam between them rounded by smoothing only near where the two surfaces meet (within `fillet`
    of both), then made exactly symmetric again. Returns the show object and the arms' lower parts."""
    tb, tm = eval_world(bpy.data.objects["Torso"])
    parts, lows = [tb], {}
    for side in ("L", "R"):
        (upper, lower), E, d = split_arm(bpy.data.objects["Arm." + side])
        lows[side] = lower
        b = bmesh.new()
        b.from_mesh(upper)
        bmesh.ops.holes_fill(b, edges=[e for e in b.edges if e.is_boundary], sides=100000)
        parts.append(b)
        bpy.data.meshes.remove(upper)
    TP = np.array([v.co[:] for v in tb.verts])
    AP = np.array([v.co[:] for b in parts[1:] for v in b.verts])
    me = bpy.data.meshes.new("S.Body")
    allb = bmesh.new()
    for b in parts:
        tmp = bpy.data.meshes.new("_t")
        b.to_mesh(tmp)
        allb.from_mesh(tmp)
        bpy.data.meshes.remove(tmp)
        b.free()
    allb.to_mesh(me)
    allb.free()
    o = show_obj("S.Body", me, [bpy.data.materials["Body_White"]])
    md = o.modifiers.new("Remesh", "REMESH")
    md.mode, md.voxel_size, md.adaptivity, md.use_smooth_shade = "VOXEL", voxel, 0.0, True
    apply_mods(o)
    # the seam: near both the torso's and an arm's surface
    V = verts(o)
    kt, ka = kd_of(TP), kd_of(AP)
    w = np.empty(len(V))
    for i, v in enumerate(V):
        dt = kt.find(v)[2]
        da = ka.find(v)[2]
        m = max(dt, da)
        t = min(max((fillet - m) / (0.5 * fillet), 0.0), 1.0)
        w[i] = t * t * (3 - 2 * t)
    g = o.vertex_groups.new(name="seam")
    for lvl in np.unique(np.round(w, 2)):
        if lvl <= 0:
            continue
        idx = np.nonzero(np.round(w, 2) == lvl)[0].tolist()
        g.add(idx, float(lvl), "REPLACE")
    sm = o.modifiers.new("Seam", "SMOOTH")
    sm.factor, sm.iterations, sm.vertex_group = 1.0, fillet_iters, "seam"
    if light:
        s2 = o.modifiers.new("Light", "SMOOTH")
        s2.factor, s2.iterations = light
    apply_mods(o)
    o.vertex_groups.clear()
    mirror_x_obj(o)
    return o, lows


def mirror_x_obj(o):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(1, 0, 0),
                           dist=1e-6, clear_inner=True)
    for v in bm.verts:
        if abs(v.co.x) < 1e-4:
            v.co.x = 0.0
    bm.to_mesh(o.data)
    bm.free()
    md = o.modifiers.new("Mirror", "MIRROR")
    md.use_axis = (True, False, False)
    md.use_clip = md.use_mirror_merge = True
    md.merge_threshold = 0.0005
    apply_mods(o)


# ---------------------------------------------------------------- the arm, t03's own sweep
ARM3 = dict(segs=48, ring_c=-0.008, ring_w=0.022, ring_r=0.097, ring_p=6.0, groove=0.07, groove_w=0.0055,
            r_fore=(0.086, 0.087, 0.086), cuff_c=0.020, cuff_rho=0.0165, cuff_r=0.101, soft=0.008, end_dz=0.004,
            lo_h=0.018, open_r=0.052, fix_in=0.012, fix_out=0.060, ring_tilt=0.0)


def smin(a, b, k):
    """A smooth minimum (k: how far the round reaches)."""
    h = max(k - abs(a - b), 0.0) / k
    return min(a, b) - h * h * k * 0.25


def rings_planes(path, normals, radii, segs, start_cap=True, end_dz=0.0):
    """build_robot.rings_along with the rings' planes given (not only the line's direction): frames carried from
    ring to ring without twisting; a round cap at the start, the end shut by one point on the line."""
    b = br()
    P = [Vector(p) for p in path]
    N = [Vector(n).normalized() for n in normals]
    S = N[0].cross(Vector((0, -1, 0)))
    if S.length < 1e-6:
        S = N[0].cross(Vector((1, 0, 0)))
    S.normalize()
    frames = []
    for i in range(len(P)):
        S = (S - N[i] * S.dot(N[i])).normalized()
        frames.append((S, N[i].cross(S).normalized()))
    verts, rings = [], []
    if start_cap:
        r0 = radii[0]
        verts.append(P[0] - N[0] * r0)
        rings.append([0])
        cap = (80, 70, 60, 50, 40, 30, 20, 10)
        for al in cap:
            c, rr = P[0] - N[0] * (r0 * math.sin(math.radians(al))), r0 * math.cos(math.radians(al))
            rings.append(list(range(len(verts), len(verts) + segs)))
            verts += [c + frames[0][0] * (rr * math.cos(2 * math.pi * k / segs)) + frames[0][1] * (rr * math.sin(2 * math.pi * k / segs)) for k in range(segs)]
    for i in range(len(P)):
        Sx, Nx = frames[i]
        rings.append(list(range(len(verts), len(verts) + segs)))
        verts += [P[i] + Sx * (radii[i] * math.cos(2 * math.pi * k / segs)) + Nx * (radii[i] * math.sin(2 * math.pi * k / segs)) for k in range(segs)]
    rings.append([len(verts)])
    verts.append(P[-1] + N[-1] * end_dz)
    return verts, b.stitch(rings, segs), (9 if start_cap else 0)


def arm3_geo(side, A=None, C=None):
    """The arm as one tube along one smooth line (metres, world): the upper arm as build_robot's arm_geo2 makes its
    line and girth; at the elbow a black roll standing out of the tube between two soft grooves, its top level and
    its edges rounded down into them; a straight white forearm; at its end a cuff that is a torus (a half round
    roll), the tube's end shut flat inside the roll's lower round (the fist comes out of it)."""
    b = br()
    A = A or b.ARM
    C = dict(ARM3, **(C or {}))
    S, E, W = (Vector((side * x, y, z)) for x, y, z in (A["S"], A["E"], A["W"]))
    u1, u2 = (E - S).normalized(), (W - E).normalized()
    bnd = A["bend"]
    a0, a1 = E - u1 * bnd, E + u2 * bnd
    P0 = Vector((side * A["c0"][0], A["c0"][1], A["c0"][2]))
    P1 = Vector((side * A["c1"][0], A["c1"][1], A["c1"][2]))
    P2 = a0 - u1 * A["c2"]
    bez = lambda t: P0 * (1 - t) ** 3 + P1 * (3 * t * (1 - t) ** 2) + P2 * (3 * t * t * (1 - t)) + a0 * t ** 3
    up = [bez(i / 400) for i in range(401)]
    cum = [0.0]
    for p, q in zip(up, up[1:]):
        cum.append(cum[-1] + (q - p).length)
    L1 = cum[-1]
    cum = np.array(cum)

    def up_at(s):
        i = int(np.clip(np.searchsorted(cum, s) - 1, 0, len(up) - 2))
        return up[i].lerp(up[i + 1], (s - cum[i]) / max(cum[i + 1] - cum[i], 1e-12))

    bend_pts = [a0 * (1 - t) ** 2 + E * (2 * t * (1 - t)) + a1 * (t * t) for t in (i / 40 for i in range(41))]
    Lb = sum((q - p).length for p, q in zip(bend_pts, bend_pts[1:]))
    sE = L1 + Lb / 2
    sW = L1 + Lb + ((W - E).length - bnd)

    def at(s):
        if s <= L1:
            return up_at(s)
        if s <= L1 + Lb:
            t = (s - L1) / Lb
            return a0 * (1 - t) ** 2 + E * (2 * t * (1 - t)) + a1 * (t * t)
        return a1 + u2 * (s - L1 - Lb)

    sc, wr = sE + C["ring_c"], C["ring_w"]
    gw = C["groove_w"]
    rf = C["r_fore"]
    keys = [(L1 * f, r) for f, r in zip(A["r_up_at"], A["r_up"]) if L1 * f < L1 - A["join"]]
    keys += [(sc - wr - 2 * gw, A["r_el"]), (sc + wr + 2 * gw, rf[0]), ((sc + wr + sW) / 2, rf[1]), (sW, rf[2])]
    girth = b.pchip([k for k, _ in keys], [r for _, r in keys], flat_end=True)
    s_c, rho, Rc = sW + C["cuff_c"], C["cuff_rho"], C["cuff_r"]
    s_end = s_c + C["lo_h"]

    # the cuff's upper half in profile (s, r): the forearm's line r = rf_c, a fillet circle of radius pf touching
    # it, and the torus's circle (centre (s_c, Rc - rho), radius rho) touching the fillet from outside
    rf_c, pf = girth(sW), C["soft"]
    zt = Rc - rho - rf_c - pf
    s_f = s_c - math.sqrt(max((rho + pf) ** 2 - zt * zt, 0.0))
    k = pf / (rho + pf)  # the fillet's touching point on the line between the two centres
    s_t2 = s_f + (s_c - s_f) * k

    def cuff_up(s):
        if s <= s_f:
            return rf_c
        if s <= s_t2:
            return rf_c + pf - math.sqrt(max(pf * pf - (s - s_f) ** 2, 0.0))
        return (Rc - rho) + math.sqrt(max(rho * rho - (s - s_c) ** 2, 0.0))

    def radius(s):
        r = girth(min(s, sW))
        u = (s - sc) / wr
        r *= 1 - C["groove"] * math.exp(-((abs(u) - 1) * wr / gw) ** 2)  # the grooves at the roll's edges
        if abs(u) < 1 and not C.get("plug"):  # the roll: level on top, its edges down into the grooves, no crease
            r += (C["ring_r"] - girth(sc)) * (1 - u ** 4) ** 2
        d = s - s_c
        if d < 0:  # the cuff's upper round, joined to the forearm by a concave round (a rolling ball's)
            r += cuff_up(s) - rf_c
        elif d >= 0:  # its lower round: in under the roll to the opening the fist comes out of
            q = min(d / C["lo_h"], 1.0)
            r = Rc - (Rc - C["open_r"]) * (1 - math.sqrt(max(1 - q * q, 0.0)))
        return r

    st = set()
    s, step = 0.0, 0.004
    while s < s_end:
        near = abs(abs(s - sc) - wr) < 3 * gw or s > s_f - 0.004 or sc - wr - C["fix_out"] < s < s_f
        mult = 0.3 if near else 1.0
        if abs(abs(s - sc) - wr) < 2.5 * gw:  # the grooves: their round is tight
            mult = 0.1
        if s > s_c + 0.6 * C["lo_h"]:
            mult = 0.06
        st.add(round(s, 6))
        s += step * mult
    # the cuff: its points even along its profile's own length (its rounds stand steep: even steps along the arm
    # would jump over them)
    s_cf = s_f - 0.004
    fine = np.linspace(s_cf, s_end, 4000)
    rr = np.array([radius(x) for x in fine])
    arc = np.concatenate([[0.0], np.cumsum(np.hypot(np.diff(fine), np.diff(rr)))])
    st = {x for x in st if x < s_cf} | {round(float(x), 7) for x in np.interp(np.arange(0.0, arc[-1], 0.0008), arc, fine)}
    marks = {round(sc - wr, 6), round(sc + wr, 6), round(s_end, 6)}
    st = sorted(st | marks)
    dense = [st[0]]
    for x in st[1:]:  # no two rings nearly on one another (a face of nil width folds the skin)
        if x - dense[-1] >= (1e-6 if x > s_cf else 0.0004):
            dense.append(x)
        elif x in marks:
            dense[-1] = x
    st = set(dense)
    if C.get("plug"):  # for the fused body: the arm down into the ring, no roll, thinner than the groove inside it
        r_in = girth(sc - wr) * (1 - C["groove"]) * C["plug"]
        s_end = sc
        st = sorted(x for x in st if x <= s_end + 1e-9)
        R = [radius(x) if x < sc - wr else min(girth(x), r_in) for x in st]
        st += [s_end + 0.0005]
        R += [r_in * 0.6]
    else:
        st = sorted(x for x in st if x <= s_end + 1e-9)
        R = [radius(x) for x in st]
    low = C.get("low")
    if low:  # only from the ring's top edge down, its top open
        keep = [i for i, x in enumerate(st) if x >= sc - wr - 1e-9]
        st, R = [st[i] for i in keep], [R[i] for i in keep]
    bis = (u1 + u2).normalized().lerp(u2, C["ring_tilt"]).normalized()  # the roll's plane: towards the forearm's

    def plane_n(x):  # the rings' planes: along the line, but all one (the bisector) across the roll and its grooves
        h = 0.0005
        Tn = (at(min(x + h, s_end)) - at(max(x - h, 0.0))).normalized()
        d = abs(x - sc) - wr
        out = (s_f - sc - wr) if x > sc else C["fix_out"]  # below the roll: turned back to the line by the cuff
        w = 1.0 - b.smooth(C["fix_in"], out, d)
        return (Tn * (1 - w) + bis * w).normalized()

    verts, faces, off = rings_planes([at(x) for x in st], [plane_n(x) for x in st], R, C["segs"], start_cap=not low,
                                     end_dz=C["end_dz"])
    segs = C["segs"]
    bands = [1 if (st[i] >= sc - wr - 1e-9 and st[i + 1] <= sc + wr + 1e-9) else 0 for i in range(len(st) - 1)]
    fm = [0] * (segs * off) + sum(([m] * segs for m in bands), []) + [0] * segs
    return (verts, faces), fm, S, W, u2, dict(sE=sE, sW=sW, sc=sc, L1=L1, s_end=s_end)


def rebuild_arms3(overrides, C=None, subsurf=1):
    """rebuild_arms with arm3_geo in place of arm_geo2."""
    b = br()
    b.load_params(overrides=overrides)
    A = b.ARM
    geo, fm, S, W, u2, info = arm3_geo(1, A, C)
    t = math.radians(A["turn"])
    hand_l = b.baked(b.hand_geo(-1), b.TR(W, b.aim(u2, (-math.sin(t), -math.cos(t), 0))), subsurf=1,
                     voxel=b.HANDP["voxel"], smooth=b.HANDP["smooth"])
    for n in ("Hand.L", "Hand.R", "Arm.L", "Arm.R"):
        o = bpy.data.objects.get(n)
        if o:
            me = o.data
            bpy.data.objects.remove(o, do_unlink=True)
            if me.users == 0:
                bpy.data.meshes.remove(me)
    white, black, hand_m = (bpy.data.materials[n] for n in ("Body_White", "Joint_Black", "Glove_Grey"))
    torso = bpy.data.objects["Torso"]
    for side, nm in ((1, "L"), (-1, "R")):
        arm = b.mesh_obj("Arm." + nm, geo if side > 0 else b.mirrored(geo), [white, black], torso,
                         b.TR(S if side > 0 else b.mirror_x(S)), in_world=True, face_mats=fm, flip=side < 0,
                         subsurf=subsurf)
        b.mesh_obj("Hand." + nm, hand_l if side > 0 else b.mirrored(hand_l), hand_m, arm,
                   b.TR(W if side > 0 else b.mirror_x(W)), in_world=True, subsurf=0, flip=side < 0)
    return info


def fuse_body2(C=None, voxel=0.0035, fillet=0.03, fillet_iters=120, light=(0.5, 6)):
    """The torso and both upper arms one skin: the upper arms (arm3_geo's plug: the arm without its roll, thinner
    than the groove inside the ring) and the torso voxel remeshed together, the seam between them rounded by
    smoothing only where both surfaces are near (within `fillet`), made exactly symmetric again. The ring, the
    forearm and the cuff stay Arm.L/R's (from the ring's top edge down, cut off as S.ArmLow.L/R)."""
    b = br()
    tb, _ = eval_world(bpy.data.objects["Torso"])
    plug = dict(C or {}, plug=0.96)
    geo, fm, S, W, u2, info = arm3_geo(1, b.ARM, plug)
    parts = [tb]
    for side in (1, -1):
        g = geo if side > 0 else b.mirrored(geo)
        me = bpy.data.meshes.new("_plug")
        me.from_pydata([tuple(v) for v in g[0]], [], [tuple(f) for f in g[1]])
        bb = bmesh.new()
        bb.from_mesh(me)
        bpy.data.meshes.remove(me)
        bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:])
        parts.append(bb)
    TP = np.array([v.co[:] for v in tb.verts])
    AP = np.array([v.co[:] for bb in parts[1:] for v in bb.verts])
    lg, lfm, *_ = arm3_geo(1, b.ARM, dict(C or {}, low=True))
    allb = bmesh.new()
    for bb in parts:
        tmp = bpy.data.meshes.new("_t")
        bb.to_mesh(tmp)
        allb.from_mesh(tmp)
        bpy.data.meshes.remove(tmp)
        bb.free()
    me = bpy.data.meshes.new("S.Body")
    allb.to_mesh(me)
    allb.free()
    o = show_obj("S.Body", me, [bpy.data.materials["Body_White"]])
    o.modifiers.clear()
    o.vertex_groups.clear()
    md = o.modifiers.new("Remesh", "REMESH")
    md.mode, md.voxel_size, md.adaptivity, md.use_smooth_shade = "VOXEL", voxel, 0.0, True
    apply_mods(o)
    V = verts(o)
    kt, ka = kd_of(TP), kd_of(AP)
    w = np.empty(len(V))
    for i, v in enumerate(V):
        m = max(kt.find(v)[2], ka.find(v)[2])
        t = min(max((fillet - m) / (0.5 * fillet), 0.0), 1.0)
        w[i] = t * t * (3 - 2 * t)
    g = o.vertex_groups.new(name="seam")
    wr = np.round(w, 2)
    for lvl in np.unique(wr):
        if lvl > 0:
            g.add(np.nonzero(wr == lvl)[0].tolist(), float(lvl), "REPLACE")
    sm = o.modifiers.new("Seam", "SMOOTH")
    sm.factor, sm.iterations, sm.vertex_group = 1.0, fillet_iters, "seam"
    if light:
        s2 = o.modifiers.new("Light", "SMOOTH")
        s2.factor, s2.iterations = light
    apply_mods(o)
    o.vertex_groups.clear()
    mirror_x_obj(o)
    white, black = bpy.data.materials["Body_White"], bpy.data.materials["Joint_Black"]
    for side, nm in ((1, "L"), (-1, "R")):
        g = lg if side > 0 else b.mirrored(lg)
        fs = g[1] if side > 0 else [tuple(reversed(f)) for f in g[1]]
        me = bpy.data.meshes.new("_low")
        me.from_pydata([tuple(v) for v in g[0]], [], [tuple(f) for f in fs])
        lo = show_obj("S.ArmLow." + nm, me, [white, black])
        me.polygons.foreach_set("material_index", lfm)
        lo.modifiers.clear()
        md = lo.modifiers.new("Subdivision", "SUBSURF")
        md.levels = md.render_levels = 2
    return o


def measure_order():
    """measure.py colours the parts by their order in "Robot": the i-th and the (i+16)-th share a colour when i
    is a multiple of 4. The hips (not measured) take places 0 and 16, so no measured part shares one."""
    c = bpy.data.collections["Robot"]
    objs = list(c.objects)
    names = [o.name for o in objs]
    mesh = [n for n in names if bpy.data.objects[n].type == "MESH"]
    order = ["Hip.L"] + [n for n in mesh if n not in ("Hip.L", "Hip.R")]
    order = order[:16] + ["Hip.R"] + order[16:]
    rest = [n for n in names if n not in order]
    for o in objs:
        c.objects.unlink(o)
    for n in rest + order:
        c.objects.link(bpy.data.objects[n])


def worst_dihedral(name, over=8.0, n=5):
    bm, _ = eval_world(bpy.data.objects[name])
    W = []
    for e in bm.edges:
        if len(e.link_faces) == 2:
            a = math.degrees(e.link_faces[0].normal.angle(e.link_faces[1].normal))
            if a > over:
                W.append((round(a, 1), [round(x, 3) for x in (e.verts[0].co + e.verts[1].co) / 2]))
    bm.free()
    W.sort(reverse=True)
    return len(W), W[:n]


def arm_step(C, subsurf=1):
    import json
    ARM = json.load(open(os.path.join(HERE, "data", "t03_arm.json")))
    info = rebuild_arms3(ARM, C, subsurf=subsurf)
    measure_order()
    return info, worst_dihedral("Arm.L")
