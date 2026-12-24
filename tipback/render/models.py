# The furniture itself. x = depth (front is +x), y = length, z = up, centred, standing on z = 0. Sizes in metres.
import sys, os, math, random
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "room.py")).read().split("# ---------- room: the wall")[0]
import bpy, bmesh
from mathutils import Vector, noise, Matrix
_a = sys.argv; sys.argv = ["room.py", "/tmp/helpers", "64x64", "8"]; exec(compile(SRC, "helpers", "exec")); sys.argv = _a
Q = 1.0                                   # mesh density: 1 for pictures, lower for the web model
def soft(name, m, x0, x1, y0, y1, z0, z1, r=.05, puff=.02, wrinkle=.004, seed=0, sides=(1, 1, 1)):
    """Upholstered block: rounded box, faces swell a little, tiny unevenness like real foam under cloth."""
    c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); h = Vector((x1 - x0, y1 - y0, z1 - z0)) / 2; r = min(r, *[v * .98 for v in h]); bm = bmesh.new(); n = max(5, int(34 * Q)); vs = {}
    def pt(a, b, s, u, v):
        k = 3 - a - b; p = Vector((0, 0, 0)); p[a] = u * h[a]; p[b] = v * h[b]; p[k] = s * h[k]; q = Vector([max(-h[i] + r, min(h[i] - r, p[i])) for i in range(3)]); d = p - q
        d = d.normalized() * r if d.length > 1e-9 else Vector((0, 0, 0)); o = q + d; nrm = d.normalized() if d.length > 1e-9 else Vector([s if i == k else 0 for i in range(3)])
        w = Vector([1 - min(1, abs(o[i] / h[i])) ** 2.4 for i in range(3)])
        for i in range(3): o[i] += (1 if nrm[i] > 0 else -1) * abs(nrm[i]) * puff * sides[i] * w[(i + 1) % 3] * w[(i + 2) % 3]
        return o + nrm * (noise.noise((o + c) * 3.2 + Vector((seed * 3.1, 0, 0))) * wrinkle * 1.1 + noise.noise((o + c) * 17 + Vector((0, seed, 0))) * wrinkle * .5)
    def sp(i): t = i / n * 2 - 1; return math.copysign(1 - (1 - abs(t)) ** 1.45, t)
    for a, b in ((0, 1), (1, 2), (2, 0)):
        for s in (1, -1):
            g = [[None] * (n + 1) for _ in range(n + 1)]
            for i in range(n + 1):
                for j in range(n + 1):
                    p = pt(a, b, s, sp(i), sp(j)); key = tuple(round(v * 2e4) for v in p); g[i][j] = vs.setdefault(key, None) or vs.__setitem__(key, bm.verts.new(p)) or vs[key]
            for i in range(n):
                for j in range(n):
                    q = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]]
                    if len(set(q)) == 4:
                        try: bm.faces.new(q)
                        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj(name, bm, m, True); o.location = c; return o
def piping(m, x0, x1, y0, y1, z, r=.05, t=.005, inset=.29):
    k = r * inset; x0 += k; x1 -= k; y0 += k; y1 -= k; R = r * .9; pts = []
    for cx, cy, a in ((x1 - R, y1 - R, 0), (x0 + R, y1 - R, 90), (x0 + R, y0 + R, 180), (x1 - R, y0 + R, 270)): pts += [(cx + R * math.cos(math.radians(a + d)), cy + R * math.sin(math.radians(a + d)), z) for d in (0, 30, 60, 90)]
    return tube("pipe", m, pts + pts[:2], t, 4)
def sweep(name, m, path, w, h, r, z0=0, puff=.0, cap=.09, nseg=None, wr=.004):
    """Rounded-rectangle section pulled along a flat path, with soft ends: curved backs and barrel chairs."""
    n = nseg or int(90 * Q) + 8; L = [0]
    for a, b in zip(path, path[1:]): L.append(L[-1] + math.dist(a, b))
    def at(s):
        i = max(0, min(len(L) - 2, next((k for k in range(len(L) - 1) if L[k + 1] >= s), len(L) - 2))); f = (s - L[i]) / (L[i + 1] - L[i]); return Vector((path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f, 0))
    sec = []; k = max(4, int(9 * Q))
    for cx, cz, a in ((w / 2 - r, h - r, 0), (-w / 2 + r, h - r, 90), (-w / 2 + r, r, 180), (w / 2 - r, r, 270)): sec += [(cx + r * math.cos(math.radians(a + 90 * j / k)), cz + r * math.sin(math.radians(a + 90 * j / k))) for j in range(k + 1)]
    ss = [cap * (1 - math.cos(j / 8 * math.pi / 2)) for j in range(9)]; ss = ss + [cap + (L[-1] - 2 * cap) * j / n for j in range(1, n)] + [L[-1] - v for v in ss[::-1]]; bm = bmesh.new(); rings = []
    for s in ss:
        e = min(s, L[-1] - s); g = 1 if e >= cap else math.sqrt(max(0, 1 - (1 - e / cap) ** 2)); lim = max(.0, g); p = at(s); d = (at(min(L[-1], s + .02)) - at(max(0, s - .02))).normalized(); nn = Vector((d.y, -d.x, 0)); ring = []
        inx = (1 - lim) * min(cap, w / 2)
        for u, v in sec:
            uu = math.copysign(max(0, abs(u) - inx), u) if u else 0; vv = v - max(0, (1 - lim) * cap - (h - v)) * 1.0 if v > h - cap else v; q = p + nn * uu + Vector((0, 0, vv)); bulge = puff * (1 - (2 * v / h - 1) ** 4); q += nn * math.copysign(bulge, u); q += nn * noise.noise(q * 6) * wr; ring.append(bm.verts.new(q + Vector((0, 0, z0))))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for j in range(len(a)): bm.faces.new((a[j], a[(j + 1) % len(a)], b[(j + 1) % len(a)], b[j]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(name, bm, m, True)
def tilt(o, deg, piv, axis="Y"):
    T = Matrix.Translation(Vector(piv)); bpy.context.view_layer.update(); o.matrix_world = T @ Matrix.Rotation(math.radians(deg), 4, axis) @ T.inverted() @ o.matrix_world; return o
def leg(m, x, y, h, r0=.014, r1=.024, dx=0, dy=0, seg=24):
    o = lathe("leg", m, [(0, 0), (r0 - .002, 0), (r0, .003), (r1, h), (0, h)], (x + dx, y + dy, 0), seg); d = Vector((-dx, -dy, h)); o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); return o
def path_u(D, L, R, x1):               # a U seen from above: down one arm, round the back, up the other
    p = [(x1, -L)]; p += [(-D + R - R * math.sin(math.radians(a)), -L + R - R * math.cos(math.radians(a))) for a in range(0, 91, 9)]; p += [(-D + R - R * math.cos(math.radians(a)), L - R + R * math.sin(math.radians(a))) for a in range(0, 91, 9)]; return p + [(x1, L)]
def scatter(m, s, x, y, z, rx, rz, seed): return pillow("cu", m, s, s, s * .46, (x, y, z), (math.radians(rx), 0, math.radians(90 + rz)), seed, 1.75)

def mira(F, W, K):                     # low two-seater, slim arms, loose cushions
    L, D, H = 2.10, .95, .78; x0, x1 = -D / 2, D / 2; aw = .15; p = [soft("base", F, x0 + .02, x1 - .03, -L / 2 + .02, L / 2 - .02, .16, .31, .025, 0, .001)]; q = L / 2 - aw
    for s in (-1, 1): p.append(soft("arm", F, x0, x1, *sorted((s * L / 2, s * q)), .15, .60, .055, .008, .003, s))
    p.append(soft("back", F, x0, x0 + .19, -q + .0, q, .16, .74, .06, .006, .003))
    for s in (-1, 1):
        y = sorted((s * .004, s * (q - .004))); p.append(soft("seat", F, x0 + .19, x1 + .012, *y, .30, .455, .045, .03, .005, s + 2)); p += [piping(F, x0 + .19, x1 + .012, *y, z, .05, .0045) for z in (.318, .437)]
        p.append(tilt(soft("bk", F, x0 + .15, x0 + .37, y[0] + .006, y[1] - .006, .44, H, .07, .03, .006, s + 7), -11, (x0 + .2, 0, .44)))
    p += [leg(W, a * (D / 2 - .10), b * (L / 2 - .14), .16, dx=a * .02, dy=b * .02) for a in (-1, 1) for b in (-1, 1)]
    p += [scatter(K, .47, .02, .66, .66, -20, -9, 11), scatter(K, .40, .07, .40, .61, -28, 12, 14)]; return p, (L, D, H)
def golu(F, W, K):                     # the fat one: big round arms you can lie on
    L, D, H = 2.20, 1.00, .90; x0, x1 = -D / 2, D / 2; aw = .29; q = L / 2 - aw; p = [soft("base", F, x0 + .04, x1 - .05, -L / 2 + .06, L / 2 - .06, .07, .32, .06, .0, .002)]
    for s in (-1, 1): p.append(soft("arm", F, x0 + .03, x1, *sorted((s * L / 2, s * (q - .02))), .05, .655, .138, .02, .007, s))
    p.append(soft("back", F, x0, x0 + .30, -L / 2 + .10, L / 2 - .10, .06, .84, .14, .015, .007))
    for s in (-1, 1): y = sorted((s * -.004, s * (q + .015))); p.append(soft("seat", F, x0 + .24, x1 + .03, *y, .27, .51, .10, .045, .010, s + 2)); p.append(tilt(soft("bk", F, x0 + .19, x0 + .49, *y, .46, H + .01, .13, .035, .008, s + 9), -10, (x0 + .25, 0, .5)))
    p += [leg(W, a * (D / 2 - .13), b * (L / 2 - .17), .08, .03, .034) for a in (-1, 1) for b in (-1, 1)]; p.append(scatter(K, .50, .11, .60, .73, -22, -8, 21)); return p, (L, D, H)
def tara(F, W, K):                     # velvet shell of upright channels
    L, D, H = 2.25, .92, .80; w = .13; path = path_u(D / 2 - w / 2, L / 2 - w / 2, .30, D / 2 - .10); p = []; seg = [0]
    for a, b in zip(path, path[1:]): seg.append(seg[-1] + math.dist(a, b))
    n = 31; step = seg[-1] / n
    for i in range(n):
        s = (i + .5) * step; k = next(j for j in range(len(seg) - 1) if seg[j + 1] >= s); f = (s - seg[k]) / (seg[k + 1] - seg[k]); a, b = path[k], path[k + 1]; d = math.atan2(b[1] - a[1], b[0] - a[0]); back = 1 - min(1, abs(i - (n - 1) / 2) / 15.5) ** 3; h = .60 + (H - .60) * back
        o = soft("ch", F, -step / 2 - .006, step / 2 + .006, -w / 2, w / 2, .13, h, .056, .006, .002, i); o.location.x, o.location.y = a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f; o.rotation_euler[2] = d; p.append(o)
    p.append(soft("plinth", F, -D / 2 + .1, D / 2 - .05, -L / 2 + .09, L / 2 - .09, .12, .30, .05, 0, .001)); p.append(soft("seat", F, -D / 2 + .11, D / 2, -L / 2 + w - .01, L / 2 - w + .01, .27, .46, .075, .035, .006, 4)); p.append(piping(F, -D / 2 + .11, D / 2, -L / 2 + w - .01, L / 2 - w + .01, .435, .08, .004, .3))
    p += [leg(W, a * (D / 2 - .14), b * (L / 2 - .24), .13, .009, .016) for a in (-1, 1) for b in (-1, 1)]; p += [scatter(K, .44, .02, -.72, .65, -18, 10, 31), scatter(K, .44, .02, .74, .65, -18, -10, 33)]; return p, (L, D, H)
def chhoti(F, W, K):                   # small wooden-frame two-seater for narrow doors
    L, D, H = 1.50, .78, .80; x0, x1 = -D / 2, D / 2; t = .042; p = []
    for s in (-1, 1):
        y0, y1 = sorted((s * L / 2, s * (L / 2 - t))); p += [box("post", W, x1 - .10, x1 - .05, y0, y1, 0, .60, .012, 4), box("post", W, x0 + .03, x0 + .08, y0, y1, 0, .60, .012, 4), box("armr", W, x0, x1 - .01, y0 - .012, y1 + .012, .59, .625, .015, 5), box("rail", W, x0 + .05, x1 - .07, y0 + .006, y1 - .006, .20, .26, .008)]
        p += [box("slat", W, x0 + .15 + i * .088, x0 + .178 + i * .088, y0 + .012, y1 - .012, .25, .60, .005) for i in range(6)]
    p += [box("fr", W, x1 - .095, x1 - .055, -L / 2 + t, L / 2 - t, .20, .27, .008), box("fr", W, x0 + .035, x0 + .075, -L / 2 + t, L / 2 - t, .20, .27, .008), box("bt", W, x0 + .02, x0 + .055, -L / 2 + t, L / 2 - t, .62, .70, .012), box("deck", W, x0 + .06, x1 - .07, -L / 2 + t, L / 2 - t, .235, .255, .002)]
    q = L / 2 - t - .006
    for s in (-1, 1): y = sorted((s * .003, s * q)); p.append(soft("seat", F, x0 + .10, x1 + .0, *y, .255, .42, .05, .028, .005, s + 2)); p += [piping(F, x0 + .10, x1, *y, z, .055, .0045) for z in (.274, .401)]; p.append(tilt(soft("bk", F, x0 + .07, x0 + .25, *y, .415, H + .0, .07, .032, .008, s + 5), -10, (x0 + .15, 0, .42)))
    p.append(scatter(K, .42, .03, -.42, .60, -20, 9, 41)); return p, (L, D, H)
def gol(F, W, K):                      # round barrel chair in boucle
    L, D, H = .86, .84, .72; R = .335; arc = [(-.01 - R * math.cos(math.radians(a)), R * math.sin(math.radians(a))) for a in range(-128, 129, 4)]; p = [sweep("shell", F, arc, .17, H - .06, .082, .06, .012, .085, wr=.006)]
    bm = bmesh.new(); o = lathe("seat", F, [(0, .09), (.28, .09), (.33, .105), (.35, .14), (.352, .36), (.345, .405), (.31, .432), (.2, .447), (0, .452)], (.035, 0, 0), 72); p.append(o); bm.free(); p.append(lathe("foot", W, [(0, 0), (.33, 0), (.335, .005), (.335, .075), (0, .075)], (0, 0, 0), 72)); p.append(scatter(K, .40, -.06, .02, .60, -17, 4, 51)); return p, (L, D, H)
def tikki(F, W, K):                    # dining chair
    L, D, H = .50, .54, .80; p = [soft("seat", F, -.23, .24, -.235, .235, .43, .505, .036, .016, .002, 3), box("ring", W, -.20, .20, -.20, .20, .395, .435, .02, 5)]
    arc = [(-.02 - .235 * math.cos(math.radians(a)), .245 * math.sin(math.radians(a))) for a in range(-78, 79, 4)]; p.append(sweep("bk", F, arc, .05, .20, .0245, .60, .006, .05, wr=.002)); p += [leg(W, a * .17, b * .175, .41, .010, .019, a * .045, b * .035) for a, b in ((1, 1), (1, -1))]
    p += [tube("bl", W, [(-.235, b * .215, 0), (-.19, b * .185, .4), (-.20, b * .175, .60), (-.225, b * .150, .74)], .0155, 14) for b in (1, -1)]; return p, (L, D, H)
def pebble(F, W, K):                   # coffee table, stone-shaped top on three drums
    L, D, H = 1.15, .68, .36; bm = bmesh.new(); n = 160; ring = [(D / 2 * (1 + .07 * math.sin(2 * a + .6)) * math.copysign(abs(math.cos(a)) ** .86, math.cos(a)), L / 2 * (1 + .06 * math.cos(3 * a)) * math.copysign(abs(math.sin(a)) ** .86, math.sin(a))) for a in [math.tau * i / n for i in range(n)]]; prof = [(.93, .315), (.985, .322), (1, .338), (.985, .354), (.95, .36)]; rs = [[bm.verts.new((x * k, y * k, z)) for x, y in ring] for k, z in prof]
    for a, b in zip(rs, rs[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(rs[0][::-1]); bm.faces.new(rs[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); t = obj("top", bm, F, True); e = t.modifiers.new("e", "EDGE_SPLIT"); e.split_angle = math.radians(38)
    return [t] + [lathe("drum", F, [(0, 0), (.083, 0), (.088, .005), (.088, .32), (0, .32)], (x, y, 0), 64) for x, y in ((-.12, -.33), (.14, -.16), (-.02, .32))], (L, D, H)
def thali(F, W, K):                    # round dining table on a fluted drum
    R, H = .60, .75; p = [lathe("top", F, [(0, H - .035), (R - .03, H - .035), (R - .006, H - .024), (R, H - .012), (R - .006, H - .002), (R - .014, H), (0, H)], (0, 0, 0), 160), lathe("core", F, [(0, .0), (.215, .0), (.215, H - .04), (0, H - .04)], (0, 0, 0), 64), lathe("foot", F, [(0, 0), (.262, 0), (.27, .006), (.27, .028), (0, .028)], (0, 0, 0), 96)]
    p += [lathe("fl", F, [(0, .02), (.0165, .02), (.0165, H - .036), (0, H - .036)], (.215 * math.cos(a), .215 * math.sin(a), 0), 20) for a in [math.tau * i / 40 for i in range(40)]]; return p, (1.2, 1.2, H)
def drape(m, L, D, z, seed, over, x0, x1, thick=.045):
    """Real cloth: a duvet let fall over the mattress and settled."""
    me = bpy.data.meshes.new("mt"); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * D, v.co.y * L, v.co.z * .3 + z - .15))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.05, segments=4); bm.to_mesh(me); bm.free(); col = bpy.data.objects.new("mt", me); C.objects.link(col); col.modifiers.new("c", "COLLISION"); col.collision.thickness_outer = .012; col.collision.cloth_friction = 30
    bm = bmesh.new(); nx, ny = 88, 104; W2 = L / 2 + over; g = [[bm.verts.new((x0 + (x1 - x0) * i / nx, -W2 + 2 * W2 * j / ny, z + .07 + noise.noise(Vector((i * .09, j * .09, seed))) * .06)) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    o = obj("duvet", bm, m, True); c = o.modifiers.new("cl", "CLOTH"); s = c.settings; s.quality = 7; s.mass = .35; s.tension_stiffness = 12; s.bending_stiffness = 1.6; s.shrink_min = -.045; c.collision_settings.distance_min = .012; c.collision_settings.use_self_collision = False; c.point_cache.frame_end = 60
    for f in range(1, 61): S.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); me2 = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me2; bpy.data.objects.remove(col); S.frame_set(1)
    k = o.modifiers.new("s", "SOLIDIFY"); k.thickness = thick; k.offset = 1; u = o.modifiers.new("u", "SUBSURF"); u.levels = u.render_levels = 1
    for q in o.data.polygons: q.use_smooth = True
    return o
def bedding(L, D, z, seed, throw=None):
    w = WHITE_L; p = [soft("mat", w, -D / 2, D / 2, -L / 2, L / 2, z - .24, z, .05, .01, .002)]; p.append(drape(LINEN_W, L, D, z, seed, .26, -.42, D / 2 + .16)); hx = -D / 2
    for s in (-1, 1): p.append(pillow("pi", w, .70, .46, .20, (hx + .17, s * .39, z + .235), (math.radians(-27), 0, math.radians(90 + s * 2)), seed + s, 2.6)); p.append(pillow("pi", LINEN_W, .66, .44, .19, (hx + .33, s * .385, z + .20), (math.radians(-40), 0, math.radians(90 - s * 3)), seed + s + 4, 2.6))
    if throw: p.append(scatter(throw, .42, hx + .52, .05, z + .20, -42, 4, seed + 9))
    return p
def neend(F, W, K):                    # upholstered bed, tall soft channels
    L, D, H = 1.72, 2.16, 1.12; x0 = -D / 2; n = 9; st = (L + .04) / n; p = [soft("hb", F, x0 + .02, x0 + .15, -L / 2 - .02 + i * st, -L / 2 - .02 + (i + 1) * st, .08, H, .05, .012, .003, i) for i in range(n)]
    p += [soft("rail", F, x0 + .1, D / 2, *sorted((s * L / 2, s * (L / 2 - .09))), .08, .36, .04, .004, .002) for s in (-1, 1)] + [soft("end", F, D / 2 - .09, D / 2, -L / 2, L / 2, .08, .36, .04, .004, .002)]; p += [leg(W, a * (D / 2 - .16), b * (L / 2 - .16), .10, .022, .026) for a in (-1, 1) for b in (-1, 1)]
    q = bedding(L - .17, D - .26, .50, 3, K); 
    for o in q: o.location.x += .035
    return p + q, (L, D, H)
def savera(F, W, K):                   # wooden bed with a rounded slatted headboard
    L, D, H = 1.70, 2.14, 1.02; x0 = -D / 2; p = [box("rl", F, x0 + .04, D / 2, *sorted((s * L / 2, s * (L / 2 - .035))), .20, .36, .012, 4) for s in (-1, 1)] + [box("en", F, D / 2 - .035, D / 2, -L / 2, L / 2, .20, .36, .012, 4)]
    p += [box("po", F, x0, x0 + .055, *sorted((s * L / 2, s * (L / 2 - .055))), 0, H - .02, .02, 5) for s in (-1, 1)] + [box("tp", F, x0 - .003, x0 + .058, -L / 2 - .01, L / 2 + .01, H - .06, H, .024, 6), box("bt", F, x0 + .008, x0 + .045, -L / 2 + .05, L / 2 - .05, .36, .43, .01, 4)]
    n = 17; p += [lathe("sl", F, [(0, .42), (.013, .42), (.013, H - .05), (0, H - .05)], (x0 + .027, -L / 2 + .055 + (L - .11) * (i + .5) / n, 0), 18) for i in range(n)]; p += [box("lg", F, D / 2 - .075, D / 2 - .02, *sorted((s * (L / 2 - .02), s * (L / 2 - .075))), 0, .22, .014, 4) for s in (-1, 1)]
    q = bedding(L - .08, D - .14, .50, 8, K)
    for o in q: o.location.x += .035
    return p + q, (L, D, H)
WHITE_L = mat("wl", (.83, .82, .79, 1), .95, bump=(260, .12, "noise"), sheen=.1); LINEN_W = mat("lw", (.80, .765, .70, 1), .95, bump=(200, .16, "noise"), sheen=.1)
ALL = dict(mira=mira, golu=golu, tara=tara, chhoti=chhoti, gol=gol, tikki=tikki, pebble=pebble, thali=thali, neend=neend, savera=savera)
