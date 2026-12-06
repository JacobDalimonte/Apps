"""Wreck Rally car generator v2 for Blender (bpy).
Original stylised arcade-racer cars (sleek, glossy, liveried) built from the
game's own spec numbers. Exports one .glb per car with:
  car_body        body + cabin + trim (materials named for runtime recolour)
  decal*          UV-mapped patches the game paints numbers and logos onto
  wheel_*         four (or six) wheels sharing one mesh
  opt_*           optional parts the game shows or hides (armour, cage, wings...)
  A_*             empties marking where generic bolt-ons mount
Coordinates: Blender X forward, Y left, Z up. 1 unit = 10 game px.
"""
import bpy, bmesh, math, json, sys
from mathutils import Vector

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

MATS = {}
def mat(name, col, metal=0.0, rough=0.5, emit=None):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = 2.0
    MATS[name] = m
    return m

def srgb(h):
    h = h.lstrip('#')
    if len(h) == 3: h = ''.join(ch * 2 for ch in h)
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

def std_mats(col='#e3261b', stripe='#ffffff'):
    p = srgb(col)
    return dict(
        paint=mat('paint', p, 0.3, 0.32),
        paint2=mat('paint2', tuple(c * .35 for c in p), 0.3, 0.35),
        stripeC=mat('stripeC', srgb(stripe), 0.2, 0.35),
        stripeT=mat('stripeT', p, 0.3, 0.32),
        stripeS=mat('stripeS', p, 0.3, 0.32),
        trim=mat('trim', (0.035, 0.037, 0.042), 0.2, 0.55),
        glass=mat('glass', (0.02, 0.05, 0.09), 0.6, 0.08),
        chrome=mat('chrome', (0.9, 0.91, 0.93), 1.0, 0.12),
        gunmetal=mat('gunmetal', (0.12, 0.13, 0.14), 0.9, 0.35),
        steel=mat('steel', (0.42, 0.44, 0.47), 0.9, 0.38),
        rubber=mat('rubber', (0.018, 0.018, 0.02), 0.0, 0.85),
        rim=mat('rim', (0.62, 0.64, 0.68), 1.0, 0.22),
        caliper=mat('caliper', (0.8, 0.05, 0.03), 0.3, 0.4),
        head=mat('headlight', (1, 0.97, 0.85), 0, 0.1, emit=(1, 0.93, 0.7)),
        tail=mat('taillight', (0.6, 0.02, 0.01), 0, 0.15, emit=(1, 0.05, 0.02)),
        amber=mat('amber', (1, 0.45, 0.02), 0, 0.2, emit=(1, 0.4, 0.0)),
        plate=mat('plate', (0.92, 0.9, 0.8), 0, 0.5),
        well=mat('well', (0.01, 0.01, 0.012), 0, 0.9),
        kitP=mat('kitP', (0.12, 0.13, 0.15), 0.75, 0.45),
        kitA=mat('kitA', (1.0, 0.62, 0.02), 0.1, 0.45),
        kitR=mat('kitR', (0.6, 0.62, 0.64), 0.9, 0.3),
        decalL=mat('decalL', (1, 1, 1), 0, 0.4),
        decalR=mat('decalR', (1, 1, 1), 0, 0.4),
        decalH=mat('decalH', (1, 1, 1), 0, 0.4),
        glowU=mat('glowU', (0.2, 0.6, 1.0), 0, 0.5, emit=(0.2, 0.6, 1.0)),
        cyan=mat('glowcyan', (0.1, 0.9, 1.0), 0, 0.2, emit=(0.1, 0.85, 1.0)),
        purple=mat('glowpurple', (0.6, 0.3, 1.0), 0, 0.2, emit=(0.55, 0.25, 1.0)),
        hazard=mat('hazard', (1.0, 0.62, 0.02), 0.1, 0.45),
        green=mat('bingreen', (0.07, 0.25, 0.1), 0.3, 0.45),
        hay=mat('hay', (0.85, 0.65, 0.22), 0, 0.85),
        cone=mat('wafer', (0.75, 0.45, 0.15), 0, 0.7),
        pink=mat('icecream', (1.0, 0.5, 0.7), 0, 0.5),
        red=mat('cherry', (0.8, 0.02, 0.02), 0.1, 0.25),
        taxi=mat('taxisign', (1, 0.85, 0.2), 0, 0.3, emit=(1, 0.8, 0.15)),
        curtain=mat('curtain', (0.25, 0.08, 0.3), 0, 0.8),
        fire=mat('glowfire', (1, 0.4, 0.05), 0, 0.3, emit=(1, 0.35, 0.02)),
    )

def new_obj(name, bm, mats):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    for m in mats: me.materials.append(m)
    return ob

def smooth(ob, angle=40):
    for p in ob.data.polygons: p.use_smooth = True
    try:
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.shade_auto_smooth(angle=math.radians(angle))
    except Exception:
        pass

def apply_mods(ob):
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)

def rbox(name, sx, sy, sz, loc, m, bev=0.04, segs=3, rot=(0, 0, 0)):
    sx, sy, sz = max(abs(sx), .01), max(abs(sy), .01), max(abs(sz), .01)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
    ob = new_obj(name, bm, [m])
    ob.location = loc; ob.rotation_euler = rot
    if bev > 0:
        b = ob.modifiers.new('bev', 'BEVEL'); b.width = min(bev, min(sx, sy, sz) * .45); b.segments = segs; b.limit_method = 'NONE'
        apply_mods(ob)
    smooth(ob, 35)
    return ob

def cyl(name, r, depth, loc, m, axis='Y', verts=24, bev=0.0, segs=2, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    ob = new_obj(name, bm, [m])
    if axis == 'Y': ob.rotation_euler = (-math.pi / 2, 0, 0)
    elif axis == 'X': ob.rotation_euler = (0, math.pi / 2, 0)
    ob.location = loc
    if bev > 0:
        b = ob.modifiers.new('bev', 'BEVEL'); b.width = bev; b.segments = segs; b.limit_method = 'ANGLE'
        apply_mods(ob)
    smooth(ob, 40)
    return ob

def tube(a, b, r, m, verts=10):
    a, b = Vector(a), Vector(b); d = b - a
    c = cyl('tube', r, d.length, ((a + b) / 2)[:], m, axis='Z', verts=verts)
    c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
    return c

def sphere(name, r, loc, m, scale=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=r)
    ob = new_obj(name, bm, [m]); ob.location = loc; ob.scale = scale; smooth(ob, 80); return ob

def join(objs, name):
    objs = [o for o in objs if o]
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(objs) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active; ob.name = name
    return ob

# ---------------------------------------------------------------- body
BOXY = {'van', 'armored', 'pickup'}
g = lambda u: math.exp(-u * u)

def body_profile(sp):
    ty = sp.get('ty') or 'sedan'
    L = sp['l'] / 20; W = sp['w'] / 20 * 0.92
    nz = sp.get('nose', .2); tz = sp.get('tail', .1)
    T = sp.get('tier', .3)
    boxy = ty in BOXY; low = ty in ('hyper', 'super') or sp.get('spd', 0) >= 450
    sleek = not boxy
    W *= .95 + .1 * T
    L *= .9 + .24 * T
    aggr = T >= .74
    yb = (0.37 - .09 * T) if not low else (0.3 - .05 * T)
    H = (0.9 + .06 * T) if boxy else (0.5 if low else 0.6) * (1.08 - .16 * T)
    bulge = .5 + 1.6 * T
    six = sp['l'] >= 58
    wt = [.6, -.6] if not six else [.64, -.3, -.64]
    def width(t):
        w = 1.0
        if t > 0.55: u = (t - .55) / .45; w *= 1 - nz * .55 * u ** 2
        if t < -0.6: u = (-.6 - t) / .4; w *= 1 - tz * .5 * u ** 2
        if sleek:
            w *= 1 + bulge * (.05 * g((t - wt[0]) / .17) + .07 * g((t - wt[-1]) / .17) - .025 * g(t / .25))
        return W * w
    def top(t):
        h = H
        if t > 0.2:
            u = (t - .2) / .8; h -= (0.2 if boxy else (0.26 + nz * .3) * (1.25 if aggr else 1)) * u ** 1.5
        if t < -0.55:
            u = (-.55 - t) / .45; h -= (0.05 if boxy else 0.1) * u ** 2
        if sleek:
            h += bulge * (.04 * g((t - wt[0]) / .2) + .05 * g((t - wt[-1]) / .2))
        return yb + h
    return dict(L=L, W=W, yb=yb, H=H, width=width, top=top, boxy=boxy, low=low, sleek=sleek, ty=ty, wt=wt, T=T, aggr=aggr)

def section(z_w, ylo, yhi, n=24, sq=3.2, tumble=.14):
    pts = []
    yc = (ylo + yhi) / 2; hh = (yhi - ylo) / 2
    for i in range(n):
        a = 2 * math.pi * i / n
        c, s = math.cos(a), math.sin(a)
        z = z_w * math.copysign(abs(c) ** (2 / sq), c)
        y = yc + hh * math.copysign(abs(s) ** (2 / sq), s)
        k = max(0, (y - yc) / hh)
        z *= 1 - tumble * k ** 1.6
        pts.append((y, z))
    return pts

def wheel_radius(sp):
    return (0.33 + sp['w'] / 20 * 0.055) * (.9 + .16 * sp.get('tier', .3))

def build_body(sp, M):
    P = body_profile(sp); L = P['L']
    stealth = P['aggr'] and P['sleek']
    NS = 34; NR = 12 if stealth else 24
    bm = bmesh.new(); rings = []
    for i in range(NS):
        t = -1 + 2 * i / (NS - 1)
        x = t * L
        ylo = P['yb'] - 0.02
        w = P['width'](t); yhi = P['top'](t)
        if abs(t) > .9:
            u = (abs(t) - .9) / .1; k = 1 - .45 * u ** 2
            w *= .75 + .25 * k; yhi = ylo + (yhi - ylo) * (.82 + .18 * k)
        sq = 3.4 if P['boxy'] else 2.2 if stealth else 2.7
        ring = [bm.verts.new((x, z, y)) for (y, z) in section(w, ylo, yhi, NR, sq, .1 if P['boxy'] else .24)]
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(NR):
            bm.faces.new((a[i], a[(i + 1) % NR], b[(i + 1) % NR], b[i]))
    bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_obj('body', bm, [M['paint'], M['paint2'], M['stripeC'], M['stripeT'], M['stripeS'], M['trim'], M['well']])
    if stealth:
        b = ob.modifiers.new('bev', 'BEVEL'); b.width = .015; b.segments = 1; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(25)
    else:
        sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = 1
    apply_mods(ob)
    wr = wheel_radius(sp)
    wx = [t * L for t in P['wt']]
    cutters = []
    for x in wx:
        for sgn in (-1, 1):
            cutters.append(cyl('cut', wr + 0.08, P['W'], (x, sgn * P['W'] * .97, wr + .02), M['well'], verts=48))
    cut = join(cutters, 'cutters')
    bo = ob.modifiers.new('bool', 'BOOLEAN'); bo.operation = 'DIFFERENCE'; bo.object = cut; bo.solver = 'EXACT'
    apply_mods(ob)
    bpy.data.objects.remove(cut)
    W = P['W']; yb = P['yb']; H = P['H']
    for p in ob.data.polygons:
        c = p.center; n = p.normal
        xw = min(wx, key=lambda x: abs(c.x - x)); rv = Vector((xw - c.x, 0, (wr + .02) - c.z))
        inward = rv.length > 0 and n.dot(rv.normalized()) > .55 and rv.length < wr + .13 and abs(c.y) < W * .995
        if inward: p.material_index = 6
        elif c.z < yb + .05: p.material_index = 5
        elif c.z < yb + H * .3 and abs(n.z) < .7: p.material_index = 1
        elif n.z > .5 and abs(c.y) < W * .15: p.material_index = 2
        elif n.z > .45 and W * .2 < abs(c.y) < W * .3: p.material_index = 3
        elif abs(n.y) > .55 and yb + H * .38 < c.z < yb + H * .5: p.material_index = 4
    smooth(ob, 22 if stealth else 50)
    extra = []
    if P['boxy']:
        for x in wx:
            for sgn in (-1, 1):
                extra.append(arch_flare(x, wr + .02, wr + .1 + .04 * P['T'], sgn * (W * (.95 + .03 * P['T'])), sgn, M['trim']))
    return ob, P, extra, wx, wr

def arch_flare(x, zc, R, y, sgn, m):
    bm = bmesh.new(); n = 22; k = 8; rr = .05
    rings = []
    for i in range(n + 1):
        a = math.radians(-12 + 204 * i / n)
        ring = []
        for j in range(k):
            b = 2 * math.pi * j / k
            rad = R + rr * math.cos(b)
            ring.append(bm.verts.new((x + rad * math.cos(a), y + sgn * (rr * 1.6 * math.sin(b) + .02), zc + rad * math.sin(a))))
        rings.append(ring)
    for A, B in zip(rings, rings[1:]):
        for j in range(k):
            bm.faces.new((A[j], A[(j + 1) % k], B[(j + 1) % k], B[j]))
    bm.faces.new(rings[0]); bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_obj('flare', bm, [m]); smooth(ob, 60); return ob

def decal_patch(name, target, m, origin, size, axis, res=(24, 10)):
    """A UV-mapped grid shrink-wrapped onto the body so the game can paint
    numbers, flames and sponsor logos onto it."""
    bm = bmesh.new(); bm.loops.layers.uv.new('UVMap')
    bmesh.ops.create_grid(bm, x_segments=res[0], y_segments=res[1], size=.5, calc_uvs=True)
    flip = axis == 'Y' and origin[1] < 0
    ext = max(max(abs(v.co.x), abs(v.co.y)) for v in bm.verts) * 2
    for v in bm.verts:
        u, w = v.co.x / ext * size[0], v.co.y / ext * size[1]
        if axis == 'Y': v.co = Vector((-u if flip else u, 0, w))
        else: v.co = Vector((-w, u, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_obj(name, bm, [m])
    ob.location = origin
    sw = ob.modifiers.new('sw', 'SHRINKWRAP'); sw.target = target; sw.wrap_method = 'PROJECT'
    sw.use_project_x = False; sw.use_project_y = axis == 'Y'; sw.use_project_z = axis == 'Z'
    sw.use_negative_direction = True; sw.use_positive_direction = True; sw.offset = .012
    apply_mods(ob)
    # face normals must point away from the body
    me = ob.data
    out = Vector((0, 1 if origin[1] > 0 else -1, 0)) if axis == 'Y' else Vector((0, 0, 1))
    bm = bmesh.new(); bm.from_mesh(me)
    lim = abs(origin[1]) * .62 if axis == 'Y' else 2.2
    bad = [v for v in bm.verts if (abs(v.co.y + origin[1]) if axis == 'Y' else v.co.z + origin[2]) > lim]
    bmesh.ops.delete(bm, geom=bad, context='VERTS')
    if sum(f.normal.dot(out) for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    smooth(ob, 80)
    return ob

# ---------------------------------------------------------------- cabin
def build_cabin(sp, P, M):
    L = P['L']; W = P['W']; boxy = P['boxy']; low = P['low']; ty = P['ty']
    c0, c1 = sp['cab'][0] * L, sp['cab'][1] * L
    if P['aggr'] and P['sleek']:
        c0 -= L * .12; c1 -= L * .14
    if ty == 'van': c0 = -L * .92
    if sp.get('xt') == 'hearse': c0 = -L * .82
    cl = c1 - c0
    yb = max(P['top'](c0 / L), P['top'](c1 / L)) - 0.05
    yr = P['yb'] + P['H'] + (0.6 if ty == 'van' else 0.5 if boxy else 0.31 if low else 0.38)
    cw = W * (.86 if boxy else .62 if P['aggr'] else .76); rw = cw * (.95 if boxy else .62 if P['aggr'] else .7)
    f0 = c0 + cl * (.03 if boxy else .3); f1 = c1 - cl * (.1 if boxy else .45 if low else .38)
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in [
        (c0, -cw, yb), (c1, -cw, yb), (c1, cw, yb), (c0, cw, yb),
        (f0, -rw, yr), (f1, -rw, yr), (f1, rw, yr), (f0, rw, yr)]]
    for f in [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]:
        bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_obj('cabin', bm, [M['paint'], M['glass'], M['trim']])
    b = ob.modifiers.new('bev', 'BEVEL'); b.width = .14 if not boxy else .1; b.segments = 5; b.limit_method = 'NONE'
    apply_mods(ob)
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.faces.ensure_lookup_table()
    big = [f for f in bm.faces if f.calc_area() > .035 and abs(f.normal.z) < .85]
    bmesh.ops.inset_individual(bm, faces=big, thickness=.06, depth=-.014)
    for f in big: f.material_index = 1
    if P['T'] > .7:
        for f in bm.faces:
            if f.normal.z > .9 and f.material_index == 0: f.material_index = 2
    bm.to_mesh(ob.data); bm.free()
    smooth(ob, 30)
    parts = [ob]
    for s in (-1, 1):
        parts.append(rbox('mirror', .12, .14, .075, (c1 - cl * .08, s * (cw + .08), yb + .13), M['paint'], .04, 3))
        parts.append(rbox('mirrorarm', .06, .12, .04, (c1 - cl * .08, s * (cw + .03), yb + .1), M['trim'], .01, 1))
    C = dict(roof=(f0 + f1) / 2, roofz=yr, c0=c0, c1=c1, f0=f0, f1=f1, cw=cw, rw=rw, yb=yb)
    return parts, C

# ---------------------------------------------------------------- wheels
def ring(name, ro, ri, depth, y, m, seg=40):
    bm = bmesh.new(); prof = [(ri, -depth / 2), (ro, -depth / 2), (ro, depth / 2), (ri, depth / 2)]
    rings = [[bm.verts.new((r_ * math.cos(2 * math.pi * k / seg), y + yy, r_ * math.sin(2 * math.pi * k / seg))) for r_, yy in prof] for k in range(seg)]
    for k in range(seg):
        a, b = rings[k], rings[(k + 1) % seg]
        for i in range(4):
            bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = new_obj(name, bm, [m])
    b = ob.modifiers.new('bev', 'BEVEL'); b.width = .01; b.segments = 2; apply_mods(ob)
    smooth(ob, 40); return ob

def build_wheel(r, wdt, M, name='wheel', T=.3):
    parts = []
    bm = bmesh.new(); n = 10; prof = []
    for i in range(n + 1):
        a = -math.pi / 2 + math.pi * i / n
        rin = .66 + .16 * T
        prof.append((r * rin + r * (1 - rin) * (0.55 + .45 * math.cos(a)) ** .5, wdt / 2 * math.sin(a) * 1.02))
    seg = 44; rings = []
    for k in range(seg):
        th = 2 * math.pi * k / seg
        rings.append([bm.verts.new((rad * math.cos(th), y, rad * math.sin(th))) for rad, y in prof])
    for k in range(seg):
        a, b = rings[k], rings[(k + 1) % seg]
        for i in range(n):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    tire = new_obj('tire', bm, [M['rubber']]); smooth(tire, 60); parts.append(tire)
    for k in range(26):
        th = 2 * math.pi * k / 26
        for s in (-1, 1):
            blk = rbox('tread', .08, wdt * .34, .028, (0, 0, 0), M['rubber'], .015, 1)
            blk.location = ((r - .004) * math.cos(th), s * wdt * .2 + (.035 if k % 2 else -.035) * s, (r - .004) * math.sin(th))
            blk.rotation_euler = (0, -th + math.pi / 2, 0)
            parts.append(blk)
    rr = r * (.66 + .16 * T)  # rim radius grows as the sidewall gets thinner
    parts.append(cyl('disc', rr * .78, .03, (0, wdt * .05, 0), M['steel'], verts=28))
    if T > .15:
        parts.append(rbox('caliper', .1 + .1 * T, .07, .1, (rr * .55, wdt * .12, rr * .15), M['caliper'] if T > .5 else M['gunmetal'], .025, 2))
    parts.append(cyl('dish', rr * .97, .03, (0, -wdt * .05, 0), M['well'], verts=36))
    if T < .1:
        # cheap steel wheel: painted disc with holes and a little hubcap
        steel = mat('steelwheel', (0.08, 0.085, 0.09), 0.5, 0.5)
        parts.append(cyl('steeldisc', rr * .95, .05, (0, wdt * .3, 0), steel, verts=32, bev=.015))
        for k in range(6):
            th = 2 * math.pi * k / 6
            parts.append(cyl('hole', rr * .13, .06, (math.cos(th) * rr * .55, wdt * .31, math.sin(th) * rr * .55), M['well'], verts=12))
        parts.append(cyl('hubcap', rr * .3, .05, (0, wdt * .34, 0), M['chrome'], verts=20, bev=.02))
        return join(parts, name)
    parts.append(ring('lip', rr * 1.0, rr * .86, wdt * .1, wdt * .38, M['chrome']))
    ns = 5 if T < .45 else 10 if T < .8 else 14
    sw = .09 if ns == 5 else .045 if ns == 10 else .032
    for k in range(ns):
        th = 2 * math.pi * k / ns
        sp_ = rbox('spoke', rr * .76, sw, .05, (0, 0, 0), M['rim'], .012, 1)
        sp_.location = (math.cos(th) * rr * .52, wdt * .33, math.sin(th) * rr * .52)
        sp_.rotation_euler = (0, -th, 0)
        parts.append(sp_)
        if ns == 5:
            sp2 = rbox('spokeb', rr * .74, sw * .5, .05, (0, 0, 0), M['rim'], .01, 1)
            sp2.location = (math.cos(th + .22) * rr * .52, wdt * .31, math.sin(th + .22) * rr * .52); sp2.rotation_euler = (0, -th - .22, 0)
            parts.append(sp2)
    parts.append(cyl('hub', rr * .22, .08, (0, wdt * .34, 0), M['rim'], verts=24, bev=.025))
    if T >= .8:
        # centre-lock nut
        parts.append(cyl('lock', rr * .14, .07, (0, wdt * .4, 0), M['caliper'], verts=6, bev=.01))
    else:
        parts.append(cyl('cap', rr * .11, .04, (0, wdt * .39, 0), M['chrome'], verts=16, bev=.012))
    return join(parts, name)

# ---------------------------------------------------------------- trim and details
def wing_parts(P, M, m, scale=1.0, big=False):
    L = P['L']; W = P['W']; tb = P['top'](-.9)
    sx = -L * .86; sh = tb + (.4 if big else .26) * scale
    out = [rbox('wing', .36 * scale, W * (2.05 if big else 1.85), .05, (sx, 0, sh), m, .02, 2, rot=(0, -.12, 0))]
    if big: out.append(rbox('wing2', .26, W * 2.05, .04, (sx + .06, 0, sh - .12), m, .02, 2, rot=(0, -.2, 0)))
    for s in (-1, 1):
        out.append(rbox('strut', .1, .05, sh - tb + .02, (sx + .04, s * W * .5, (sh + tb) / 2), M['trim'], .015, 1))
        out.append(rbox('end', .44, .04, .2 if big else .16, (sx, s * W * (1.02 if big else .93), sh + .02), M['trim'], .015, 1))
    return out

def build_details(sp, P, M, C):
    L = P['L']; W = P['W']; yb = P['yb']; H = P['H']
    out = []
    fx = L * .985; bx = -L * .985
    wf = P['width'](.95) * .9; wb = P['width'](-.95) * .9
    T = P['T']
    bmM = M['paint2'] if T > .6 and P['sleek'] else M['trim']
    bh = .2 - .08 * T; bd = .24 - .1 * T
    if T < .1:  # dented, crooked bumpers
        out.append(rbox('fbump', bd, wf * 2, bh, (fx + .04, 0, yb + .07), M['steel'], .05, 2, rot=(.06, 0, .05)))
        out.append(rbox('rbump', bd, wb * 2, bh, (bx - .04, 0, yb + .02), M['steel'], .05, 2, rot=(-.12, .05, 0)))
    else:
        out.append(rbox('fbump', bd, wf * 2, bh, (fx + .02, 0, yb + .07), bmM, .07, 3))
        out.append(rbox('rbump', bd, wb * 2, bh, (bx - .02, 0, yb + .07), bmM, .07, 3))
    T = P['T']
    if P['sleek'] and T > .25:
        out.append(rbox('splitter', .14 + .2 * T, wf * (1.9 + .3 * T), .035, (fx + .06 + .1 * T, 0, yb - .04), M['trim'], .015, 2))
    if P['sleek'] and T > .45:
        for k in range(3 + int(T * 4)):
            n = 3 + int(T * 4)
            out.append(rbox('diff', .2 + .15 * T, .025, .08 + .06 * T, (bx - .08, (k - (n - 1) / 2) * wb * 1.3 / n, yb - .01), M['trim'], .01, 1))
    if P['sleek'] and T > .65:
        for s_ in (-1, 1):  # canards
            out.append(rbox('canard', .22, .12, .02, (fx - .12, s_ * wf * .98, yb + .2), M['trim'], .008, 1, rot=(s_ * .5, -.2, 0)))
    if T > .6:
        for s_ in (-1, 1):  # LED running lights
            out.append(rbox('led', .03, wf * .38, .018, (fx + .005, s_ * wf * .62, yb + .29), mat('led', (.7, .95, 1), 0, .2, emit=(.6, .9, 1)), .006, 1, rot=(0, -.25, 0)))
    if P['aggr'] and P['sleek']:
        carbon = M['trim']
        for s_ in (-1, 1):
            # side blades sweeping back from the front wheels
            bm = bmesh.new()
            pts = [(L * .35, s_ * P['width'](.35) * .98, yb + H * .35), (-L * .55, s_ * P['width'](-.55) * 1.05, yb + H * .62), (-L * .55, s_ * P['width'](-.55) * 1.02, yb + H * .2)]
            vs = [bm.verts.new(p) for p in pts]; bm.faces.new(vs)
            ob = new_obj('blade', bm, [carbon]); so = ob.modifiers.new('sol', 'SOLIDIFY'); so.thickness = .04; apply_mods(ob); smooth(ob, 20); out.append(ob)
            # tall swept rear fins
            bm = bmesh.new()
            pts = [(-L * .45, s_ * W * .55, P['top'](-.45) - .03), (-L * 1.0, s_ * W * .6, P['top'](-1) - .03), (-L * 1.08, s_ * W * .68, P['top'](-1) + .62 + .2 * T)]
            vs = [bm.verts.new(p) for p in pts]; bm.faces.new(vs)
            ob = new_obj('fin', bm, [M['paint']]); so = ob.modifiers.new('sol', 'SOLIDIFY'); so.thickness = .06; apply_mods(ob)
            b = ob.modifiers.new('bev', 'BEVEL'); b.width = .02; b.segments = 2; apply_mods(ob); smooth(ob, 25); out.append(ob)
            # front fangs
            out.append(cyl('fang', .07, .34, (fx + .16, s_ * wf * .85, yb + .12), M['chrome'], axis='X', verts=4, r2=.004))
        # hood spine and turbine
        out.append(rbox('spine', L * .9, .08, .06, (L * .35, 0, P['top'](.35) + .02), carbon, .02, 2, rot=(0, .12, 0)))
        out.append(cyl('turbine', .2, .3, (bx - .1, 0, yb + H * .55), M['gunmetal'], axis='X', verts=20, bev=.03))
        out.append(cyl('turbglow', .15, .32, (bx - .11, 0, yb + H * .55), M['fire'], axis='X', verts=20))
    if P['aggr'] and P['boxy']:
        for s_ in (-1, 1):
            out.append(cyl('stack', .07, .9, (C['c0'] - .1, s_ * W * .75, C['roofz'] - .1), M['chrome'], axis='Z', verts=16, bev=.01))
            out.append(cyl('stacktip', .085, .08, (C['c0'] - .1, s_ * W * .75, C['roofz'] + .38), M['well'], axis='Z', verts=16))
        for k in range(5):
            out.append(cyl('rspike', .05, .2, (C['f0'] + (C['f1'] - C['f0']) * k / 4, 0, C['roofz'] + .1), M['steel'], axis='Z', verts=8, r2=.003))
        for s_ in (-1, 1):
            for k in range(4):
                xx = C['c1'] - .05 - k * .14
                out.append(rbox('slat', .04, .03, (C['roofz'] - C['yb']) * .7, (xx, s_ * C['cw'] * 1.01, (C['roofz'] + C['yb']) / 2), M['kitP'], .01, 1))
    if T < .03:
        # bargain bin: primer hood, dented rear bumper, rust spots
        primer = mat('primer', (0.25, 0.26, 0.27), 0.0, 0.85)
        out.append(rbox('primerhood', L * .45, W * 1.15, .02, (L * .62, 0, P['top'](.62) + .005), primer, .01, 1, rot=(0, .16, 0)))
        rust = mat('rust', (0.28, 0.1, 0.03), 0, .9)
        for (u, v_, z) in [(-.5, 1, .35), (.3, -1, .25), (-.75, -1, .45), (.6, 1, .5), (-.2, 1, .3), (.1, -1, .55)]:
            out.append(sphere('rust', .09, (L * u, v_ * P['width'](u) * .96, yb + H * z), rust, (1.3, .25, .9)))
        tape = mat('tape', (0.55, 0.56, 0.58), 0, .6)
        out.append(rbox('tape1', .5, .04, .06, (L * .2, P['width'](.2) * .98, yb + H * .6), tape, .005, 1, rot=(.3, 0, 0)))
        out.append(rbox('tape2', .4, .04, .06, (L * .2, P['width'](.2) * .98, yb + H * .6), tape, .005, 1, rot=(-.3, 0, 0)))
        out.append(rbox('primerdoor', L * .5, .02, H * .45, (-L * .05, -P['width'](0) * .975, yb + H * .45), primer, .01, 1))
    gh = max(.07, (P['top'](.97) - yb) * .32)
    out.append(rbox('grille', .06, wf * .8, gh, (fx + .03, 0, yb + .26), M['well'], .025, 2))
    for k in range(3):
        out.append(rbox('gbar', .04, wf * .76, .016, (fx + .055, 0, yb + .22 + k * gh * .3), M['chrome'], .005, 1))
    hlh = .08 if P['sleek'] else .12
    for s in (-1, 1):
        hz = s * wf * .66
        out.append(rbox('hlhous', .1, wf * .42, hlh + .04, (fx - .05, hz, yb + .37), M['chrome'], .03, 2, rot=(0, -.25, 0)))
        out.append(rbox('hl', .08, wf * .36, hlh, (fx - .02, hz, yb + .37), M['head'], .03, 2, rot=(0, -.25, 0)))
        out.append(rbox('tl', .08, wb * .4, .09, (bx + .01, s * wb * .62, yb + .36), M['tail'], .03, 2))
        out.append(rbox('ind', .06, .1, .05, (fx - .02, s * wf * .95, yb + .24), M['amber'], .015, 1))
        out.append(rbox('skirt', L * .55, .07, .08, (0, s * (P['width'](0) * .86), yb + .04), M['trim'], .03, 2))
    ex = [(-.45,)] if T < .3 else [(-.45,), (.45,)] if T < .6 else [(-.55,), (-.38,), (.38,), (.55,)]
    er = .06 if T < .3 else .07 if T < .6 else .06
    if T >= .85: ex = [(-.12,), (.12,)]; er = .1
    for (u,) in ex:
        out.append(cyl('exh', er, .26, (bx - .17, u * wb, yb + .1), M['chrome'] if T >= .1 else M['steel'], axis='X', verts=6 if T >= .85 else 18, bev=.012))
        out.append(cyl('exhi', er * .72, .27, (bx - .17, u * wb, yb + .1), M['fire'] if T >= .85 else M['well'], axis='X', verts=16))
    out.append(rbox('plate', .02, .42, .13, (bx - .11, 0, yb + .2), M['plate'], .01, 1))
    if sp.get('spoiler') or (P['sleek'] and T > .55):
        out += wing_parts(P, M, M['trim'] if T > .7 else M['paint'], .9 + .4 * T, big=T > .85)
    elif P['sleek'] and T > .3:
        out.append(rbox('lip', .16, W * 1.4, .04, (-L * .93, 0, P['top'](-.93) + .02), M['paint'], .015, 2, rot=(0, .25, 0)))
    if T > .9 and P['sleek']:
        out.append(rbox('roofscoop', .5, .3, .14, ((C['f0'] + C['f1']) / 2 + .05, 0, C['roofz'] + .05), M['trim'], .05, 3))
    if P['low'] or sp.get('spd', 0) >= 450 or T > .4:
        hx = L * .45; z = P['top'](.45)
        out.append(rbox('vent', .5, W * .46, .04, (hx, 0, z + .005), M['well'], .02, 2))
        for k in range(4):
            out.append(rbox('ventbar', .48, .02, .02, (hx, (k - 1.5) * W * .12, z + .02), M['trim'], .005, 1))
    if P['sleek'] and T > .2:
        for s in (-1, 1):
            out.append(rbox('intake', .34, .05, .12, (C['c0'] - .05, s * P['width'](C['c0'] / L) * .94, yb + H * .5), M['well'], .03, 2))
    return out

# ---------------------------------------------------------------- per-car extras (sp.xt)
def plow_parts(P, M, scale=1.0):
    L = P['L']; W = P['W']; yb = P['yb']; out = []
    bm = bmesh.new()
    xf = L + .2; w = W * 1.15 * scale; h = .55 * scale
    vs = [bm.verts.new(p) for p in [(xf, -w, yb - .05), (xf + .5 * scale, 0, yb - .05), (xf, w, yb - .05),
                                    (xf, -w, yb + h), (xf + .5 * scale, 0, yb + h), (xf, w, yb + h)]]
    bm.faces.new((vs[0], vs[1], vs[4], vs[3])); bm.faces.new((vs[1], vs[2], vs[5], vs[4]))
    ob = new_obj('plow', bm, [M['kitP']])
    so = ob.modifiers.new('sol', 'SOLIDIFY'); so.thickness = .07; apply_mods(ob)
    b = ob.modifiers.new('bev', 'BEVEL'); b.width = .02; b.segments = 2; apply_mods(ob)
    smooth(ob, 30); out.append(ob)
    for k in (-3, -1, 1, 3):
        f = 1 - abs(k) / 4
        out.append(rbox('pstripe', .03, .16, h * .85, (xf + .5 * scale * f + .04, k * w / 4.2, yb + h / 2), M['kitA'], .005, 1, rot=(0, 0, math.copysign(.79, -k))))
    for s in (-1, 1):
        out.append(tube((xf, s * W * .5, yb + .2), (L - .1, s * W * .5, yb + .2), .05, M['trim']))
    return out

def cage_parts(C, M, m, over=False):
    out = []; L0 = C['c0'] + .1; L1 = C['c1'] - .1; zb = C['yb'] + .02; zt = C['roofz'] + (.18 if over else .05)
    hw = C['cw'] * .98; tw = C['rw'] * .95
    for xx in (L0, (L0 + L1) / 2, L1):
        t = (xx - L0) / (L1 - L0); xt = C['f0'] + (C['f1'] - C['f0']) * t
        out.append(tube((xx, -hw, zb), (xt, -tw, zt), .035, m)); out.append(tube((xx, hw, zb), (xt, tw, zt), .035, m))
        out.append(tube((xt, -tw, zt), (xt, tw, zt), .035, m))
    for s in (-1, 1):
        out.append(tube((C['f0'], s * tw, zt), (C['f1'], s * tw, zt), .035, m))
    return out

def lightbar_parts(C, M, light):
    rz = C['roofz']; out = [rbox('lbbase', .25, C['rw'] * 1.4, .07, (C['roof'] + .2, 0, rz + .05), M['trim'], .03, 2)]
    for k in range(4):
        out.append(rbox('lblamp', .18, C['rw'] * .3, .1, (C['roof'] + .2, (k - 1.5) * C['rw'] * .34, rz + .13), light, .03, 2))
    return out

def build_extras(sp, P, M, C, wx, wr):
    x = sp.get('xt'); L = P['L']; W = P['W']; yb = P['yb']; H = P['H']; rz = C['roofz']; out = []
    if sp.get('bed'):
        e = C['c0'] - .08; b0 = -L * .93; mid = (e + b0) / 2; ln = e - b0; top = P['top'](-.5)
        out.append(rbox('bedfloor', ln, W * 1.6, .05, (mid, 0, top - .02), M['trim'], .02, 1))
        for s in (-1, 1):
            out.append(rbox('bedrail', ln, .1, .12, (mid, s * W * .86, top + .05), M['paint'], .03, 2))
        out.append(rbox('tailgate', .1, W * 1.72, .14, (b0, 0, top + .05), M['paint'], .03, 2))
    if x == 'rack':
        for s in (-1, 1):
            out.append(rbox('rail', (C['f1'] - C['f0']) * 1.1, .05, .05, (C['roof'], s * C['rw'] * .8, rz + .06), M['chrome'], .015, 1))
        out.append(rbox('bag1', .9, C['rw'] * 1.2, .26, (C['roof'] - .25, 0, rz + .2), M['trim'], .08, 3))
        out.append(rbox('bag2', .5, .5, .2, (C['roof'] + .5, .25, rz + .17), mat('bagbrown', (0.35, 0.18, 0.08), 0, .7), .06, 3))
        out.append(rbox('strapr', .04, C['rw'] * 1.25, .28, (C['roof'] - .25, 0, rz + .2), M['hazard'], .01, 1))
    elif x == 'hay':
        top = P['top'](-.5)
        for (u, v, h) in [(-.62, -.35, 0), (-.62, .35, 0), (-.36, -.35, 0), (-.36, .35, 0), (-.49, 0, .3)]:
            out.append(rbox('bale', .5, .62, .3, (L * u, W * v, top + .17 + h), M['hay'], .05, 2))
            for k in (-1, 1):
                out.append(rbox('twine', .52, .02, .31, (L * u, W * v + k * .15, top + .17 + h), mat('twine', (.4, .25, .08), 0, .8), .005, 1))
    elif x == 'hearse':
        for s in (-1, 1):
            out.append(rbox('curtain', (C['c1'] - C['c0']) * .4, .02, (rz - C['yb']) * .5, (C['c0'] + (C['c1'] - C['c0']) * .3, s * (C['cw'] * .94), (rz + C['yb']) / 2), M['curtain'], .01, 1))
            out.append(rbox('landau', .5, .03, .05, (C['c0'] + .3, s * C['cw'] * .98, (rz + C['yb']) / 2 + .1), M['chrome'], .01, 1, rot=(0, .5, 0)))
    elif x == 'bus':
        for s in (-1, 1):
            for k in range(5):
                out.append(rbox('buswin', L * .22, .03, H * .3, (-L * .7 + k * L * .3, s * P['width'](-.7 + k * .3) * .985, yb + H * .72), M['glass'], .02, 2))
            out.append(sphere('stop', .16, (L * .3, s * (W * .99 + .02), yb + H * .6), M['red'], (1, .15, 1)))
            out.append(rbox('busbar', L * 1.6, .03, .06, (0, s * W * .995, yb + H * .45), M['hazard'], .01, 1))
    elif x == 'fins':
        for s in (-1, 1):
            bm = bmesh.new()
            pts = [(-L * .95, s * W * .45, P['top'](-.9) - .02), (-L * .45, s * W * .45, P['top'](-.45) - .02), (-L * .95, s * W * .52, P['top'](-.9) + .45)]
            vs = [bm.verts.new(p) for p in pts]; bm.faces.new(vs)
            ob = new_obj('fin', bm, [M['cyan']])
            so = ob.modifiers.new('sol', 'SOLIDIFY'); so.thickness = .05; apply_mods(ob)
            b = ob.modifiers.new('bev', 'BEVEL'); b.width = .015; b.segments = 2; apply_mods(ob)
            out.append(ob)
        out.append(rbox('neonbar', L * 1.2, .05, .03, (0, 0, rz + .015), M['purple'], .01, 1))
    elif x == 'twin':
        for s in (-1, 1):
            out.append(cyl('pod', .2, L * .7, (-L * .6, s * W * 1.02, yb + H * .55), M['chrome'], axis='X', verts=24, bev=.05))
            out.append(cyl('podglow', .14, .05, (-L * .6 - L * .35 - .02, s * W * 1.02, yb + H * .55), M['fire'], axis='X', verts=20))
    elif x == 'rocket':
        rx = -L - .35
        out.append(cyl('rkt', .32, .9, (rx + .2, 0, yb + H * .6), M['steel'], axis='X', verts=28, bev=.04))
        for k in range(4):
            out.append(cyl('rktband', .335, .05, (rx + .45 - k * .2, 0, yb + H * .6), M['trim'], axis='X', verts=28))
        out.append(cyl('nozzle', .28, .35, (rx - .35, 0, yb + H * .6), M['gunmetal'], axis='X', verts=28, r2=.2))
        out.append(cyl('flame', .22, .04, (rx - .53, 0, yb + H * .6), M['fire'], axis='X', verts=24))
    elif x == 'plow':
        out += plow_parts(P, M, 1.15)
    elif x == 'cone':
        cx = C['roof'] - .1
        out.append(cyl('cone', .02, .9, (cx, 0, rz + .45), M['cone'], axis='Z', verts=24, r2=.32))
        out.append(sphere('scoop', .42, (cx, 0, rz + 1.0), M['pink']))
        out.append(sphere('cherry', .1, (cx + .05, .05, rz + 1.42), M['red']))
        out.append(tube((cx + .05, .05, rz + 1.48), (cx + .1, .1, rz + 1.65), .015, mat('stem', (.1, .3, .05), 0, .6)))
    elif x == 'tow':
        rxx = -L * .95
        out.append(tube((-L * .55, 0, P['top'](-.5) + .05), (rxx - .4, 0, P['top'](-.5) + .9), .07, M['hazard']))
        out.append(tube((rxx - .4, 0, P['top'](-.5) + .9), (rxx - .55, 0, P['top'](-.5) + .3), .025, M['steel']))
        out.append(rbox('hook', .12, .05, .18, (rxx - .55, 0, P['top'](-.5) + .25), M['steel'], .02, 2))
        out += lightbar_parts(C, M, M['amber'])
    elif x == 'taxi':
        out.append(rbox('taxisign', .5, .22, .2, (C['roof'], 0, rz + .12), M['taxi'], .05, 3))
    elif x == 'limo':
        out.append(rbox('ornament', .14, .03, .08, (L * .9, 0, P['top'](.9) + .05), M['chrome'], .015, 1))
        for s in (-1, 1):
            out.append(rbox('limotrim', L * 1.4, .02, .03, (0, s * P['width'](0) * .97, yb + H * .62), M['chrome'], .008, 1))
    elif x == 'cage':
        out += cage_parts(C, M, M['steel'], over=True)
        out.append(cyl('spare', wr * .9, .26, (-L * .97 - .05, 0, P['top'](-.95) + .1), M['rubber'], axis='X', verts=28, bev=.05))
        out.append(cyl('sparehub', wr * .45, .28, (-L * .97 - .05, 0, P['top'](-.95) + .1), M['rim'], axis='X', verts=20))
    elif x == 'bin':
        b0 = -L * .95; e = C['c0'] - .1; ln = e - b0
        out.append(rbox('binbox', ln, W * 1.9, H * 1.25, ((b0 + e) / 2, 0, P['top'](-.5) + H * .55), M['green'], .1, 3))
        for k in range(5):
            out.append(rbox('rib', .07, W * 1.94, H * 1.2, (b0 + .2 + k * ln / 5, 0, P['top'](-.5) + H * .55), M['green'], .02, 1))
        for s in (-1, 1):
            out.append(rbox('binstripe', ln * .95, .03, .1, ((b0 + e) / 2, s * W * .97, P['top'](-.5) + H * .2), M['hazard'], .01, 1))
        out += lightbar_parts(C, M, M['amber'])
    return out

# ---------------------------------------------------------------- optional parts the game toggles
def build_options(sp, P, M, C, wx, wr):
    L = P['L']; W = P['W']; yb = P['yb']; H = P['H']; opt = {}
    span = max(.6, (wx[0] - wx[-1]) - 2 * (wr + .15))
    mid = (wx[0] + wx[-1]) / 2
    for s, tag in ((1, 'L'), (-1, 'R')):
        wy = P['width'](mid / L) * .97
        pl = [rbox('plate', span, .05, H * .52, (mid, s * (wy + .03), yb + H * .42), M['kitP'], .025, 2)]
        pl.append(rbox('pedge', span * 1.01, .055, .035, (mid, s * (wy + .04), yb + H * .66), M['kitA'], .01, 1))
        for i in range(6):
            for z in (yb + H * .26, yb + H * .58):
                pl.append(cyl('rivet', .022, .03, (mid + (i - 2.5) * span / 6.2, s * (wy + .065), z), M['kitR'], axis='Y', verts=8, bev=.008))
        opt['opt_armor' + tag] = pl
        opt['opt_pipe' + tag] = [cyl('pipe', .07, span + .4, (mid, s * (W * 1.03), yb + .06), M['chrome'], axis='X', verts=20, bev=.01),
                                 cyl('ptip', .085, .14, (mid - span / 2 - .25, s * (W * 1.03), yb + .06), M['chrome'], axis='X', verts=20, bev=.012),
                                 cyl('ptipi', .06, .15, (mid - span / 2 - .26, s * (W * 1.03), yb + .06), M['well'], axis='X', verts=16),
                                 rbox('pheat', span * .5, .02, .1, (mid, s * (W * 1.03 + .07), yb + .07), M['steel'], .01, 1)]
    bars = []
    for s in (-1, 1):
        for k in range(5):
            t = (k + .5) / 5; xx = C['c0'] + (C['c1'] - C['c0']) * (.15 + .7 * t); xt = C['f0'] + (C['f1'] - C['f0']) * (.15 + .7 * t)
            bars.append(tube((xx, s * C['cw'] * 1.0, C['yb'] + .08), (xt, s * C['rw'] * 1.03, C['roofz'] - .08), .022, M['kitR']))
    opt['opt_cage'] = bars
    fx = L * .985; bx = -L * .985; wf = P['width'](.95) * .95; wb = P['width'](-.95) * .95
    opt['opt_rubber'] = [rbox('rubf', .3, wf * 2.1, .26, (fx + .1, 0, yb + .08), M['rubber'], .1, 3),
                         rbox('rubr', .3, wb * 2.1, .26, (bx - .1, 0, yb + .08), M['rubber'], .1, 3)]
    opt['opt_wing'] = wing_parts(P, M, M['paint'], 1.0)
    opt['opt_jet'] = wing_parts(P, M, M['trim'], 1.25, big=True)
    opt['opt_bar'] = lightbar_parts(C, M, M['head'])
    rz = C['roofz']
    opt['opt_rack'] = [rbox('rrail', (C['f1'] - C['f0']) * 1.1, .05, .05, (C['roof'], s * C['rw'] * .8, rz + .06), M['chrome'], .015, 1) for s in (-1, 1)] + \
        [rbox('rcross', .05, C['rw'] * 1.7, .04, (C['roof'] + d, 0, rz + .07), M['trim'], .01, 1) for d in (-.3, 0, .3)]
    opt['opt_rscoop'] = [rbox('rscoop', .6, C['rw'] * .7, .16, (C['roof'] + .05, 0, rz + .06), M['paint'], .06, 3, rot=(0, -.08, 0)),
                         rbox('rmouth', .03, C['rw'] * .55, .1, (C['roof'] + .36, 0, rz + .08), M['well'], .01, 1)]
    hz = P['top'](.42)
    opt['opt_scoop'] = [rbox('hscoop', .7, W * .55, .14, (L * .4, 0, hz + .04), M['paint'], .06, 3, rot=(0, -.07, 0)),
                        rbox('hmouth', .03, W * .44, .08, (L * .4 + .36, 0, hz + .07), M['well'], .01, 1)]
    opt['opt_bull'] = [tube((fx + .25, -wf * .8, yb + .05), (fx + .25, -wf * .8, yb + .55), .045, M['chrome']),
                       tube((fx + .25, wf * .8, yb + .05), (fx + .25, wf * .8, yb + .55), .045, M['chrome']),
                       tube((fx + .25, -wf * .8, yb + .55), (fx + .25, wf * .8, yb + .55), .045, M['chrome']),
                       tube((fx + .25, -wf * .8, yb + .3), (fx + .25, wf * .8, yb + .3), .045, M['chrome']),
                       tube((fx + .25, -wf * .5, yb + .05), (fx + .05, -wf * .5, yb + .05), .04, M['chrome']),
                       tube((fx + .25, wf * .5, yb + .05), (fx + .05, wf * .5, yb + .05), .04, M['chrome'])]
    opt['opt_plow'] = plow_parts(P, M, .85)
    jaw = []
    for k in range(9):
        y = (k - 4) * wf * .22
        jaw.append(cyl('tooth', .06, .2, (fx + .2, y, yb + .1 + (.05 if k % 2 else 0)), M['plate'], axis='X', verts=4, r2=.003))
    jaw.append(rbox('jawbar', .1, wf * 2, .12, (fx + .1, 0, yb + .1), M['red'], .03, 2))
    opt['opt_jaw'] = jaw
    opt['opt_glow'] = [rbox('glow', L * 1.6, W * 1.5, .02, (0, 0, .08), M['glowU'], .01, 1)]
    return [join(parts, k) for k, parts in opt.items()]

def anchor(name, loc):
    e = bpy.data.objects.new(name, None); e.location = loc
    bpy.context.collection.objects.link(e); return e

def build_car(sp, out_path):
    reset(); MATS.clear()
    M = std_mats(sp.get('col', '#e3261b'), sp.get('stripe') or '#ffffff')
    body, P, extra, wx, wr = build_body(sp, M)
    cab, C = build_cabin(sp, P, M)
    det = build_details(sp, P, M, C)
    ext = build_extras(sp, P, M, C, wx, wr)
    L = P['L']; W = P['W']; yb = P['yb']; H = P['H']
    dl = (wx[0] - wx[-1]) - 2 * (wr + .16)
    dm = (wx[0] + wx[-1]) / 2
    if dl > .6:
        decal_patch('decalL', body, M['decalL'], (dm, W * 2, yb + H * .5), (dl, H * .56), 'Y')
        decal_patch('decalR', body, M['decalR'], (dm, -W * 2, yb + H * .5), (dl, H * .56), 'Y')
    hood0 = C['c1'] + .2; hood1 = L * .88
    if hood1 - hood0 > .45 and not P['boxy']:
        decal_patch('decalH', body, M['decalH'], ((hood0 + hood1) / 2, 0, 3), (hood1 - hood0, W * 1.1), 'Z', res=(14, 14))
    build_options(sp, P, M, C, wx, wr)
    car = join([body] + extra + cab + det + ext, 'car_body')
    ww = (0.3 + sp['w'] / 20 * .05) * (.9 + .3 * P['T'])
    wheel = build_wheel(wr, ww, M, T=P['T'])
    for i, x in enumerate(wx):
        for s in (-1, 1):
            w = wheel if (i == 0 and s == 1) else wheel.copy()
            if w is not wheel: bpy.context.collection.objects.link(w)
            w.location = (x, s * (P['W'] * .93 - ww * .34), wr)
            w.rotation_euler = (0, 0, 0 if s > 0 else math.pi)
            w.name = f'wheel_{i}_{"L" if s > 0 else "R"}'
    A = dict(
        A_roof=(C['roof'], 0, C['roofz']),
        A_hood=(L * .45, 0, P['top'](.45)),
        A_deck=(-L * .8, 0, P['top'](-.8)),
        A_front=(L, 0, yb + .12),
        A_rear=(-L, 0, yb + .16),
        A_sideL=(0, W, yb + H * .45),
        A_sideR=(0, -W, yb + H * .45),
    )
    for k, v in A.items(): anchor(k, v)
    meta = dict(tier=P['T'], da=round(dl / (H * .56), 3) if dl > .6 else 4, ha=round((hood1 - hood0) / (W * 1.1), 3), L=L, W=W, yb=yb, H=H, wr=wr, ww=ww, roofw=C['rw'], cabL=C['c1'] - C['c0'], sleek=P['sleek'],
                bed=bool(sp.get('bed')), xt=sp.get('xt') or '')
    car['meta'] = json.dumps(meta)
    bpy.ops.export_scene.gltf(filepath=out_path, export_format='GLB', export_apply=True,
                              export_yup=True, export_extras=True)
    return meta

if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    spec = json.loads(argv[0]); out = argv[1]
    print('META', json.dumps(build_car(spec, out)))
