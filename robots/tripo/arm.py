"""Tripo step 2: the +X arm lowered to hang (shoulder, slight elbow bend), the v23 fist on its wrist.

Run inside Blender after parts.py is loaded into the same namespace (uses verts, masks, sub_object, ...).
Measured on Tripo.Work (+X arm): a sausage pointing forward, centre x 0.356, from its round back end
(y ~ 0.10) to the black wrist ring (y -0.22 .. -0.30); axis z 0.635 at y 0.06, 0.585 at y -0.27;
radius ~0.10; the crease of the elbow at y ~ -0.13.
"""
import math
import bpy
import bmesh
import numpy as np
from mathutils import Vector, Matrix

AX0 = np.array([0.356, 0.06, 0.635])   # back end of the axis
AX1 = np.array([0.356, -0.27, 0.585])  # wrist end
PIVOT = Vector((0.356, 0.03, 0.630))   # shoulder
ELBOW_Y = -0.13
WRIST = Vector((0.356, -0.30, 0.580))  # far side of the wrist ring, on the axis


def axis_dist(V):
    d = AX1 - AX0
    t = np.clip(((V - AX0) @ d) / (d @ d), -0.6, 1.2)
    return np.linalg.norm(V - (AX0 + t[:, None] * d), axis=1)


def smooth01(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3 - 2 * t)


def pose_points(P, shoulder_deg, bend_deg, splay_deg):
    """P (n,3) in the original arm; returns posed points and the transform of the wrist frame."""
    R1 = Matrix.Rotation(math.radians(shoulder_deg), 4, "X")
    S = Matrix.Rotation(math.radians(-splay_deg), 4, "Y")  # outward lean of the whole arm (+X arm: tip out)
    T1 = Matrix.Translation(PIVOT) @ S @ R1 @ Matrix.Translation(-PIVOT)
    E = Vector((PIVOT.x, ELBOW_Y, PIVOT.z + (ELBOW_Y - PIVOT.y) * (AX1[2] - AX0[2]) / (AX1[1] - AX0[1])))
    E1 = T1 @ E
    B = Matrix.Translation(E1) @ Matrix.Rotation(math.radians(-bend_deg), 4, "X") @ Matrix.Translation(-E1)
    T2 = B @ T1
    M1 = np.array(T1)
    M2 = np.array(T2)
    H = np.c_[P, np.ones(len(P))]
    A = H @ M1.T
    C = H @ M2.T
    w = smooth01((ELBOW_Y + 0.035 - P[:, 1]) / 0.07)[:, None]  # 0 above the elbow, 1 below
    out = A[:, :3] * (1 - w) + C[:, :3] * w
    return out, T2


def build_arm(ns, shoulder_deg=86.0, bend_deg=15.0, splay_deg=3.0, cut_y=-0.215, top_z=0.686):
    src = bpy.data.objects["Tripo.Work"]
    V = ns["verts"](src)
    board, arm = ns["masks"](V)
    scarf = (V[:, 1] > 0.0) & (V[:, 0] < 0.285) & (V[:, 2] > 0.64)  # the knit collar hugging the shoulder
    keep = arm & ~scarf & (V[:, 0] > 0.2) & (axis_dist(V) < 0.135) & (V[:, 1] > cut_y) & (V[:, 2] < 0.72)
    o = ns["sub_object"](src, "P.ArmL", keep)
    sizes = ns["largest_islands"](o, keep=1)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bnd = [e for e in bm.edges if e.is_boundary]
    bmesh.ops.holes_fill(bm, edges=bnd, sides=100000)
    bm.to_mesh(o.data)
    bm.free()
    P = ns["verts"](o).astype(np.float64)
    Q, T2 = pose_points(P, shoulder_deg, bend_deg, splay_deg)
    o.data.vertices.foreach_set("co", Q.astype(np.float32).ravel())
    o.data.update()
    o.data.materials.clear()
    # a thin sliver of the torso's side came with the arm: above the arm's posed top (z 0.685) it stands free
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > top_z], context="VERTS")
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=100000)
    bm.to_mesh(o.data)
    bm.free()
    # the posed end of the arm: centre of its last 2.5 cm, and the direction of the forearm
    # (measured centroids of the cut are biased by the crease's dense vertices: use the posed axis)
    t = (cut_y - AX0[1]) / (AX1[1] - AX0[1])
    end = T2 @ Vector(AX0 + t * (AX1 - AX0))
    d = (T2.to_3x3() @ Vector(AX1 - AX0)).normalized()
    return o, (end, d), sizes


def v23_hand_frame():
    """Wrist frame of v23: the cuff's lower end centre and its axis (down the forearm)."""
    arm = bpy.data.objects["Arm.L"]
    mw = arm.matrix_world
    me = arm.data
    white = [i for i, s in enumerate(arm.material_slots) if s.material and s.material.name == "Body_White"][0]
    P, A = [], []
    for f in me.polygons:
        c = mw @ f.center
        if f.material_index == white and c.z < 0.47:  # the cuff below the elbow ring
            P.append(c)
            A.append(f.area)
    P = np.array(P)
    A = np.array(A)
    m = (P * A[:, None]).sum(0) / A.sum()
    U, S, Wt = np.linalg.svd((P - m) * np.sqrt(A)[:, None], full_matrices=False)
    ax = Wt[0] if Wt[0][2] < 0 else -Wt[0]  # pointing down the forearm
    proj = (P - m) @ ax
    c_lo = m + ax * proj.max()  # the cuff's end on its axis
    return Vector(c_lo), Vector(ax)


V23_U2 = Vector((0.1042, -0.4093, -0.9064))  # v23 forearm direction (build_robot.arm_geo2(1))
V23_TURN = 20.0  # ARM.turn: the thumb's front turned in, degrees
V23_LIP = 0.028  # ARM.lip: the cuff's end past the wrist point


def aim(down, fwd):
    """As build_robot.aim: the turn that takes -Z to `down` and -Y towards `fwd`."""
    z = -Vector(down).normalized()
    f = Vector(fwd)
    y = -(f - z * f.dot(z))
    y.normalize()
    x = y.cross(z).normalized()
    return Matrix((x, y, z)).transposed()


def place_hand(end, name="P.HandL", sink=0.0):
    """Copy of v23 Hand.L: its frame (wrist point, forearm direction, thumb to the front) moved onto the
    posed Tripo arm's end, the wrist point as deep in the cuff as in v23 (+ sink)."""
    h0 = bpy.data.objects["Hand.L"]
    t = math.radians(V23_TURN)
    fwd = (-math.sin(t), -math.cos(t), 0)
    R23 = aim(V23_U2, fwd)
    arm_end, u2 = end
    Rn = aim(u2, fwd)
    Wn = arm_end - u2 * (V23_LIP + sink)
    M = Matrix.Translation(Wn) @ (Rn @ R23.inverted()).to_4x4()
    me = h0.data.copy()
    me.name = name
    me.transform(M)  # Hand.L's mesh is in world orientation about its wrist point (its origin)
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
    if not o.material_slots:
        o.data.materials.append(h0.material_slots[0].material)
    return o, Wn, u2
