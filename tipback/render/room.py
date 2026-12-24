# Builds the living room in Blender and renders it one light at a time.
# python room.py out/ WIDTHxHEIGHT samples [names]     (python with bpy 5.3 installed)
# Because light adds up, the web page can mix these pictures into any wall colour, sofa colour and time of day.
import bpy, bmesh, math, random, sys, os, time
from mathutils import Vector, noise
OUT, SIZE, SPP = sys.argv[1], [int(v) for v in sys.argv[2].split("x")], int(sys.argv[3])
ONLY = sys.argv[4].split(",") if len(sys.argv) > 4 else None
os.makedirs(OUT, exist_ok=True); random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; C = S.collection

# ---------- materials ----------
def lin(h):
    h = h.lstrip("#"); return tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16) / 255 / 12.92 for i in (0, 2, 4)) + (1,)
def mat(name, col, rough=.6, metal=0, bump=None, coat=0, sheen=0, trans=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; b = n["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(col) if isinstance(col, str) else col
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat; b.inputs["Sheen Weight"].default_value = sheen; b.inputs["Transmission Weight"].default_value = trans
    if bump:
        scale, strength, kind = bump; t = m.node_tree
        tc = n.new("ShaderNodeTexCoord"); tx = n.new("ShaderNodeTexNoise" if kind == "noise" else "ShaderNodeTexWave" ); tx.inputs["Scale"].default_value = scale
        if kind == "noise": tx.inputs["Detail"].default_value = 6
        else: tx.inputs["Distortion"].default_value = 1.5
        bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = strength; bp.inputs["Distance"].default_value = .01
        t.links.new(tc.outputs["Object"], tx.inputs["Vector"]); t.links.new(tx.outputs[0 if kind != "noise" else "Fac"], bp.inputs["Height"]); t.links.new(bp.outputs[0], b.inputs["Normal"])
    return m
WALL = mat("wall", (.8, .8, .8, 1), .82, bump=(90, .10, "noise"))
SOFA = mat("sofa", (.8, .8, .8, 1), .95, bump=(260, .35, "noise"), sheen=.15)
WHITE = mat("white", "#efece6", .55); CEIL = mat("ceil", "#f2efe9", .9)
OAK = mat("oak", "#a87a4d", .5); LINEN = mat("linen", "#e6dccb", .95, bump=(180, .4, "noise")); BLACK = mat("black", "#1d1c1b", .45)
BRASS = mat("brass", "#c9a063", .28, 1); LEAF = mat("leaf", "#3e5f36", .5, coat=.15); TERRA = mat("terra", "#b56a48", .85, bump=(40, .3, "noise")); SOIL = mat("soil", "#2c211a", 1)
STEEL = mat("steel", "#cfd2d3", .25, 1); PAPER = mat("paper", "#f7f3ea", .7); WETBEIGE = mat("wetbeige", "#d6bd9c", .18, coat=.8); RUGM = mat("rug", "#d9cdb9", 1, bump=(120, .8, "noise")); CUP = mat("cup", "#e9e4da", .3, coat=.4)
CUSH = mat("cush", "#c98a3c", .95, bump=(240, .35, "noise")); TRAY = mat("tray", "#3a3d40", .4); FOAM = mat("foam", "#d9c2a4", .55, bump=(300, .7, "noise")); BOOK1 = mat("b1", "#8d4b3b", .7); BOOK2 = mat("b2", "#31485a", .7)
SHADE = mat("shade", "#f3e7d3", .9); SHADE.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 0

def link(o, m=None, smooth=False):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def obj(name, bm, m, smooth=False, bevel=0, seg=3):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); C.objects.link(o); link(o, m, smooth)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"; [setattr(p, "use_smooth", True) for p in me.polygons]; o.modifiers.new("w", "WEIGHTED_NORMAL")
    return o
def box(name, m, x0, x1, y0, y1, z0, z1, bevel=.004, seg=3):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector(((x0 + x1) / 2 + v.co.x * (x1 - x0), (y0 + y1) / 2 + v.co.y * (y1 - y0), (z0 + z1) / 2 + v.co.z * (z1 - z0)))
    return obj(name, bm, m, bevel=bevel, seg=seg)
def lathe(name, m, prof, loc, seg=64):
    bm = bmesh.new(); vs = [bm.verts.new((r, 0, z)) for r, z in prof]; es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=seg, use_duplicate=False); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj(name, bm, m, True); o.location = loc
    e = o.modifiers.new("e", "EDGE_SPLIT"); e.split_angle = math.radians(38); return o
def tube(name, m, pts, r, res=8):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 5; sp = cu.splines.new("NURBS"); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = min(4, len(pts)); sp.resolution_u = res
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new(name, cu); C.objects.link(o); cu.materials.append(m); return o
def pillow(name, m, w, h, d, loc, rot, seed=0, plump=2.6, piping=False):
    """A stuffed cushion: superellipse outline, fat middle, soft wrinkles towards the corners."""
    bm = bmesh.new(); n = 56; grid = {}
    for s in (1, -1):
        for i in range(n + 1):
            for j in range(n + 1):
                u, v = i / n * 2 - 1, j / n * 2 - 1; edge = i in (0, n) or j in (0, n)
                if s < 0 and edge: grid[s, i, j] = grid[1, i, j]; continue
                f = (1 - abs(u) ** plump) ** .5 * (1 - abs(v) ** plump) ** .5; pull = 1 - .055 * (1 - v * v) * abs(u) ** 8; pv = 1 - .055 * (1 - u * u) * abs(v) ** 8
                k = noise.noise(Vector((u * 2.2, v * 2.2, seed + s * 3))) * .10 * f + noise.noise(Vector((u * 7 + v * 2, v * 7 - u * 2, seed))) * .035 * (1 - f) * (0 if edge else 1)
                grid[s, i, j] = bm.verts.new((u * w / 2 * pull, s * d / 2 * (f + k), v * h / 2 * pv))
        for i in range(n):
            for j in range(n):
                q = [grid[s, i, j], grid[s, i + 1, j], grid[s, i + 1, j + 1], grid[s, i, j + 1]]; bm.faces.new(q if s < 0 else q[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj(name, bm, m, True); o.location = loc; o.rotation_euler = rot; return o

# ---------- room: the wall is at y=0, the camera looks along +y, z is up ----------
X0, X1, H, D = -2.35, 2.9, 2.95, -5.4
wall = box("wall", WALL, X0 - .2, X1 + .2, 0, .2, 0, H, 0);
box("right", WHITE, X1, X1 + .2, D, 0, 0, H, 0); box("back", WHITE, X0, X1, D - .2, D, 0, H, 0); box("ceil", CEIL, X0 - .2, X1 + .2, D, .2, H, H + .2, 0)
# left wall with a tall window: sun and sky come through here
WY0, WY1, WZ0, WZ1 = -2.75, -.62, .28, 2.55
for a in ((D, WY0, 0, H), (WY1, 0.0, 0, H), (WY0, WY1, 0, WZ0), (WY0, WY1, WZ1, H)): box("left", WHITE, X0 - .22, X0, a[0], a[1], a[2], a[3], 0)
for k in range(4): y = WY0 + (WY1 - WY0) * k / 3; box("mull", WHITE, X0 - .13, X0 - .07, y - .028, y + .028, WZ0, WZ1)
for z in (WZ0 + .03, 1.12, 1.84, WZ1 - .03): box("bar", WHITE, X0 - .125, X0 - .075, WY0, WY1, z - .024, z + .024)
# floor: oak herringbone
def plank(i):
    m = OAK.copy(); r = random.Random(i); k = .72 + r.random() * .5; c = lin("#a87a4d"); b = m.node_tree.nodes["Principled BSDF"]; t = m.node_tree; n = t.nodes
    w = n.new("ShaderNodeTexNoise"); w.inputs["Scale"].default_value = 3; w.inputs["Detail"].default_value = 8; mp = n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.2, 22, 1); tc = n.new("ShaderNodeTexCoord"); rp = n.new("ShaderNodeValToRGB")
    rp.color_ramp.elements[0].position = .3; rp.color_ramp.elements[1].position = .75; rp.color_ramp.elements[0].color = (c[0] * k * .62, c[1] * k * .55, c[2] * k * .5, 1); rp.color_ramp.elements[1].color = (c[0] * k * 1.12, c[1] * k * 1.1, c[2] * k * 1.05, 1)
    t.links.new(tc.outputs["Object"], mp.inputs[0]); t.links.new(mp.outputs[0], w.inputs[0]); t.links.new(w.outputs[0], rp.inputs[0]); t.links.new(rp.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .38 + r.random() * .12; return m
woods = [plank(i) for i in range(7)]; pw, pl = .105, .63; me = bpy.data.meshes.new("plank"); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
for v in bm.verts: v.co = Vector((v.co.x * (pl - .002), v.co.y * (pw - .002), v.co.z * .02))
bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.0012, segments=1); bm.to_mesh(me); bm.free(); meshes = []
for w in woods: k = me.copy(); k.materials.append(w); meshes.append(k)
step = pw * math.sqrt(2)
for col in range(-6, 8):
    for row in range(-46, 6):
        for s in (0, 1):
            x = col * pl * math.sqrt(2) * 1.0 + (s * (pl + 0) / math.sqrt(2)); y = row * step + s * 0.0
            if not (X0 - .6 < x < X1 + .6 and D - .5 < y < .6): continue
            o = bpy.data.objects.new("p", random.choice(meshes)); C.objects.link(o); o.rotation_euler[2] = math.radians(45 if s == 0 else -45); o.location = (x + random.random() * .0005, y + (pw / math.sqrt(2) if s else 0), -.01 + random.random() * .0008)
box("under", BLACK, X0, X1, D, 0, -.06, -.022, 0)
# mouldings
box("skirt", WHITE, X0, X1, -.022, 0, 0, .15, .006); box("skirt2", WHITE, X0, X1, -.03, 0, 0, .03, .008)
for i, (d, z) in enumerate(((.05, .03), (.085, .055), (.12, .075))): box("cornice", CEIL, X0, X1, -d, 0, H - .16 + i * .045, H - .11 + i * .055, .012, 5)
# linen curtain at the window's wall end, just inside the picture
bm = bmesh.new(); n, k = 150, 26; g = []
for j in range(k + 1):
    z = .02 + (2.72 - .02) * j / k; row = []
    for i in range(n + 1):
        t = i / n; fold = math.sin(t * math.tau * 6.5 + math.sin(j * .12) * .4) * (.045 + .012 * math.sin(j * .3 + t * 9)); row.append(bm.verts.new((X0 + .12 + fold, -.55 + t * .47 + .01 * math.sin(j * .25), z)))
    g.append(row)
for j in range(k):
    for i in range(n): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
obj("curtain", bm, LINEN, True); tube("rod", BRASS, [(X0 + .12, -3, 2.74), (X0 + .12, -1.5, 2.74), (X0 + .12, -.05, 2.74)], .011)

# ---------- sofa ----------
sx, sw, sy = .30, 1.86, -.10       # centre, width, back
box("base", SOFA, sx - sw / 2 + .04, sx + sw / 2 - .04, sy - .84, sy - .06, .15, .30, .03, 5)
for s in (-1, 1): o = box("arm", SOFA, sx + s * (sw / 2) - .10, sx + s * (sw / 2) + .10, sy - .88, sy - .02, .14, .60, .075, 8)
box("backf", SOFA, sx - sw / 2 + .06, sx + sw / 2 - .06, sy - .20, sy, .15, .78, .07, 8)
for s in (-1, 1):
    o = pillow("seat", SOFA, .84, .74, .23, (sx + s * .415, sy - .55, .395), (math.radians(90), 0, 0), seed=s, plump=9)
    o = pillow("bk", SOFA, .84, .50, .25, (sx + s * .415, sy - .27, .70), (math.radians(-13), 0, 0), seed=s + 5, plump=5)
for a in ((-1, -1), (1, -1), (-1, 1), (1, 1)): lathe("leg", OAK, [(0, 0), (.016, 0), (.024, .15), (0, .15)], (sx + a[0] * (sw / 2 - .1), sy - .45 + a[1] * .33, 0), 24)
pillow("c1", CUSH, .47, .47, .17, (sx - .60, sy - .47, .73), (math.radians(-20), math.radians(8), math.radians(10)), 11, 2.2)
pillow("c2", LINEN, .42, .42, .16, (sx - .27, sy - .50, .70), (math.radians(-24), math.radians(-9), math.radians(-6)), 14, 2.2)
# throw over the right arm
bm = bmesh.new(); g = []; ax = sx + sw / 2
for i in range(31):
    t = i / 30; a = math.pi * min(1, max(0, (t - .32) / .36));
    if t < .32: x, z = -.125, .34 + t / .32 * .19
    elif t < .68: x, z = -.125 * math.cos(a), .53 + .092 * math.sin(a)
    else: x, z = .125, .53 - (t - .68) / .32 * .36
    g.append([bm.verts.new((ax + x * (1 + .05 * math.sin(j * .9)), sy - .74 + j * .0165 + .006 * math.sin(i * .5), z + .004 * math.sin(j * 1.3 + i * .4))) for j in range(27)])
for i in range(30):
    for j in range(26): bm.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
o = obj("throw", bm, RUGM, True); o.modifiers.new("s", "SOLIDIFY").thickness = .012

# ---------- floor lamp (left), plant (right) ----------
lx, ly = -.93, -.36
lathe("lbase", BRASS, [(0, 0), (.14, 0), (.14, .012), (.02, .022), (.011, .04), (.011, 1.52), (0, 1.52)], (lx, ly, 0))
sh = lathe("lshade", SHADE, [(.215, 1.36), (.15, 1.68)], (lx, ly, 0), 96); sh.modifiers.new("s", "SOLIDIFY").thickness = .003
t = SHADE.node_tree; tl = t.nodes.new("ShaderNodeBsdfTranslucent"); tl.inputs[0].default_value = lin("#f3dcb8"); mx = t.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value = .55; out = t.nodes["Material Output"]
t.links.new(t.nodes["Principled BSDF"].outputs[0], mx.inputs[1]); t.links.new(tl.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], out.inputs[0])
px, py = 1.66, -.5
lathe("pot", TERRA, [(0, 0), (.13, 0), (.175, .30), (.19, .30), (.19, .335), (.165, .335), (.16, .28), (0, .28)], (px, py, 0)); lathe("soil", SOIL, [(0, .295), (.162, .295)], (px, py, 0))
def leaf(base, yaw, tilt, L, W):
    bm = bmesh.new(); g = []; n = 14
    for i in range(n + 1):
        t = i / n; w = W * math.sin(math.pi * min(1, t * .97 + .03)) ** .75 * (1 - .25 * t); bend = tilt - t * 1.15; row = []
        for j in range(-4, 5): u = j / 4; row.append(bm.verts.new((u * w / 2, L * t, .16 * abs(u) * w - .02 * math.sin(t * 20) * abs(u))))
        g.append(row)
    for i in range(n):
        for j in range(8): bm.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
    for v in bm.verts: t = v.co.y / L; a = tilt - t * .75; v.co = Vector((v.co.x, L * t * math.cos(a), L * t * math.sin(a) + v.co.z))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); o = obj("leaf", bm, LEAF, True); o.location = base; o.rotation_euler[2] = yaw
for st in range(4):                    # rubber plant: stems with leaves going up
    a = st * 1.7 + .4; tip = Vector((px + math.cos(a) * .16, py + math.sin(a) * .10, 1.05 + st * .19)); r0 = Vector((px + math.cos(a) * .04, py + math.sin(a) * .04, .28)); tube("stem", BOOK1, [r0, r0.lerp(tip, .5) + Vector((0, 0, .06)), tip], .009)
    for i in range(8): f = .28 + .72 * i / 7; b = r0.lerp(tip, f); yaw = i * 2.4 + st; dy = 1 if math.cos(yaw) < .55 else .45; leaf(b, yaw, .55 + f * .55, (.30 - .06 * f) * dy, .125)

# ---------- in front: rug, paint tin, tray and roller ----------
box("rug", RUGM, -1.05, 1.55, -2.45, -.62, 0, .014, .006)
bpy.context.view_layer.update()
tx, ty = -.52, -1.34
box("sheet", mat("kraft", "#b79468", .85), -.82, .26, -1.76, -1.10, .0145, .0175, .001)
tin = lathe("tin", STEEL, [(0, .0), (.112, .0), (.116, .006), (.112, .012), (.112, .232), (.117, .238), (.117, .25), (.108, .25), (.106, .232), (.106, .03)], (tx, ty, .018), 96)
lathe("paint", WETBEIGE, [(0, .222), (.1065, .222)], (tx, ty, .018), 64)
lathe("drip", WETBEIGE, [(.1125, .215), (.1175, .240), (.1185, .252), (.112, .2535), (.1055, .247)], (tx, ty, .018), 96)
for a, l, w in ((-1.9, .10, .02), (-1.2, .055, .014), (-1.55, .032, .012)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=1)
    for v in bm.verts: v.co = Vector((v.co.x * w / 2, v.co.y * .005, v.co.z * l / 2))
    o = obj("dr", bm, WETBEIGE, True); o.location = (tx + math.cos(a) * .114, ty + math.sin(a) * .114, .262 - l / 2); o.rotation_euler[2] = a + math.pi / 2
# label: wraps the front of the tin
LABEL = mat("label", "#f7f3ea", .55); img = os.path.join(os.path.dirname(os.path.abspath(__file__)), "label.png")
if os.path.exists(img): n = LABEL.node_tree; ti = n.nodes.new("ShaderNodeTexImage"); ti.image = bpy.data.images.load(img); n.links.new(ti.outputs[0], n.nodes["Principled BSDF"].inputs["Base Color"])
bm = bmesh.new(); uv = bm.loops.layers.uv.new(); g = [[bm.verts.new((math.cos(a) * .1128, math.sin(a) * .1128, z)) for z in (.03, .205)] for a in [-math.pi / 2 - 1.45 + 2.9 * i / 60 for i in range(61)]]
for i in range(60):
    f = bm.faces.new((g[i][0], g[i + 1][0], g[i + 1][1], g[i][1]))
    for l, q in zip(f.loops, ((i / 60, 0), ((i + 1) / 60, 0), ((i + 1) / 60, 1), (i / 60, 1))): l[uv].uv = q
o = obj("label", bm, LABEL, True); o.location = (tx, ty, .018)
tube("handle", STEEL, [(tx - .117, ty, .215), (tx - .125, ty - .10, .17), (tx - .05, ty - .165, .10), (tx + .05, ty - .165, .10), (tx + .125, ty - .10, .17), (tx + .117, ty, .215)], .0028)
# tray + roller
rx, ry = -.08, -1.42
for a in ((rx - .17, rx + .17, ry - .16, ry + .16, .018, .024), (rx - .175, rx - .165, ry - .16, ry + .16, .018, .062), (rx + .165, rx + .175, ry - .16, ry + .16, .018, .062), (rx - .17, rx + .17, ry + .155, ry + .165, .018, .062), (rx - .17, rx + .17, ry - .165, ry - .155, .018, .062)): box("tray", TRAY, *a, .003)
box("pool", WETBEIGE, rx - .163, rx + .163, ry - .153, ry + .153, .024, .031, .003)
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, radius1=.034, radius2=.034, depth=.225, segments=64); o = obj("roller", bm, FOAM, bevel=.006); o.rotation_euler = (0, math.radians(90), math.radians(-10)); o.location = (rx - .01, ry + .01, .066)
c, s_ = math.cos(math.radians(-10)), math.sin(math.radians(-10)); R = lambda x, y, z: (rx - .01 + x * c - y * s_, ry + .01 + x * s_ + y * c, z)
tube("frame", STEEL, [R(.112, 0, .066), R(.15, 0, .066), R(.155, -.02, .068), R(.155, -.08, .085), R(.10, -.11, .092), R(.03, -.125, .098), R(.01, -.16, .10), R(.0, -.21, .10)], .0036)
tube("grip", OAK, [R(0, -.20, .10), R(0, -.26, .099), R(0, -.33, .096)], .0145)
# books + cup on a small side table, right of the sofa's front
bpy.context.view_layer.update()

# ---------- camera ----------
cam = bpy.data.cameras.new("cam"); co = bpy.data.objects.new("cam", cam); C.objects.link(co); S.camera = co
co.location = (.12, -5.05, 1.20); co.rotation_euler = (math.radians(90), 0, 0)   # straight on, verticals stay vertical
W, HH = SIZE; cam.sensor_fit = "VERTICAL"; cam.sensor_height = 24; wide = W > HH
cam.lens = 24 / 2 / math.tan(math.radians(33.0) / 2) * 1.0; cam.shift_y = -.055; cam.shift_x = 0; cam.clip_start = .05

# ---------- render setup ----------
S.render.engine = "CYCLES"; cy = S.cycles; cy.device = "CPU"; cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = "OPENIMAGEDENOISE"
cy.max_bounces = 10; cy.diffuse_bounces = 7; cy.glossy_bounces = 3; cy.transmission_bounces = 4; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 6
S.render.resolution_x, S.render.resolution_y = W, HH; S.render.resolution_percentage = 100; S.view_settings.view_transform = "Raw" if False else "Standard"
S.render.image_settings.media_type = "IMAGE"; S.render.image_settings.file_format = "OPEN_EXR"; S.render.image_settings.color_depth = "16"; S.render.use_persistent_data = True; S.render.threads_mode = "AUTO"
world = bpy.data.worlds.new("w"); S.world = world; world.use_nodes = True; BG = world.node_tree.nodes["Background"]
# sky as an area light in the window (cleaner than lighting through a hole)
def light(kind, name, energy, loc, rot=(0, 0, 0), **k):
    l = bpy.data.lights.new(name, kind); l.energy = energy; [setattr(l, a, b) for a, b in k.items()]; o = bpy.data.objects.new(name, l); C.objects.link(o); o.location = loc; o.rotation_euler = rot; return o
sky = light("AREA", "sky", 260, (X0 - .3, (WY0 + WY1) / 2, (WZ0 + WZ1) / 2), (0, math.radians(-90), 0), shape="RECTANGLE", size=WZ1 - WZ0, size_y=WY1 - WY0); sky.visible_camera = False
bulb = light("POINT", "bulb", 38, (lx, ly, 1.50), shadow_soft_size=.045)
# a hidden second lamp behind the camera keeps the evening from going black
fill = light("AREA", "fill", 26, (1.5, -4.6, 2.6), (math.radians(38), 0, math.radians(-12)), shape="DISK", size=.7); fill.visible_camera = False
sun = light("SUN", "sun", 6, (0, 0, 5), angle=math.radians(.9))
def aim_sun(az, el):   # az: how far the light travels towards the painted wall, el: height of the sun
    d = Vector((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), -math.sin(el))); sun.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
def only(*on):
    for o in (sky, bulb, fill, sun): o.hide_render = o not in on
def paint(m, v): m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (v, v, v, 1)
def go(name):
    if ONLY and not any(name.startswith(q) for q in ONLY): return
    if os.path.exists(f"{OUT}/{name}.exr"): return
    t = time.time(); S.render.filepath = f"{OUT}/{name}.exr"; bpy.ops.render.render(write_still=True); print("RENDERED", name, round(time.time() - t, 1), flush=True)
BG.inputs[1].default_value = 0
# the sun's path over the afternoon: (hour, azimuth, elevation). The patch climbs the wall and slides right.
def sun_at(h): k = (h - 12) / 7.5; return math.radians(58 - 27 * k), math.radians(50 - 45 * k)
SPLIT = (("0", .0, .0), ("w", .8, .0), ("s", .0, .8))        # base, painted wall, painted sofa
def flat(name, table, default):      # flat colour picture: which pixel is wall, which is sofa
    old = {}
    for m in bpy.data.materials:
        if not m.node_tree: continue
        t = m.node_tree; out = t.nodes.get("Material Output"); 
        if not out or not out.inputs[0].links: continue
        old[m.name] = out.inputs[0].links[0].from_socket; e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*table.get(m.name, default), 1); t.links.new(e.outputs[0], out.inputs[0])
    only(); cy.use_denoising = False; go(name); cy.use_denoising = True
    for n, sock in old.items(): t = bpy.data.materials[n].node_tree; t.links.new(sock, t.nodes["Material Output"].inputs[0])
if __name__ == "__main__":
    big, spp = tuple(SIZE), SPP
    cy.samples = 16; flat("mask", {"wall": (1, 0, 0), "sofa": (0, 1, 0)}, (0, 0, 0))
    # where the sun lands, every quarter of an hour. White clay, no bounces.
    clay = mat("clay", (1, 1, 1, 1), 1); S.view_layers[0].material_override = clay; cy.max_bounces = 0; cy.use_denoising = False; cy.samples = 12
    S.render.resolution_x, S.render.resolution_y = 560, round(560 * big[1] / big[0]); only(sun); sun.data.energy = 6
    for i in range(32): aim_sun(*sun_at(12 + i * .25)); go(f"vis{i:02d}")
    S.view_layers[0].material_override = None; S.render.resolution_x, S.render.resolution_y = big; cy.use_denoising = True
    S.view_layers[0].use_pass_diffuse_color = True; cy.samples = spp
    for tag, w, so in SPLIT:
        paint(WALL, w); paint(SOFA, so); cy.max_bounces = 10; cy.samples = spp
        only(sky); go(f"sky_{tag}"); only(bulb, fill); go(f"lamp_{tag}")
        for h in (13, 16, 19): aim_sun(*sun_at(h)); only(sun); go(f"sun{h}_{tag}")
        cy.max_bounces = 0; cy.samples = 24
        for h in (13, 16, 19): aim_sun(*sun_at(h)); only(sun); go(f"dir{h}_{tag}")
    # plain colour of everything that is not painted
    flatA = S.view_layers[0]; cy.samples = 24
