"""Tripo step 2: cut Tripo.Work into parts (torso half, leg half, arm, head) by measured rules.

Run inside Blender (MCP). Tripo.Work is in world coordinates (matrix applied), facing -Y, feet at z=0.
Rules (measured on Tripo.Work, see seg.py in the session notes):
  board: |x| < 0.30, 0.40 < z < 0.83, y < -0.268
  arm:   0.40 < z < 0.79, distance from the z axis > torso back radius at that z + 0.012
  scarf: 0.755 < z < 0.85 (cut with planes, not by vertices)
"""
import bpy
import bmesh
import numpy as np
from mathutils import Vector

COLL = "Tripo parts"


def coll(name=COLL):
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(c)
    return c


def verts(o):
    me = o.data
    a = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", a)
    return a.reshape(-1, 3)


def torso_R(V):
    zs = np.arange(0.26, 0.90, 0.02)
    R = []
    for z in zs:
        s = V[(np.abs(V[:, 2] - z) < 0.008) & (V[:, 1] > 0) & (np.abs(V[:, 0]) < 0.08)]
        R.append(s[:, 1].max() if len(s) else np.nan)
    return zs, np.array(R)


def masks(V, add=0.012):
    zs, R = torso_R(V)
    r = np.interp(V[:, 2], zs, R)
    rho = np.hypot(V[:, 0], V[:, 1])
    band = (V[:, 2] > 0.40) & (V[:, 2] < 0.79)
    board = band & (V[:, 1] < -0.268) & (np.abs(V[:, 0]) < 0.30)
    arm = band & (rho > r + add) & ~board
    return board, arm


def sub_object(src, name, keep_vmask, link=True):
    """New object with the faces of src whose vertices are all in keep_vmask."""
    me = src.data.copy()
    me.name = name
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.verts.ensure_lookup_table()
    kill = [v for v, k in zip(bm.verts, keep_vmask) if not k]
    bmesh.ops.delete(bm, geom=kill, context="VERTS")
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=2e-5)  # glTF splits vertices at UV seams
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.get(name)
    if o is not None:
        old = o.data
        o.data = me
        if old.users == 0:
            bpy.data.meshes.remove(old)
    else:
        o = bpy.data.objects.new(name, me)
        coll().objects.link(o)
    o.matrix_world = src.matrix_world.copy()
    return o


def largest_islands(o, keep=1, min_verts=0):
    """Drop small loose pieces (crumbs left by the cut)."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    seen = set()
    isl = []
    for v in bm.verts:
        if v.index in seen:
            continue
        stack = [v]
        seen.add(v.index)
        cur = []
        while stack:
            x = stack.pop()
            cur.append(x)
            for e in x.link_edges:
                y = e.other_vert(x)
                if y.index not in seen:
                    seen.add(y.index)
                    stack.append(y)
        isl.append(cur)
    isl.sort(key=len, reverse=True)
    drop = [v for i in (isl[keep:] if not min_verts else [i for i in isl if len(i) < min_verts]) for v in i]
    sizes = [len(i) for i in isl[:6]]
    bmesh.ops.delete(bm, geom=drop, context="VERTS")
    bm.to_mesh(o.data)
    bm.free()
    return sizes, len(isl)


def bisect(o, co, no, clear_outer=False, clear_inner=False, fill=False):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    r = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector(co), plane_no=Vector(no), dist=1e-5,
                               clear_outer=clear_outer, clear_inner=clear_inner)
    if fill:
        cut = [e for e in r["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
        bmesh.ops.holes_fill(bm, edges=cut, sides=100000)
    bm.to_mesh(o.data)
    bm.free()


def run():
    src = bpy.data.objects["Tripo.Work"]
    V = verts(src)
    board, arm = masks(V)
    x, y, z = V[:, 0], V[:, 1], V[:, 2]
    rest = ~board & ~arm
    out = {}
    # torso + legs, right half kept later by the mirror; cut the scarf band off its top
    tl = sub_object(src, "P.TorsoLegs", rest & (z < 0.80))
    bisect(tl, (0, 0, 0.755), (0, 0, 1), clear_outer=True)
    out["torso_legs"] = largest_islands(tl, keep=1)
    # head above the scarf
    hd = sub_object(src, "P.HeadA", z > 0.80)
    bisect(hd, (0, 0, 0.85), (0, 0, 1), clear_inner=True)
    out["head"] = largest_islands(hd, min_verts=300)
    # +X arm (the cleaner one), up to and with its wrist ring; the mitten (y < -0.30) dropped
    ar = sub_object(src, "P.ArmL", arm & (x > 0) & (y > -0.30))
    out["arm"] = largest_islands(ar, keep=1)
    for o in (tl, hd, ar):
        o.data.materials.clear()
        out[o.name] = len(o.data.vertices)
    return out
