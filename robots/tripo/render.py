"""Tripo work helpers: renders of a version from the frozen cameras into robots/tripo/versions/<tag>/."""
import os
import time
import bpy
import numpy as np
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.abspath((lambda: 0).__code__.co_filename)))  # (robots/; run by exec too)
TRI = os.path.join(ROOT, "tripo")
VIEWS = {"34": ("Camera", (804, 1232)), "front": ("Camera.Front", (800, 1200)), "side": ("Camera.Side", (800, 1200)),
         "back": ("Camera.Back", (800, 1200))}
KEEP_COLLS = ("Stage",)


def only(objs):
    """Show only these objects (and the stage) in renders; returns what to restore."""
    names = {o.name for o in objs}
    old = {}
    for o in bpy.data.objects:
        if o.type in ("MESH", "CURVE", "EMPTY") and not any(c.name in KEEP_COLLS for c in o.users_collection):
            old[o.name] = o.hide_render
            o.hide_render = o.name not in names
    return old


def grey():
    """The stop-1 clay: one plain light grey for everything (geometry is what is judged)."""
    m = bpy.data.materials.get("Clay_Grey")
    if m is None:
        m = bpy.data.materials.new("Clay_Grey")
        m.use_nodes = True
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Base Color"].default_value = (0.62, 0.62, 0.62, 1)
        b.inputs["Roughness"].default_value = 0.5
    return m


def render(tag, objs, views=("34", "front", "side", "back"), samples=32, sub="", override=None):
    out = os.path.join(TRI, "versions", tag, sub)
    os.makedirs(out, exist_ok=True)
    sc = bpy.context.scene
    keep = (sc.camera, sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath, sc.render.film_transparent,
            sc.cycles.samples if sc.render.engine == "CYCLES" else None)
    old = only(objs)
    vl = bpy.context.view_layer
    old_ov = vl.material_override
    vl.material_override = override
    t = time.time()
    try:
        sc.render.film_transparent = True
        if keep[5] is not None:
            sc.cycles.samples = samples
        for v in views:
            cam, res = VIEWS[v]
            sc.camera = bpy.data.objects[cam]
            sc.render.resolution_x, sc.render.resolution_y = res
            sc.render.filepath = os.path.join(out, v + ".png")
            bpy.ops.render.render(write_still=True)
    finally:
        sc.camera, sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath, sc.render.film_transparent = keep[:5]
        if keep[5] is not None:
            sc.cycles.samples = keep[5]
        for n, h in old.items():
            bpy.data.objects[n].hide_render = h
        vl.material_override = old_ov
    return time.time() - t


def tris(o, evaluated=True):
    if evaluated:
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = e.to_mesh()
        n = sum(len(p.vertices) - 2 for p in me.polygons)
        e.to_mesh_clear()
        return n
    return sum(len(p.vertices) - 2 for p in o.data.polygons)


def save_obj(tag, objs):
    """The version's objects in a .blend of their own (to come back to)."""
    out = os.path.join(TRI, "versions", tag)
    os.makedirs(out, exist_ok=True)
    path = os.path.join(out, tag + ".blend")
    bpy.data.libraries.write(path, set(objs), fake_user=True, compress=True)
    return path


CLOSE = {  # name: (look-from direction, centre, ortho size, resolution)
    "arm_front": ((0, -1, 0), (0.36, 0, 0.47), 0.62, (700, 800)),
    "arm_side": ((1, 0, 0), (0.36, 0, 0.47), 0.62, (700, 800)),
    "arm_34": ((0.75, -1, 0.25), (0.36, 0, 0.47), 0.62, (700, 800)),
    "legs_front": ((0, -1, 0.05), (0, -0.02, 0.2), 0.75, (900, 700)),
    "legs_side": ((1, 0, 0.05), (0, -0.02, 0.2), 0.75, (900, 700)),
    "legs_34": ((0.75, -1, 0.35), (0, -0.02, 0.2), 0.75, (900, 700)),
}


def close_cam():
    cam = bpy.data.objects.get("Camera.Close")
    if cam is None:
        cd = bpy.data.cameras.new("Camera.Close")
        cd.type = "ORTHO"
        cam = bpy.data.objects.new("Camera.Close", cd)
        bpy.context.scene.collection.objects.link(cam)
    return cam


def closeups(tag, objs, names=tuple(CLOSE), samples=32, sub="close", override=None):
    cam = close_cam()
    out = os.path.join(TRI, "versions", tag, sub)
    os.makedirs(out, exist_ok=True)
    sc = bpy.context.scene
    keep = (sc.camera, sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath, sc.render.film_transparent,
            sc.cycles.samples)
    old = only(objs)
    vl = bpy.context.view_layer
    old_ov = vl.material_override
    vl.material_override = override
    try:
        sc.render.film_transparent = True
        sc.cycles.samples = samples
        sc.camera = cam
        for n in names:
            d, c, size, res = CLOSE[n]
            d = Vector(d).normalized()
            cam.location = Vector(c) + d * 4.0
            cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
            cam.data.ortho_scale = size
            sc.render.resolution_x, sc.render.resolution_y = res
            sc.render.filepath = os.path.join(out, n + ".png")
            bpy.ops.render.render(write_still=True)
    finally:
        sc.camera, sc.render.resolution_x, sc.render.resolution_y, sc.render.filepath, sc.render.film_transparent, sc.cycles.samples = keep
        for n, h in old.items():
            bpy.data.objects[n].hide_render = h
        vl.material_override = old_ov
