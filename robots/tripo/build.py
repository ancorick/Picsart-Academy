"""The whole Tripo geometry step (stop 1) from Tripo.Work, in order. Run inside Blender (MCP):

    ns = {}; exec(compile(open(p).read(), p, "exec"), ns); ns["build_all"]()

Objects made (collection "Tripo parts"):
  T.Body      torso (Tripo's profile), arms (Tripo's, lowered), hips, legs, boots (Tripo's), soles: one skin
  P.Neck      the dark neck ring
  P.HandL/R   v23's fists on the arms' ends
  T.HeadA + A.Antenna, A.Antenna.Ball      head variant A (Tripo's, cleaned)
  B.*         head variant B (v23's frozen head)
"""
import os
import time
import bpy

HERE = os.path.dirname(os.path.abspath((lambda: 0).__code__.co_filename))  # (where this file is, run by exec too)
DATA = os.path.join(HERE, "data")  # detail_pts.npy, outline_pts.npy: visor/eyes/ears points from Tripo's texture
BODY_TRIS, HEAD_A_TRIS = 200_000, 135_000


def load():
    ns = {}
    for f in ("parts.py", "arm.py", "body.py", "render.py"):
        p = os.path.join(HERE, f)
        exec(compile(open(p, encoding="utf-8").read(), p, "exec"), ns)
    return ns


def tris(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def decimate(ns, o, target):
    md = o.modifiers.new("Decimate", "DECIMATE")
    md.decimate_type, md.ratio = "COLLAPSE", min(1.0, target / tris(o))
    md.use_symmetry, md.symmetry_axis = True, "X"
    ns["apply_mods"](o)


def mirror_obj(src, name):
    from mathutils import Matrix
    me = src.data.copy()
    me.name = name
    me.transform(Matrix.Scale(-1, 4, (1, 0, 0)))
    me.flip_normals()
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


def build_all(head_a=True):
    ns = load()
    t = time.time()
    log = {}
    log["parts"] = ns["run"]()
    arm, end, _ = ns["build_arm"](ns)
    hand, _, _ = ns["place_hand"](end)
    mirror_obj(hand, "P.HandR")
    ns["neck_mesh"]()
    body = ns["build_body"](ns, voxel=0.0045, smooth=(0.8, 30))
    decimate(ns, body, BODY_TRIS)
    arm.hide_set(True)
    if head_a:
        h = ns["build_head_a"](ns, smooth=(0.5, 6))
        ns["shell_group"](h, os.path.join(DATA, "detail_pts.npy"))
        ns["smooth_shell"](h, factor=1.0, iters=900)
        h.vertex_groups.clear()
        ns["EAR_R"] = 0.15
        ns["shell_group"](h, os.path.join(DATA, "outline_pts.npy"), near=0.006, far=0.022)
        ns["smooth_shell"](h, factor=1.0, iters=300)
        h.vertex_groups.clear()
        md = h.modifiers.new("Light", "SMOOTH")
        md.factor, md.iterations = 0.5, 8
        ns["apply_mods"](h)
        decimate(ns, h, HEAD_A_TRIS)
        ns["antenna_on"](h, "A")
    ns["head_b"]()
    log["seconds"] = round(time.time() - t, 1)
    return ns, log
