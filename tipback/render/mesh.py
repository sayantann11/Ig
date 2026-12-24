# Light meshes of every piece that travels whole, with baked shade, for the hallway check. python mesh.py OUT names...
import sys, os, json, math; OUT = sys.argv[1]; NAMES = sys.argv[2:]; os.makedirs(OUT, exist_ok=True); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_o = OUT; import models; from models import *; OUT = _o; import numpy as np; from PIL import Image
S = bpy.context.scene; C = S.collection; models.Q = .27; FF = mat("0", (1, 1, 1, 1), 1); WW = mat("1", (1, 0, 0, 1), 1); KK = mat("2", (0, 1, 0, 1), 1)
S.render.engine = "CYCLES"; S.cycles.device = "CPU"; S.cycles.samples = 64; w = bpy.data.worlds.new("w"); S.world = w; w.light_settings.distance = .6; N = 1024; meta = {}
for name in NAMES:
    for o in list(C.objects): bpy.data.objects.remove(o)
    parts, dims = ALL[name](FF, WW, KK); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); made = []
    for o in parts:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); q = bpy.data.objects.new("m", me); C.objects.link(q); made.append(q)
        if len(me.polygons) > 900 and o.name.startswith(("cu", "leg", "pipe", "bl")): d = q.modifiers.new("d", "DECIMATE"); d.ratio = 700 / len(me.polygons)
    dg = bpy.context.evaluated_depsgraph_get()
    for q in made:
        if q.modifiers: k = bpy.data.meshes.new_from_object(q.evaluated_get(dg)); q.modifiers.clear(); q.data = k
        b = bmesh.new(); b.from_mesh(q.data)
        if b.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
        b.to_mesh(q.data); b.free()
    for o in parts: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action="DESELECT"); [q.select_set(True) for q in made]; bpy.context.view_layer.objects.active = made[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    co = np.array([v.co for v in o.data.vertices]); lo, hi = co.min(0), co.max(0); want = np.array([dims[1], dims[0], dims[2]]); k = want / (hi - lo); print(name, k.round(3))
    for v in o.data.vertices: v.co = Vector(((v.co.x - (lo[0] + hi[0]) / 2) * k[0], (v.co.y - (lo[1] + hi[1]) / 2) * k[1], (v.co.z - lo[2]) * k[2]))
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=.003); bpy.ops.object.mode_set(mode="OBJECT")
    im = bpy.data.images.new("ao", N, N); im.colorspace_settings.name = "Non-Color"
    for m in o.data.materials: t = m.node_tree; n = t.nodes.new("ShaderNodeTexImage"); n.image = im; t.nodes.active = n
    S.render.bake.margin = 5; bpy.ops.object.bake(type="AO"); a = np.array(im.pixels[:]).reshape(N, N, 4)[::-1, :, 0]; Image.fromarray((np.clip(a, 0, 1) * 255).astype("u1")).save(f"{OUT}/{name}-ao.webp", quality=80, method=6)
    me = o.data; uv = me.uv_layers.active.data; kinds = [int(m.name[0]) for m in me.materials]; seen = {}; V = []; I = []; cn = me.corner_normals
    for p in me.polygons:
        for li in p.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co; n = cn[li].vector; u = uv[li].uv; kd = kinds[p.material_index]; key = (round(v.x * 5e3), round(v.y * 5e3), round(v.z * 5e3), *(round(c * 24) for c in n), round(u.x * 2e3), round(u.y * 2e3), kd)
            if key not in seen: seen[key] = len(V); V.append((*v, *n, *u, kd))
            I.append(seen[key])
    V = np.array(V); assert len(V) < 65536, len(V)
    pos = np.round(V[:, :3] * 20000).astype("<i2"); nor = np.round(V[:, 3:6] * 127).astype("i1"); kd = V[:, 8:9].astype("i1"); uvs = np.round(np.clip(V[:, 6:8], 0, 1) * 65535).astype("<u2")
    with open(f"{OUT}/{name}.bin", "wb") as f: f.write(pos.tobytes() + b"\0" * (-pos.nbytes % 4) + np.hstack([nor, kd]).astype("i1").tobytes() + uvs.tobytes() + np.array(I, "<u2").tobytes())
    meta[name] = {"v": len(V), "i": len(I), "L": dims[0], "D": dims[1], "H": dims[2]}; print("OK", name, meta[name], os.path.getsize(f"{OUT}/{name}.bin"), flush=True); json.dump(meta, open(f"{OUT}/meshes.json", "w"))
