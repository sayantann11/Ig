# Product pictures. python shop.py NAME VIEW SIZE SAMPLES OUT   writes OUT/NAME-VIEW.npz : light with the fabric black, and with it white.
# Any fabric colour is then  black + colour * (white - black)  so one render gives every colour (tint.py).
import sys, os, math, random; NAME, VIEW, SZ, SPP, OUT = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), sys.argv[5]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_o = OUT; from models import *; import numpy as np; OUT = _o
KIND = dict(mira="linen", golu="linen", tara="velvet", chhoti="linen", gol="boucle", tikki="linen", pebble="wood", thali="wood", neend="linen", savera="wood")[NAME]
WX, HX = [int(v) for v in SZ.split("x")]
F = mat("F", (.8, .8, .8, 1), .9); nt = F.node_tree; N = nt.nodes; B = N["Principled BSDF"]; lk = nt.links.new; mul = N.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.inputs[0].default_value = 1; TINT = mul.inputs[6]; TINT.default_value = (1, 1, 1, 1); lk(mul.outputs[2], B.inputs["Base Color"]); tc = N.new("ShaderNodeTexCoord"); co = tc.outputs["Object"]
def math_n(op, *a):
    m = N.new("ShaderNodeMath"); m.operation = op
    for i, v in enumerate(a): lk(v, m.inputs[i]) if hasattr(v, "links") else setattr(m.inputs[i], "default_value", v)
    return m.outputs[0]
def nz(scale, det=4, vec=None, rough=.5): t = N.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = scale; t.inputs["Detail"].default_value = det; t.inputs["Roughness"].default_value = rough; lk(vec or co, t.inputs["Vector"]); return t.outputs[0]
def grey(v, lo, hi): m = N.new("ShaderNodeMapRange"); lk(v, m.inputs[0]); m.inputs[3].default_value = lo; m.inputs[4].default_value = hi; return m.outputs[0]
def bump(v, st, dist): b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = st; b.inputs["Distance"].default_value = dist; lk(v, b.inputs["Height"]); lk(b.outputs[0], B.inputs["Normal"])
if KIND == "linen":
    fine = nz(620, 3); mid = nz(150, 4); bump(math_n("ADD", math_n("MULTIPLY", fine, .8), mid), .5, .0013); lk(grey(math_n("ADD", math_n("MULTIPLY", fine, .55), math_n("MULTIPLY", nz(34, 5), .45)), .50, 1.36), mul.inputs[7]); B.inputs["Sheen Weight"].default_value = .12
elif KIND == "boucle":
    v = N.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = 80; wv = N.new("ShaderNodeVectorMath"); wv.operation = "ADD"; nn = N.new("ShaderNodeTexNoise"); nn.inputs["Scale"].default_value = 60; lk(co, nn.inputs["Vector"]); sc = N.new("ShaderNodeVectorMath"); sc.operation = "SCALE"; sc.inputs[3].default_value = .012; lk(nn.outputs[1], sc.inputs[0]); lk(co, wv.inputs[0]); lk(sc.outputs[0], wv.inputs[1]); lk(wv.outputs[0], v.inputs["Vector"])
    inv = math_n("SUBTRACT", 1, math_n("MULTIPLY", v.outputs[0], 1.25)); bump(inv, 1, .006); lk(grey(inv, .74, 1.05), mul.inputs[7]); B.inputs["Sheen Weight"].default_value = .25
elif KIND == "velvet":
    n1 = nz(7, 3); bump(nz(420, 3), .25, .0008); lk(grey(n1, .62, 1.05), mul.inputs[7]); B.inputs["Roughness"].default_value = .8; B.inputs["Sheen Weight"].default_value = .75; B.inputs["Sheen Roughness"].default_value = .32; lk(mul.outputs[2], B.inputs["Sheen Tint"])
else:
    mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (22, 1.3, 22) if NAME != "savera" else (3, 3, 3); lk(co, mp.inputs[0]); g = nz(2.6, 9, mp.outputs[0], .62); mp2 = N.new("ShaderNodeMapping"); mp2.inputs["Scale"].default_value = (5, .5, 5); lk(co, mp2.inputs[0]); g2 = nz(1.6, 3, mp2.outputs[0]); lk(grey(math_n("ADD", math_n("MULTIPLY", g, .75), math_n("MULTIPLY", g2, .4)), .12, 1.35), mul.inputs[7]); bump(g, .12, .0015); B.inputs["Roughness"].default_value = .42; B.inputs["Coat Weight"].default_value = .12; B.inputs["Coat Roughness"].default_value = .35
W = mat("oakl", "#a9794b", .45, coat=.1) if NAME in ("mira", "chhoti", "tikki", "golu") else mat("brassl", "#c39a5c", .3, 1) if NAME == "tara" else mat("walnut", "#5a3a26", .45, coat=.15)
if NAME == "chhoti" or NAME == "tikki":
    t = W.node_tree; n = t.nodes; a = n.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value = 9; a.inputs["Detail"].default_value = 8; m2 = n.new("ShaderNodeMapping"); m2.inputs["Scale"].default_value = (9, 9, 1.2); c2 = n.new("ShaderNodeTexCoord"); r = n.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .72; r.color_ramp.elements[0].color = lin("#8a5c34"); r.color_ramp.elements[1].color = lin("#bd8d5b"); t.links.new(c2.outputs["Object"], m2.inputs[0]); t.links.new(m2.outputs[0], a.inputs[0]); t.links.new(a.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], n["Principled BSDF"].inputs["Base Color"])
K = mat("K", dict(mira="#d9b06a", golu="#d9b98a", tara="#d8bd98", chhoti="#dcc39a", gol="#c79a63", neend="#b9774f", savera="#8f9b78").get(NAME, "#ddd0b8"), .95, bump=(230, .35, "noise"), sheen=.15)
def weave(m, k=1150, st=.5):
    t = m.node_tree; n = t.nodes; b = n["Principled BSDF"]; c = n.new("ShaderNodeTexCoord"); s = n.new("ShaderNodeSeparateXYZ"); t.links.new(c.outputs["Object"], s.inputs[0]); o = []
    for i in range(3):
        a = n.new("ShaderNodeMath"); a.operation = "MULTIPLY"; a.inputs[1].default_value = k; t.links.new(s.outputs[i], a.inputs[0]); q = n.new("ShaderNodeMath"); q.operation = "SINE"; t.links.new(a.outputs[0], q.inputs[0]); o.append(q.outputs[0])
    p = []
    for i, j in ((0, 1), (0, 2), (1, 2)): q = n.new("ShaderNodeMath"); q.operation = "MULTIPLY"; t.links.new(o[i], q.inputs[0]); t.links.new(o[j], q.inputs[1]); p.append(q.outputs[0])
    a = n.new("ShaderNodeMath"); t.links.new(p[0], a.inputs[0]); t.links.new(p[1], a.inputs[1]); f = n.new("ShaderNodeMath"); t.links.new(a.outputs[0], f.inputs[0]); t.links.new(p[2], f.inputs[1]); bp = n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = st; bp.inputs["Distance"].default_value = .0006; t.links.new(f.outputs[0], bp.inputs["Height"]); t.links.new(bp.outputs[0], b.inputs["Normal"])
for m in (K, WHITE_L, LINEN_W): weave(m, st=.5 if m is K else .25)
parts, (L, D, H) = ALL[NAME](F, W, K); random.seed(5)
if VIEW == "macro":
    for o in parts:
        if o.name.startswith("cu"): o.hide_render = True
root = bpy.data.objects.new("root", None); C.objects.link(root)
for o in parts: o.parent = root
bed = NAME in ("neend", "savera"); gap = .10 if not bed else .03; root.rotation_euler[2] = math.radians(-90); root.location = (0, -D / 2 - gap - (.55 if NAME in ("gol", "tikki", "pebble", "thali") else 0), .012 if NAME in ("mira", "golu", "tara", "chhoti", "pebble", "gol") else 0)
if NAME == "gol" and VIEW == "main": root.rotation_euler[2] = math.radians(-62)
if NAME == "tikki" and VIEW == "main": root.rotation_euler[2] = math.radians(-55)
# ---------- the set: plaster wall, oak boards, a low sun through a window ----------
PLA = mat("pla", dict(mira="#d9c3a5", golu="#c9cbb8", tara="#d8b7a0", chhoti="#dccfb8", gol="#cdb79c", tikki="#d6c8ae", pebble="#d3c6b2", thali="#c9b79c", neend="#cfc3b2", savera="#c6c8b6")[NAME], .92, bump=(14, .10, "noise"))
box("wall", PLA, -11, 7, 0, .1, 0, 4, 0); box("skirt", mat("sk", "#e9dfcf", .6), -5, 5, -.016, 0, 0, .13, .005)
def boards():
    for i in range(46):
        y = -i * .16; x = -5 + (i * 1.37) % 2.2 - 2.2; j = 0
        while x < 5:
            m = random.choice(WD); o = box("bd", m, x, x + 2.198, y - .159, y, -.02, 0, .0012, 1); x += 2.2; j += 1
WD = []
for i in range(6):
    m = mat(f"wd{i}", "#b08556", .42); t = m.node_tree; n = t.nodes; a = n.new("ShaderNodeTexNoise"); a.inputs["Scale"].default_value = 3; a.inputs["Detail"].default_value = 9; mp3 = n.new("ShaderNodeMapping"); mp3.inputs["Scale"].default_value = (.9, 16, 1); mp3.inputs["Location"].default_value = (i * 3.3, i, 0); c3 = n.new("ShaderNodeTexCoord"); r = n.new("ShaderNodeValToRGB"); f = .86 + .05 * i; c0, c1 = lin("#8f6640"), lin("#c49a6b"); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .72; r.color_ramp.elements[0].color = (c0[0] * f, c0[1] * f, c0[2] * f, 1); r.color_ramp.elements[1].color = (c1[0] * f, c1[1] * f, c1[2] * f, 1); t.links.new(c3.outputs["Object"], mp3.inputs[0]); t.links.new(mp3.outputs[0], a.inputs[0]); t.links.new(a.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], n["Principled BSDF"].inputs["Base Color"]); WD.append(m)
boards()
RUG = mat("rg", dict(golu="#c9b08c", tara="#b9a78c", neend="#a89a84", savera="#b98f66").get(NAME, "#e2d8c6"), 1, bump=(150, .9, "noise"))
if NAME in ("mira", "golu", "tara", "chhoti"): box("rug", RUG, -L / 2 - .25, L / 2 + .25, -2.6, -.35, 0, .012, .005)
if NAME in ("pebble", "gol"): o = lathe("rug", RUG, [(0, 0), (1.12, 0), (1.13, .006), (1.12, .012), (0, .012)], (0, root.location.y, 0), 96)
if bed: box("rug", RUG, -1.5, 1.5, -2.75, -1.1, 0, .012, .005)
def plant(x, y, s=1.0, seed=1):
    r = random.Random(seed); lathe("pot", TERRA, [(0, 0), (.13 * s, 0), (.17 * s, .27 * s), (.18 * s, .30 * s), (.165 * s, .30 * s), (.15 * s, .26 * s), (0, .26 * s)], (x, y, 0), 48)
    for i in range(24):
        a = r.random() * math.tau; l = (.55 + r.random() * .75) * s; out = (.18 + r.random() * .42) * s; bm = bmesh.new(); n = 14; prev = None
        for j in range(n + 1):
            t = j / n; w = .055 * s * math.sin(math.pi * min(1, t * .93 + .07)) ** .8 * (1 if t > .25 else t * 4 * .8 + .05); px = out * t ** 1.6; pz = .27 * s + l * (t - .42 * t ** 3); row = [bm.verts.new((px, w * u, pz + abs(u) * w * .35)) for u in (-1, 0, 1)]
            if prev: [bm.faces.new((prev[k], prev[k + 1], row[k + 1], row[k])) for k in (0, 1)]
            prev = row
        o = obj("leaf", bm, LEAF, True); o.location = (x, y, 0); o.rotation_euler[2] = a
def frame(x, z, w, h, cols):
    box("fr", mat("frm", "#7a5636", .5), x - w / 2, x + w / 2, -.03, 0, z, z + h, .004); box("pp", PAPER, x - w / 2 + .02, x + w / 2 - .02, -.033, -.028, z + .02, z + h - .02, 0); random.seed(2)
    for i, c in enumerate(cols): u = x + (i - 1) * w * .13; r = w * (.27 - i * .04); bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=64, radius=r); o = obj("ci", bm, mat("c" + c, c, .9)); o.rotation_euler[0] = math.radians(90); o.location = (u, -.0345 - i * .0006, z + h * (.38 + .13 * i))
def lamp(x, y):
    lathe("lf", BRASS, [(0, 0), (.13, 0), (.13, .018), (.012, .024), (.012, 1.42), (0, 1.42)], (x, y, 0), 40); sh = mat("lsh", "#f0dfc0", .9); lathe("ls", sh, [(.20, 1.30), (.14, 1.62), (.138, 1.62), (.198, 1.30)], (x, y, 0), 64); l = bpy.data.lights.new("b", "POINT"); l.energy = 9; l.color = (1, .72, .42); l.shadow_soft_size = .05; o = bpy.data.objects.new("b", l); o.location = (x, y, 1.45); C.objects.link(o)
if NAME == "mira": plant(-1.42, -.32, 1.0, 3); frame(.35, 1.25, .62, .78, ["#c4582f", "#e0b25e", "#6c7a55"])
if NAME == "golu": lamp(1.42, -.32); frame(-.45, 1.32, .5, .66, ["#2f4a40", "#d2a45a", "#b4593b"]); frame(.15, 1.32, .5, .66, ["#d2a45a", "#7d8f7a", "#22352f"])
if NAME == "tara": lamp(-1.45, -.30); plant(1.52, -.32, .85, 6)
if NAME == "chhoti": plant(1.12, -.32, 1.0, 9); frame(-.1, 1.22, .6, .6, ["#35586f", "#e2b768", "#a84e31"])
if NAME == "gol": lamp(-.72, -.45); plant(.92, -.40, .9, 4)
if NAME == "neend":
    for s in (-1, 1): box("ns", mat("nsw", "#6a4730", .45), s * 1.18 - .22, s * 1.18 + .22, -.46, -.03, 0, .46, .02, 5)
    lathe("vb", CUP, [(0, .46), (.06, .46), (.085, .54), (.07, .64), (.03, .70), (.035, .72), (0, .72)], (-1.18, -.25, 0), 48); lathe("ls2", mat("ls2", "#f1e3c8", .9), [(.15, .72), (.10, .92), (.098, .92), (.148, .72)], (1.18, -.25, 0), 64); lathe("lb", BRASS, [(0, .46), (.06, .46), (.06, .47), (.01, .48), (.01, .8), (0, .8)], (1.18, -.25, 0), 32)
if NAME == "savera":
    lathe("st", mat("stw", "#8a5f3c", .45), [(0, 0), (.17, 0), (.18, .01), (.18, .42), (.17, .43), (0, .43)], (1.13, -.32, 0), 64); lathe("vb", CUP, [(0, .43), (.05, .43), (.08, .52), (.06, .63), (.028, .69), (.034, .71), (0, .71)], (1.13, -.32, 0), 48); plant(-1.22, -.32, 1.0, 12); frame(0, 1.35, .9, .6, ["#d9a860", "#b96a44", "#6f7f66"])
def cup(x, y, z): lathe("cu", CUP, [(0, 0), (.028, 0), (.04, .02), (.043, .075), (.040, .075), (.036, .02), (0, .012)], (x, y, z), 48)
if NAME == "pebble": y = root.location.y; [box("bk", m, -.30 + i * .01, -.06 + i * .012, y - .06, y + .12, .372 + i * .027, .398 + i * .027, .003) for i, m in enumerate((BOOK1, BOOK2))]; lathe("vv", CUP, [(0, 0), (.05, 0), (.085, .06), (.075, .14), (.03, .19), (.038, .21), (0, .21)], (.18, y + .04, .372), 56); cup(.33, y - .12, .372); plant(1.15, -.38, 1.05, 5)
if NAME == "thali":
    y = root.location.y; F2 = mat("f2", "#e4d9c6", .95, bump=(230, .3, "noise")); OK = mat("ok", "#9b6c42", .45)
    for ang, r in ((-152, .80), (-28, .80), (90, .74)): q, _ = tikki(F2, OK, K); e = bpy.data.objects.new("e", None); C.objects.link(e); [setattr(o, "parent", e) for o in q]; e.location = (r * math.cos(math.radians(ang)), y + r * math.sin(math.radians(ang)) * .92, 0); e.rotation_euler[2] = math.radians(ang + 180)
    lathe("bowl", CUP, [(0, 0), (.06, 0), (.15, .06), (.165, .085), (.155, .085), (.06, .015), (0, .012)], (0, y, .75), 64); O = mat("orr", "#d8792b", .55, bump=(120, .15, "noise")); [lathe("or", O, [(0, 0)] + [(.037 * math.sin(math.radians(a)), .037 - .037 * math.cos(math.radians(a))) for a in range(12, 180, 12)] + [(0, .074)], (x, y + yy, .775 + z), 32) for x, yy, z in ((-.05, .01, 0), (.045, .03, 0), (.0, -.05, 0), (0, .01, .055))]; frame(0, 1.35, .7, .85, ["#b4593b", "#e0b25e", "#51614c"])
if NAME == "tikki": plant(-.85, -.36, 1.0, 7)
# light
def area(loc, to, size, power, col): l = bpy.data.lights.new("a", "AREA"); l.energy = power; l.color = col; l.shape = "RECTANGLE"; l.size, l.size_y = size; o = bpy.data.objects.new("a", l); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); C.objects.link(o); return o
area((-3.6, -3.0, 2.3), (0, -.5, .5), (2.2, 2.2), 165, (1, .95, .88)); area((3.2, -4.2, 2.6), (0, -.4, .6), (3, 3), 42, (.86, .92, 1)); area((0, -5.2, 3.6), (0, -.5, .4), (4, 1.5), 40, (1, .97, .93))
sun = bpy.data.lights.new("s", "SUN"); sun.energy = 2.6; sun.angle = math.radians(1.6); sun.color = (1, .84, .62); so = bpy.data.objects.new("s", sun); so.rotation_euler = Vector((1.0, .78, -.62)).to_track_quat("-Z", "Y").to_euler(); C.objects.link(so)
bk = BLACK                                   # a window's shadow on the wall
gx = -3.0
for a, b, c, d in ((-9, -2.62, -1, 6), (-1.05, 2, -1, 6), (-2.62, -1.05, 2.72, 6), (-2.62, -1.05, -1, 1.3), (-1.87, -1.81, 1.3, 2.72), (-2.62, -1.05, 1.98, 2.03)): o = box("gobo", bk, gx, gx + .02, a, b, c, d, 0); o.visible_camera = False; o.visible_diffuse = False; o.visible_glossy = False
for o in C.objects:
    if o.type == "LIGHT" and o.data.type == "AREA": pass
o = box("gobo", bk, -10.9, -10.88, -6.6, 2, -1, 12, 0); o.visible_camera = o.visible_diffuse = o.visible_glossy = False
world = bpy.data.worlds.new("w"); S.world = world; world.use_nodes = True; world.node_tree.nodes["Background"].inputs[0].default_value = (.93, .9, .85, 1); world.node_tree.nodes["Background"].inputs[1].default_value = .32
for o in list(C.objects):                    # gobos only shade the sun
    if o.name.startswith("gobo"): pass
cam = bpy.data.cameras.new("c"); c = bpy.data.objects.new("c", cam); C.objects.link(c); S.camera = c; cy0 = root.location.y; w = max(L, D * .7)
if VIEW == "main":
    big = L if not bed else 2.5; dist = {"gol": 2.75, "tikki": 2.45, "pebble": 2.75, "thali": 3.9}.get(NAME, (1.52 * big + .72) if not bed else 5.0); tgt = Vector((0, cy0 + (.1 if not bed else .1), {"gol": .44, "tikki": .46, "pebble": .36, "thali": .56}.get(NAME, .56 if not bed else .52))); az = {"pebble": 6, "thali": 5, "tikki": 0, "gol": 0}.get(NAME, 13 if not bed else 27); el = {"pebble": 21, "thali": 13, "gol": 11, "tikki": 10}.get(NAME, 9 if not bed else 19); cam.lens = 50
elif VIEW == "hero": dist = 5.2; tgt = Vector((-.72, cy0 + .1, .78)); az, el = 10, 8; cam.lens = 50; cam.sensor_height = 24
elif VIEW == "front": big = L; dist = 1.75 * max(big, 1.0) + 1.5; tgt = Vector((0, cy0, H * .62)); az, el = -24, 14; cam.lens = 58
else: dist = 1.35; tgt = {"mira": Vector((.78, -.62, .52)), "golu": Vector((.80, -.65, .56)), "tara": Vector((-.75, -.55, .55)), "chhoti": Vector((-.5, -.50, .50)), "gol": Vector((.1, cy0 - .1, .5)), "tikki": Vector((0, cy0, .60)), "pebble": Vector((.05, cy0, .34)), "thali": Vector((.0, cy0 - .3, .66)), "neend": Vector((-.42, -.30, .86)), "savera": Vector((-.45, -.3, .82))}[NAME]; az, el = 32, 24; cam.lens = 60
a, e = math.radians(az), math.radians(el); c.location = tgt + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist; c.rotation_euler = (tgt - c.location).to_track_quat("-Z", "Y").to_euler(); cam.sensor_fit = "VERTICAL" if WX > HX else "AUTO"
if VIEW == "macro": cam.dof.use_dof = True; cam.dof.focus_distance = dist; cam.dof.aperture_fstop = 5.6
S.render.engine = "CYCLES"; cy = S.cycles; cy.device = "CPU"; cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.use_denoising = True; cy.max_bounces = 6; cy.diffuse_bounces = 4; cy.sample_clamp_indirect = 6; cy.caustics_reflective = cy.caustics_refractive = False; S.render.use_persistent_data = True
S.render.resolution_x, S.render.resolution_y = WX, HX; S.view_settings.view_transform = "Raw"; S.render.image_settings.file_format = "OPEN_EXR"; S.render.image_settings.color_depth = "16"; res = []; os.makedirs(OUT, exist_ok=True)
for i, v in enumerate((0, 1)):
    TINT.default_value = (v, v, v, 1); f = f"{OUT}/{NAME}-{VIEW}-{i}.exr"; S.render.filepath = f; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f); im.colorspace_settings.name = "Non-Color"; res.append(np.array(im.pixels[:], "f4").reshape(HX, WX, 4)[::-1, :, :3].astype("f2")); os.remove(f)
np.savez(f"{OUT}/{NAME}-{VIEW}.npz", a=res[0], b=res[1]); print("OK", NAME, VIEW, flush=True)
