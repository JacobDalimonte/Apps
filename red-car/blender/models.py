import sys, os, json, base64, struct, math, random
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import bmesh

M = {}


def model(name, **kw):
    m = Model(name, **kw)
    M[name] = m
    return m


# ================= TREES =================
def pine(name, seed, tall=1.0, slim=1.0):
    rng = random.Random(seed)
    m = model(name, ao_dist=1.6)
    m.add(cyl(.24, .16, 1.0, 6), col='#7a4f2e')
    tiers = [(1.7, .55, 1.95), (1.32, 1.45, 1.8), (.98, 2.35, 1.6), (.64, 3.2, 1.35), (.34, 3.95, 1.0)]
    for i, (r, y0, h) in enumerate(tiers):
        r *= slim
        y0 *= tall
        h *= tall
        t = tier(r, y0, h, n=18 if r > 1 else 14, rng=rng)
        m.add(t, role='pine' if i % 2 == 0 else 'pine2')
        # a snow shell on the top of each tier, only drawn in winter
        sn = tier(r * .62, y0 + h * .38, h * .64, n=18 if r > 1 else 14, jag=.8, droop=.05, rng=random.Random(seed * 10 + i), bottom=.5)
        sn.transform(Matrix.Translation((0, .03, 0)))
        m.add(sn, role='snow', occlude=False)


pine('pine_a', 11)
pine('pine_b', 23, tall=1.12, slim=.85)


def leafy(name, seed, blobs, trunk_h=2.0, branches=2):
    rng = random.Random(seed)
    m = model(name, ao_dist=1.8, ao_strength=.85)
    m.add(cyl(.3, .19, trunk_h + .4, 7), col='#8a5a34')
    for i in range(branches):
        a = rng.random() * 2 * PI
        m.add(cyl(.12, .06, 1.1, 5, m=place(0, trunk_h * .7, 0, ry=a, rx=.0, rz=.75)), col='#8a5a34')
    for i, (x, y, z, r, sy) in enumerate(blobs):
        m.add(ico(r, 2, m=place(x, y, z, ry=rng.random() * 6), jitter=.07, rng=rng, sy=sy), role='can' if i % 2 == 0 else 'can2')
        sn = ico(r * .78, 2, m=place(x, y + r * sy * .32, z, ry=rng.random() * 6), jitter=.06, rng=rng, sy=sy * .62)
        m.add(sn, role='snow', occlude=False)


leafy('round_a', 3, [(0, 2.7, 0, 1.55, .85), (.6, 3.35, .35, 1.0, .9), (-.65, 3.0, -.4, 1.05, .85)])
leafy('round_b', 5, [(0, 2.55, 0, 1.35, .9), (.75, 2.85, .2, .95, .9), (-.7, 2.9, .3, .95, .9), (.1, 3.6, -.2, 1.0, .9), (-.1, 2.6, -.8, .9, .85)], trunk_h=1.9, branches=3)
leafy('round_c', 9, [(0, 3.1, 0, 1.25, 1.25), (.2, 4.1, .1, .85, 1.2)], trunk_h=2.3, branches=1)

b = model('bush', ao_dist=1.0)
rng = random.Random(4)
for i, (x, y, z, r) in enumerate([(0, .42, 0, .75), (.55, .35, .2, .5), (-.5, .33, -.15, .52)]):
    b.add(ico(r, 2, m=place(x, y, z), jitter=.08, rng=rng, sy=.78), role='can' if i == 0 else 'can2')
    b.add(ico(r * .7, 1, m=place(x, y + r * .3, z), jitter=.06, rng=rng, sy=.45), role='snow', occlude=False)


# ================= HOUSES =================
WHITE, FOUND, WOOD = '#f8f5ee', '#a39d92', '#c09366'


def house(name, H):
    """Centre at origin. Front (road side) faces -x at x=-3.25. Gable end faces +z at z=4."""
    m = model(name, ao_dist=1.5, ao_strength=.75)
    m.add(box(-3.32, 3.32, 0, .38, -4.07, 4.07), col=FOUND)
    m.add(box(-3.25, 3.25, .38, H, -4, 4), role='wall')
    m.add(prism([(-3.25, H), (3.25, H), (0, H + 2.15)], -4, 4), role='wall')
    # thick roof with overhang
    th = .2
    m.add(prism([(-3.8, H - .12), (0, H + 2.18), (3.8, H - .12), (3.8, H + .08), (0, H + 2.38), (-3.8, H + .08)], -4.45, 4.45), role='roof')
    # snow blanket on the roof
    m.add(prism([(-3.82, H + .08), (0, H + 2.38), (3.82, H + .08), (3.82, H + .22), (0, H + 2.55), (-3.82, H + .22)], -4.48, 4.48), role='snow', occlude=False)
    # fascia trim along the roof ends
    for z in (-4.47, 4.47):
        zz = (z, z + (.06 if z < 0 else -.06))
        m.add(prism([(-3.84, H - .16), (0, H + 2.34), (3.84, H - .16), (3.84, H - .02), (0, H + 2.48), (-3.84, H - .02)], min(zz), max(zz)), col=WHITE)
    # corner boards
    for x in (-3.25, 3.25):
        for z in (-4, 4):
            m.add(box(x - .09, x + .09, .38, H, z - .09, z + .09), col=WHITE)
    if H > 4:
        m.add(box(-3.31, 3.31, 2.95, 3.1, -4.06, 4.06), col=WHITE)
    # chimney at the back
    m.add(box(.95, 1.75, H + .6, H + 2.75, -2.4, -1.6), col='#a0604a')
    m.add(box(.88, 1.82, H + 2.75, H + 2.95, -2.47, -1.53), col='#5e5550')
    m.add(box(.97, 1.73, H + 2.95, H + 3.07, -2.38, -1.62), role='snow', occlude=False)
    # door frame and step, porch with posts and a little roof
    m.add(box(-3.34, -3.25, 0.3, 2.28, -.72, -.58), col=WHITE)
    m.add(box(-3.34, -3.25, 0.3, 2.28, .58, .72), col=WHITE)
    m.add(box(-3.36, -3.25, 2.16, 2.32, -.74, .74), col=WHITE)
    m.add(box(-4.75, -3.25, 0, .32, -1.85, 1.85, bevel=.03), col=WOOD)
    m.add(box(-5.2, -4.75, 0, .16, -.8, .8, bevel=.02), col='#bdb8ad')
    for z in (-1.65, 1.65):
        m.add(box(-4.62, -4.46, .32, 2.72, z - .08, z + .08), col=WHITE)
    m.add(prism([(-3.25, 3.05), (-3.25, 3.2), (-4.95, 2.8), (-4.95, 2.66)][::-1], -2.0, 2.0), role='roof')
    m.add(prism([(-3.25, 3.2), (-3.25, 3.32), (-4.98, 2.92), (-4.98, 2.8)][::-1], -2.03, 2.03), role='snow', occlude=False)
    # window frames and shutters on the front face (windows sit at z=+-2.5, y=1.7 and 4.1)
    rows = [1.7] + ([4.1] if H > 4 else [])
    for y in rows:
        for z in (-2.5, 2.5):
            m.add(box(-3.42, -3.25, y - .68, y - .58, z - .86, z + .86), col=WHITE)
            m.add(box(-3.36, -3.25, y + .58, y + .7, z - .8, z + .8), col=WHITE)
            for side in (-1, 1):
                zc = z + side * 1.02
                m.add(box(-3.34, -3.25, y - .62, y + .62, zc - .22, zc + .22), role='shutter')
        # gable-end windows face +z
        m.add(box(-.86, .86, y - .68, y - .58, 4.0, 4.17), col=WHITE)
        m.add(box(-.8, .8, y + .58, y + .7, 4.0, 4.11), col=WHITE)
    if H > 4:
        m.add(box(-3.4, -3.25, 4.1 - .58, 4.1 - .5, -.75, .75), col=WHITE)
    # round attic vent on the gable end
    m.add(cyl(.32, .32, .08, 10, m=place(0, H + 1.05, 4.0, rx=PI / 2)), col=WHITE)
    return m


house('house1', 3.2)
house('house2', 5.6)

mb = model('mailbox', ao_dist=.6)
mb.add(box(-.06, .06, 0, 1.0, -.06, .06), col='#6b5a4a')
mb.add(box(-.18, .18, .98, 1.02, -.32, .32), col='#6b5a4a')
mb.add(cyl(.17, .17, .62, 10, m=place(0, 1.18, -.31, rx=PI / 2), bevel=.02), role='mbox')
mb.add(box(-.17, .17, 1.0, 1.18, -.31, .31), role='mbox')
mb.add(box(.17, .2, 1.1, 1.5, .1, .16), col='#e0352b')
mb.add(box(.17, .2, 1.38, 1.5, .16, .34), col='#e0352b')

# ================= BARN, SILO, BALE =================
br = model('barn', ao_dist=2.2, ao_strength=.75)
br.add(box(-3.05, 3.05, 0, .3, -4.3, 4.3), col='#8f8a80')
br.add(box(-3, 3, .3, 3.95, -4.25, 4.25), col='#c3423a')
gam = [(-3, 3.95), (3, 3.95), (2.2, 5.5), (0, 6.5), (-2.2, 5.5)]
br.add(prism(gam, -4.25, 4.25), col='#c3423a')
out = [(-3.45, 3.85), (-2.6, 5.62), (0, 6.72), (2.6, 5.62), (3.45, 3.85)]
inn = [(x * .94, y - .2) for x, y in out]
roof_poly = out + [(3.45, 4.02)] + []
br.add(prism([(-3.45, 3.85), (-3.25, 3.85), (-2.4, 5.45), (0, 6.5), (2.4, 5.45), (3.25, 3.85), (3.45, 3.85), (2.6, 5.62), (0, 6.72), (-2.6, 5.62)], -4.6, 4.6), role='roof')
br.add(prism([(-3.47, 4.0), (-2.62, 5.64), (0, 6.74), (2.62, 5.64), (3.47, 4.0), (3.47, 4.12), (2.66, 5.76), (0, 6.88), (-2.66, 5.76), (-3.47, 4.12)][::-1], -4.63, 4.63), role='snow', occlude=False)
for z in (4.62, -4.62):
    d = .05 if z > 0 else -.05
    br.add(prism([(-3.5, 3.8), (-2.62, 5.6), (0, 6.72), (2.62, 5.6), (3.5, 3.8), (3.5, 3.95), (2.68, 5.74), (0, 6.88), (-2.68, 5.74), (-3.5, 3.95)][::-1], min(z, z + d), max(z, z + d)), col='#f6f1e7')
for x in (-3, 3):
    for z in (-4.25, 4.25):
        br.add(box(x - .1, x + .1, .3, 3.95, z - .1, z + .1), col='#f6f1e7')
# big front doors with white X braces
br.add(box(-1.5, 1.5, .3, 3.2, 4.25, 4.3), col='#9c3029')
for x0, x1 in ((-1.62, -1.42), (1.42, 1.62), (-.06, .06)):
    br.add(box(x0, x1, .3, 3.3, 4.25, 4.36), col='#f6f1e7')
br.add(box(-1.62, 1.62, 3.15, 3.32, 4.25, 4.36), col='#f6f1e7')
for side in (-1, 1):
    cx = side * .74
    for rz in (.95, -.95):
        br.add(box(-.07, .07, -1.55, 1.55, 0, .06, ), col='#f6f1e7').transform(place(cx, 1.75, 4.3, rz=rz * .62))
br.add(box(-.65, .65, 4.35, 5.4, 4.25, 4.3), col='#9c3029')
br.add(box(-.75, .75, 4.25, 4.36, 4.27, 4.36), col='#f6f1e7')
br.add(box(-.75, .75, 5.4, 5.5, 4.27, 4.36), col='#f6f1e7')
for x in (-.75, .75):
    br.add(box(x - .06, x + .06, 4.25, 5.5, 4.27, 4.36), col='#f6f1e7')
# cupola on the ridge
br.add(box(-.45, .45, 6.4, 7.25, -.45, .45), col='#f6f1e7')
br.add(cyl(.75, 0, .7, 4, m=place(0, 7.2, 0, ry=PI / 4)), role='roof')

sl = model('silo', ao_dist=2.0)
sl.add(cyl(1.5, 1.5, 7.5, 16), col='#d5dde3')
for y in (1.8, 3.7, 5.6):
    sl.add(cyl(1.53, 1.53, .14, 16, m=place(0, y, 0)), col='#a5b1bb')
dome = ico(1.52, 2, m=place(0, 7.5, 0))
import bmesh as _b
_b.ops.delete(dome, geom=[v for v in dome.verts if v.co.y < 7.48], context='VERTS')
sl.add(dome, col='#9aa7b3')
sl.add(box(-.06, .06, 0, 7.4, 1.48, 1.56), col='#7d8790')

bl = model('bale', ao_dist=1.0)
bl.add(cyl(.6, .6, 1.3, 14, m=place(-.65, .6, 0, rz=-PI / 2), bevel=.08), col='#e8c35a')
for x in (-.32, .32):
    bl.add(cyl(.615, .615, .05, 14, m=place(x - .025, .6, 0, rz=-PI / 2)), col='#c9a040')

# ================= CITY PIECES =================
# all attach to a wall at x=0, sticking out toward -x, and run along +z
cn = model('cornice', ao_dist=.8, ground=False)
cn.add(prism([(.2, 0), (.2, .95), (-.48, .95), (-.48, .78), (-.36, .7), (-.36, .45), (-.2, .38), (-.2, .18), (-.1, .1), (-.1, 0)], 0, 1), role='trimb')
cn.add(prism([(.2, .95), (.2, 1.07), (-.5, 1.07), (-.5, .95)], 0, 1), role='snow', occlude=False)

aw = model('awning', ao_dist=.9, ground=False)
for i in range(4):
    z0, z1 = i * .5, i * .5 + .5
    role, col = ('awn', None) if i % 2 == 0 else (None, '#fbfaf6')
    aw.add(prism([(0, 3.32), (0, 3.4), (-1.45, 2.88), (-1.45, 2.8)], z0, z1), role=role, col=col)
    # scalloped valance
    v = prism([(-1.42, 2.88), (-1.47, 2.88), (-1.47, 2.6), (-1.42, 2.6)], z0, z1)
    for vert in v.verts:
        if vert.co.y < 2.7:
            mid = abs(vert.co.z - (z0 + z1) / 2) < .01
            vert.co.y = 2.5 if mid else 2.66
    aw.add(v, role=role, col=col)
aw.add(prism([(0, 3.4), (0, 3.5), (-1.47, 2.97), (-1.47, 2.88)], 0, 2), role='snow', occlude=False)

pl = model('pilaster', ao_dist=.8, ground=True)
pl.add(box(-.22, .1, 0, .35, -.32, .32), role='trimb')
pl.add(box(-.16, .1, .35, 3.35, -.25, .25), role='trimb')
pl.add(box(-.26, .1, 3.35, 3.6, -.34, .34), role='trimb')

ws = model('winframe', ao_dist=.5, ground=False)
ws.add(box(-.16, .02, -.98, -.86, -.8, .8), role='trimb')
ws.add(box(-.1, .02, .86, 1.02, -.78, .78), role='trimb')
ws.add(box(-.18, .02, -.86, -.82, -.82, .82), role='snow', occlude=False)

ac = model('acunit', ao_dist=1.0)
ac.add(box(-1.1, 1.1, 0, 1.15, -.9, .9, bevel=.06), col='#c7ccd2')
ac.add(cyl(.55, .55, .06, 12, m=place(0, 1.15, 0)), col='#7d858e')
ac.add(cyl(.12, .12, .1, 8, m=place(0, 1.18, 0)), col='#4a4f57')
for z in (-.6, -.3, 0, .3, .6):
    ac.add(box(-1.12, -1.08, .2, .95, z - .08, z + .08), col='#8e959e')

wt = model('watertower', ao_dist=1.5)
for x in (-1.0, 1.0):
    for z in (-1.0, 1.0):
        wt.add(box(x - .08, x + .08, 0, 2.2, z - .08, z + .08), col='#4a4f57')
wt.add(box(-1.25, 1.25, 2.2, 2.35, -1.25, 1.25), col='#4a4f57')
wt.add(cyl(1.35, 1.25, 2.6, 14, m=place(0, 2.35, 0)), col='#9a6b45')
for y in (2.9, 3.7, 4.5):
    wt.add(cyl(1.36, 1.36, .1, 14, m=place(0, y, 0)), col='#4a4f57')
wt.add(cyl(1.45, 0, 1.1, 14, m=place(0, 4.95, 0)), col='#5a5f66')
wt.add(cyl(1.2, 0, .95, 14, m=place(0, 5.12, 0)), role='snow', occlude=False)

# ================= ROADSIDE EXTRAS =================
tr = model('tractor', ao_dist=1.0)
RED, DARK, HUB = '#d8352a', '#2d2f33', '#f2c230'
tr.add(box(-.55, .55, .75, 1.55, -1.6, .55, bevel=.08), col=RED)          # hood
tr.add(box(-.62, .62, .55, .9, -1.7, 1.2, bevel=.05), col='#3a3d42')       # frame
tr.add(box(-.5, .5, .9, 1.35, -1.72, -1.6), col='#9aa1aa')                 # grille
tr.add(box(-.75, .75, .9, 1.45, .55, 1.45, bevel=.06), col=RED)           # body under the seat
tr.add(box(-.35, .35, 1.45, 1.6, .7, 1.2, bevel=.04), col='#3a3d42')       # seat
tr.add(box(-.35, .35, 1.6, 2.25, 1.15, 1.25), col='#3a3d42')                # seat back
for x in (-.85, .85):
    tr.add(box(x - .05, x + .05, 1.4, 2.75, 1.32, 1.42), col='#3a3d42')    # roll bar
tr.add(box(-.9, .9, 2.7, 2.8, 1.32, 1.42), col='#3a3d42')
tr.add(box(-1.0, 1.0, 2.8, 2.9, .3, 1.6, bevel=.03), col=RED)            # canopy
tr.add(cyl(.07, .07, 1.0, 6, m=place(.3, 1.5, -1.2)), col='#555a60')       # exhaust
tr.add(cyl(.11, .09, .12, 6, m=place(.3, 2.48, -1.2)), col='#555a60')
for side in (-1, 1):
    tr.add(cyl(.85, .85, .45, 16, m=place(side * .95, .85, 1.0, rz=-side * PI / 2), bevel=.08), col=DARK)
    tr.add(cyl(.45, .45, .47, 10, m=place(side * .955, .85, 1.0, rz=-side * PI / 2)), col=HUB)
    tr.add(cyl(.45, .45, .3, 12, m=place(side * .7, .45, -1.25, rz=-side * PI / 2), bevel=.05), col=DARK)
    tr.add(cyl(.24, .24, .32, 8, m=place(side * .705, .45, -1.25, rz=-side * PI / 2)), col=HUB)
    tr.add(box(side * .95 - .3, side * .95 + .3, 1.66, 1.76, .3, 1.7, bevel=.03), col=RED)  # fender

pd = model('pond', ao_dist=.8)
rng = random.Random(12)
pts = []
for i in range(18):
    a = 2 * PI * i / 18
    r = 1 + .13 * math.sin(a * 3 + 1) + rng.uniform(-.05, .05)
    pts.append((math.cos(a) * r, math.sin(a) * r))
rim = prism([(x * 4.6, z * 3.3) for x, z in pts], -.02, .06, m=Matrix.Rotation(PI / 2, 4, 'X'))
bmesh.ops.poke(rim, faces=[f for f in rim.faces if len(f.verts) > 4])
pd.add(rim, col='#d9c9a0')
water = prism([(x * 4.0, z * 2.8) for x, z in pts], -.02, .09, m=Matrix.Rotation(PI / 2, 4, 'X'))
bmesh.ops.poke(water, faces=[f for f in water.faces if len(f.verts) > 4])
pd.add(water, role='water')
for i in range(9):
    a = rng.random() * 2 * PI
    pd.add(ico(.25 + rng.random() * .2, 0, m=place(math.cos(a) * 4.3, .08, math.sin(a) * 3.05), jitter=.15, rng=rng, sy=.6), col='#9a9a94')
for k in range(11):
    a = -1.3 + k * .12 + rng.uniform(-.04, .04)
    x, z = math.cos(a) * 4.1, math.sin(a) * 2.9
    h = 1.0 + rng.random() * .6
    pd.add(cyl(.03, .02, h, 4, m=place(x, 0, z, rz=rng.uniform(-.15, .15))), col='#5d8f3a')
    if k % 2 == 0:
        pd.add(cyl(.07, .07, .3, 6, m=place(x, h * .78, z)), col='#7a4a2a')
for i in range(4):
    x, z = rng.uniform(-2.5, 2), rng.uniform(-1.5, 1.6)
    pd.add(cyl(.38, .38, .03, 9, m=place(x, .1, z)), col='#4fa44a')
# a duck
pd.add(ico(.32, 1, m=place(.9, .26, .4), sy=.7), col='#ffffff')
pd.add(ico(.17, 1, m=place(.62, .5, .4)), col='#ffffff')
pd.add(cyl(.07, .02, .18, 6, m=place(.47, .48, .4, rz=PI / 2)), col='#f5a623')

pg = model('slide', ao_dist=1.2)
for x in (-.7, .7):
    for z in (-.7, .7):
        pg.add(box(x - .07, x + .07, 0, 2.6, z - .07, z + .07), col='#3fb6ff')
pg.add(box(-.8, .8, 1.5, 1.62, -.8, .8), col='#c09366')
pg.add(cyl(1.15, 0, .8, 4, m=place(0, 2.6, 0, ry=PI / 4)), col='#e0524a')
for y in (.35, .7, 1.05):  # ladder at the back (+x)
    pg.add(box(.78, 1.22, y - .03, y + .03, -.35, .35), col='#ffcf3f')
for z in (-.38, .38):
    pg.add(box(.95, 1.05, 0, 1.55, z - .04, z + .04), col='#ffcf3f')
chute = prism([(-.8, 1.55), (-.8, 1.62), (-3.2, .16), (-3.2, .08)][::-1], -.42, .42)
pg.add(chute, col='#ffcf3f')
for z in (-.45, .45):
    pg.add(prism([(-.8, 1.6), (-.8, 1.85), (-3.25, .38), (-3.25, .14)][::-1], z - .04, z + .04), col='#e0524a')

hy = model('hydrant', ao_dist=.5)
hy.add(cyl(.2, .2, .1, 10), col='#c22a20')
hy.add(cyl(.15, .15, .6, 10, m=place(0, .1, 0)), col='#e0352b')
hy.add(cyl(.2, .2, .08, 10, m=place(0, .62, 0)), col='#c22a20')
hy.add(cyl(.15, .02, .2, 10, m=place(0, .7, 0)), col='#e0352b')
for a in (0, PI):
    hy.add(cyl(.07, .07, .14, 8, m=place(0, .42, 0, ry=a, rz=PI / 2) @ Matrix.Translation((0, .12, 0))), col='#ffd23b')

bn = model('bench', ao_dist=.7)
for z in (-.75, .75):
    bn.add(box(-.25, .25, 0, .45, z - .05, z + .05), col='#3d434b')
    bn.add(box(.17, .25, .45, 1.0, z - .05, z + .05), col='#3d434b')
for i in range(3):
    bn.add(box(-.28 + i * .15, -.16 + i * .15, .45, .51, -.95, .95, bevel=.015), col='#b07a4a')
for i in range(2):
    bn.add(box(.18, .25, .62 + i * .2, .76 + i * .2, -.95, .95, bevel=.015), col='#b07a4a')

bs = model('busstop', ao_dist=1.3)
FR = '#3d6fa8'
for x in (-.75, .75):
    for z in (-1.6, 1.6):
        bs.add(box(x - .05, x + .05, 0, 2.4, z - .05, z + .05), col=FR)
bs.add(box(-1.0, .95, 2.4, 2.55, -1.8, 1.8, bevel=.03), col=FR)
bs.add(box(-1.0, .95, 2.55, 2.66, -1.8, 1.8), role='snow', occlude=False)
bs.add(box(.72, .78, .3, 2.3, -1.55, 1.55), col='#cbe6f2')
for z in (-1.6, 1.6):
    bs.add(box(-.7, .7, .3, 2.3, z - .03, z + .03), col='#cbe6f2')
bs.add(box(.25, .65, .45, .52, -1.2, 1.2), col='#b07a4a')
bs.add(box(.3, .6, 0, .45, -1.0, -.9), col='#3d434b')
bs.add(box(.3, .6, 0, .45, .9, 1.0), col='#3d434b')
bs.add(box(-.95, -.9, 1.7, 2.3, 1.7, 2.3), col='#2e86de')
bs.add(cyl(.05, .05, 2.3, 6, m=place(-.92, 0, 2.0)), col='#5b616b')

bi = model('bin', ao_dist=.5)
bi.add(cyl(.3, .27, .85, 12, bevel=.02), col='#3f7d4e')
bi.add(cyl(.33, .33, .08, 12, m=place(0, .85, 0)), col='#2f5f3b')
bi.add(cyl(.2, .14, .14, 12, m=place(0, .93, 0)), col='#2f5f3b')


# ================= EXPORT =================
def export():
    out = {}
    tris = 0
    for name, m in M.items():
        baked = bake(m)
        mx = max(abs(c[0][k]) for p in baked for t in p for c in t for k in range(3)) or 1
        q = mx / 32000
        parts = []
        for p, tl in zip(m.parts, baked):
            pos, col = [], []
            base = [s2l(c) for c in hexc(p['col'])] if p['col'] else (1, 1, 1)
            for t in tl:
                for co, ao in t:
                    pos += [round(co.x / q), round(co.y / q), round(co.z / q)]
                    col += [round(l2s(base[k] * ao) * 255) for k in range(3)]
            tris += len(tl)
            parts.append([p['role'] or '', base64.b64encode(struct.pack('<%dh' % len(pos), *pos)).decode(), base64.b64encode(bytes(col)).decode()])
        out[name] = [q, parts]
        print(name, sum(len(t) for t in baked), 'tris')
    print('total', tris)
    return out


if __name__ == '__main__':
    data = export()
    js = 'window.SCENERY_MODELS=' + json.dumps(data, separators=(',', ':')) + ';'
    open(os.path.join(os.path.dirname(__file__), 'models.js'), 'w').write(js)
    print('bytes', len(js))
