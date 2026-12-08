"""Destination buildings for Nicky's Red Car. Each sits with its front facing -x at x=0,
running along z (about -9..9), so it can stand on the right-hand side of the road.
Moving parts are their own models so the game can animate them."""
import sys, os, json, math, random
sys.path.insert(0, os.path.dirname(__file__))
import models as MD
from lib import *
import bmesh

M = MD.M
model = MD.model
WHITE = '#f8f5ee'

# ---------------- HOME ----------------
h = model('dest_home', ao_dist=1.6, ao_strength=.75)
H = 5.8
h.add(box(0, 9, 0, .4, -6.2, 6.2), col='#a39d92')
h.add(box(.1, 9, .4, H, -6, 4.5), col='#7fb3d9')                                     # house walls (blue)
h.add(prism([(.1, H), (9, H), (4.55, H + 2.6)], -6, 4.5), col='#7fb3d9')
h.add(prism([(-.5, H - .15), (4.55, H + 2.48), (9.6, H - .15), (9.6, H + .05), (4.55, H + 2.7), (-.5, H + .05)], -6.5, 5.0), col='#5d6a78')
h.add(prism([(-.52, H + .05), (4.55, H + 2.7), (9.62, H + .05), (9.62, H + .2), (4.55, H + 2.86), (-.52, H + .2)], -6.53, 5.03), role='snow', occlude=False)
h.add(box(.04, 9.06, 2.95, 3.1, -6.06, 4.56), col=WHITE)
for zc in (-6, 4.5):
    h.add(box(0, .2, .4, H, zc - .1, zc + .1), col=WHITE)
h.add(box(6.0, 6.9, H + 1, H + 3.1, -4.5, -3.6), col='#a0604a')
h.add(box(5.93, 6.97, H + 3.1, H + 3.3, -4.57, -3.53), col='#5e5550')
# porch + door frame, the door itself is its own model
h.add(box(-1.6, .1, 0, .34, -2.8, .8, bevel=.03), col='#c09366')
h.add(box(-2.05, -1.6, 0, .17, -1.8, -.2, bevel=.02), col='#bdb8ad')
for zz in (-2.6, .6):
    h.add(box(-1.45, -1.27, .34, 2.85, zz - .09, zz + .09), col=WHITE)
h.add(prism([(.1, 3.15), (.1, 3.3), (-1.75, 2.9), (-1.75, 2.75)][::-1], -3.0, 1.0), col='#5d6a78')
h.add(box(-.06, .1, .35, 2.4, -1.75, -1.62), col=WHITE)
h.add(box(-.06, .1, .35, 2.4, -.38, -.25), col=WHITE)
h.add(box(-.08, .1, 2.3, 2.45, -1.77, -.23), col=WHITE)
# window frames (lit glass is added by the game)
for zc in (-4.4, 2.7):
    for y in (1.8, 4.2):
        h.add(box(-.12, .1, y - .72, y - .6, zc - .78, zc + .78), col=WHITE)
        h.add(box(-.08, .1, y + .6, y + .72, zc - .72, zc + .72), col=WHITE)
# garage on the +z side
h.add(box(.6, 8.4, 0, 3.4, 4.5, 10.2), col='#7fb3d9')
h.add(prism([(.2, 3.3), (8.8, 3.3), (4.5, 4.8)], 4.45, 10.6), col='#5d6a78')
h.add(box(.45, .65, 0, 3.0, 5.0, 5.25), col=WHITE)
h.add(box(.45, .65, 0, 3.0, 9.45, 9.7), col=WHITE)
h.add(box(.45, .65, 2.8, 3.05, 5.0, 9.7), col=WHITE)
h.add(box(.62, .7, 0, 2.8, 5.25, 9.45), col='#2b2f35')                           # dark inside of the garage
h.add(box(-6, .6, .005, .04, 5.3, 9.4), col='#cfcac0')                           # driveway
gd = model('dest_home_garage', ao_dist=.4, ground=False)
gd.add(box(-.06, .06, 0, 2.8, -2.1, 2.1, bevel=.02), col='#f2efe8')
for y in (.7, 1.4, 2.1):
    gd.add(box(-.09, -.06, y - .03, y + .03, -2.05, 2.05), col='#d6d2c8')
dr = model('dest_home_door', ao_dist=.3, ground=False)                     # hinge at z=0, swings open
dr.add(box(-.05, .05, 0, 2.0, 0, 1.25, bevel=.015), col='#2e6f8e')
dr.add(cyl(.05, .05, .06, 8, m=place(-.09, 1.0, 1.05, rz=PI / 2)), col='#f2c230')

# ---------------- SCHOOL ----------------
sc = model('dest_school', ao_dist=1.8, ao_strength=.75)
BR, TR = '#c9573f', '#f4efe6'
sc.add(box(0, 12, 0, .4, -9.4, 9.4), col='#a39d92')
sc.add(box(.1, 12, .4, 7.4, -9, 9), col=BR)
sc.add(box(-.15, 12.2, 7.4, 7.9, -9.2, 9.2), col=TR)
sc.add(box(-.15, 12.2, 7.9, 8.04, -9.22, 9.22), role='snow', occlude=False)
sc.add(box(-.1, .1, 3.7, 3.9, -9.05, 9.05), col=TR)
for zc in (-6.8, -4.2, 4.2, 6.8):
    for y in (2.1, 5.5):
        sc.add(box(-.14, .1, y - .95, y - .82, zc - .85, zc + .85), col=TR)
        sc.add(box(-.1, .1, y + .82, y + .95, zc - .8, zc + .8), col=TR)
# entrance block with a pediment and columns
sc.add(box(-1.4, .1, .4, 6.4, -2.6, 2.6), col='#d9644a')
sc.add(prism([(-1.6, 6.4), (-1.6, 6.6), (.1, 6.6), (.1, 6.4)], -3.0, 3.0), col=TR)
sc.add(prism([(-3.0, 0), (3.0, 0), (0, 1.6)], 0, 1, m=place(-1.6, 6.6, 0, ry=PI / 2)), col=TR)
for zc in (-2.1, -.7, .7, 2.1):
    sc.add(cyl(.18, .18, 6.0, 10, m=place(-1.9, .4, zc)), col=TR)
sc.add(box(-1.5, -1.38, .4, 3.2, -1.1, 1.1), col='#2f7dff')
sc.add(box(-2.6, -1.4, 0, .25, -3.0, 3.0, bevel=.03), col='#cfcac0')
sc.add(box(-3.2, -2.6, 0, .12, -2.0, 2.0, bevel=.02), col='#cfcac0')
# clock tower
sc.add(box(4.0, 8.0, 7.9, 11.4, -2, 2), col=BR)
sc.add(box(3.85, 8.15, 11.4, 11.7, -2.15, 2.15), col=TR)
sc.add(cyl(2.9, 0, 2.2, 4, m=place(6.0, 11.7, 0, ry=PI / 4)), col='#5d6a78')
sc.add(cyl(1.25, 1.25, .12, 20, m=place(3.92, 9.6, 0, rz=PI / 2)), col='#ffffff')
sc.add(box(4.6, 7.4, 11.75, 12.0, -1.3, 1.3), col='#3a3f46')                  # bell shelf
bell = model('dest_bell', ao_dist=.3, ground=False)                          # hangs from y=0, swings about z
bell.add(cyl(.55, .28, .9, 12, m=place(0, -1.05, 0)), col='#f2c230')
bell.add(cyl(.62, .62, .1, 12, m=place(0, -1.12, 0)), col='#d9a514')
bell.add(cyl(.05, .05, .3, 6, m=place(0, -.25, 0)), col='#3a3f46')
fl = model('dest_flag', ao_dist=.3, ground=False)                             # pole at origin, flag in +z
fl.add(cyl(.07, .05, 9.5, 8), col='#c9d0d8')
fl.add(ico(.14, 1, m=place(0, 9.55, 0)), col='#f2c230')
bus = model('dest_bus', ao_dist=1.0)
bus.add(box(-1.25, 1.25, .5, 2.9, -4.2, 3.3, bevel=.12), col='#f6b81f')
bus.add(box(-1.25, 1.25, .5, 1.9, 3.3, 4.4, bevel=.1), col='#f6b81f')
bus.add(box(-1.27, 1.27, 1.95, 2.55, -3.8, 3.0), col='#2b3a4a')
bus.add(box(-1.28, 1.28, 1.15, 1.3, -4.2, 4.4), col='#1d2024')
bus.add(box(-1.0, 1.0, .9, 1.6, 4.4, 4.45), col='#d9d9d9')
for zz in (-2.8, 2.9):
    for xx in (-1.15, 1.15):
        bus.add(cyl(.5, .5, .35, 12, m=place(xx, .5, zz, rz=PI / 2) @ Matrix.Translation((0, -.17, 0)), bevel=.05), col='#2d2f33')

# ---------------- PARK ----------------
pk = model('dest_park', ao_dist=1.4)
pk.add(box(-.2, 20, -.02, .03, -9.5, 9.5), col='#7cc96a')
for zz in (-3.2, 3.2):
    pk.add(box(-.6, .2, 0, 4.6, zz - .4, zz + .4, bevel=.06), col='#8a5a34')
pk.add(box(-.8, .4, 4.3, 5.4, -3.8, 3.8, bevel=.08), col='#2f8f4e')
pk.add(box(-1.0, -.3, -.02, .07, -3.0, 3.0), col='#d9c9a0')                  # path
pk.add(box(-.3, 8, -.01, .07, -1.2, 1.2), col='#d9c9a0')
# swing frame (seats are their own model)
for zz in (-9.6, -5.6):
    pk.add(cyl(.1, .1, 3.8, 6, m=place(6.1, 0, zz, rz=-.32)), col='#e0524a')
    pk.add(cyl(.1, .1, 3.8, 6, m=place(8.4, 0, zz, rz=.32)), col='#e0524a')
pk.add(cyl(.09, .09, 4.2, 8, m=place(7.25, 3.55, -9.7, rx=PI / 2)), col='#e0524a')
for zz in (-8.3, -6.9):
    pk.add(cyl(.3, .3, .06, 10, m=place(7.25, .0, zz)), col='#b89b6e')
sw = model('dest_swing', ao_dist=.3, ground=False)                           # hangs from y=0
for zz in (-.35, .35):
    sw.add(box(-.02, .02, -2.6, 0, zz - .02, zz + .02), col='#9aa1aa')
sw.add(box(-.3, .3, -2.75, -2.6, -.45, .45, bevel=.02), col='#3fb6ff')
mg = model('dest_merry', ao_dist=.6)                                         # spins about y
mg.add(cyl(1.9, 1.9, .22, 20, m=place(0, .25, 0), bevel=.04), col='#ffcf3f')
for i in range(4):
    a = i * PI / 2
    mg.add(cyl(.05, .05, 1.1, 6, m=place(math.cos(a) * 1.4, .47, math.sin(a) * 1.4)), col='#e0524a')
mg.add(cyl(.12, .12, 1.3, 8, m=place(0, .47, 0)), col='#e0524a')
mg.add(cyl(1.45, 1.45, .06, 20, m=place(0, 1.55, 0)), col='#3fb6ff')
dk = model('dest_duck', ao_dist=.2, ground=False)
dk.add(ico(.32, 1, m=place(0, .12, 0), sy=.7), col='#ffffff')
dk.add(ico(.17, 1, m=place(.3, .36, 0)), col='#ffffff')
dk.add(cyl(.07, .02, .18, 6, m=place(.42, .34, 0, rz=-PI / 2)), col='#f5a623')

# ---------------- RESTAURANT ----------------
rs = model('dest_rest', ao_dist=1.6, ao_strength=.75)
rs.add(box(0, 11, 0, .35, -8.2, 8.2), col='#a39d92')
rs.add(box(.1, 11, .35, 5.4, -8, 8), col='#f4e2c4')
rs.add(box(.04, 11.06, .35, 1.3, -8.06, 8.06), col='#d9342b')
rs.add(box(-.1, 11.2, 5.4, 6.0, -8.2, 8.2), col='#d9342b')
rs.add(box(-.1, 11.2, 6.0, 6.12, -8.22, 8.22), role='snow', occlude=False)
for i in range(16):                                                          # striped awning along the front
    z0 = -8 + i
    rs.add(prism([(0, 4.6), (0, 4.75), (-1.6, 3.9), (-1.6, 3.75)][::-1], z0, z0 + 1), col='#d9342b' if i % 2 == 0 else '#ffffff')
rs.add(box(-.08, .1, 1.5, 3.4, -7, -2.2), col='#2b3a4a')                     # big window
rs.add(box(-.12, .1, 1.4, 1.5, -7.1, -2.1), col='#ffffff')
rs.add(box(-.1, .1, .35, 3.3, -.9, .9), col='#2b3a4a')                       # door
rs.add(box(-.12, .1, 3.3, 3.45, -1.0, 1.0), col='#ffffff')
# drive-thru window (slider is its own model) at z=4.5
rs.add(box(-.3, .1, 1.6, 1.75, 2.8, 6.2), col='#9aa1aa')
rs.add(box(-.3, .1, 3.7, 3.85, 2.8, 6.2), col='#9aa1aa')
for zz in (2.8, 6.2):
    rs.add(box(-.3, .1, 1.6, 3.85, zz - .08, zz + .08), col='#9aa1aa')
rs.add(box(-.05, .1, 1.75, 3.7, 2.88, 6.12), col='#ffd98a')                  # warm inside
rs.add(box(-.9, .1, 1.55, 1.65, 3.0, 6.0), col='#c09366')                    # counter ledge
# sign pole (the burger on top spins)
rs.add(cyl(.2, .2, 8.5, 10, m=place(-2.2, 0, -10.2)), col='#9aa1aa')
rs.add(box(-2.4, -2.0, 6.4, 8.2, -12.0, -8.4, bevel=.06), col='#ffcf3f')
sl = model('dest_rest_slider', ao_dist=.2, ground=False)
sl.add(box(-.06, .02, 0, 1.95, 0, 1.75), col='#bfe3ff')
sl.add(box(-.09, .02, 0, 1.95, 0, .08), col='#9aa1aa')
bg = model('dest_burger', ao_dist=.25, ground=False)                         # sits on y=0, about 1 tall
bg.add(ico(.5, 2, m=place(0, .62, 0), sy=.55), col='#e9a54a')
for v in bg.parts[-1]['bm'].verts:
    if v.co.y < .62:
        v.co.y = .62
bg.add(cyl(.52, .52, .1, 16, m=place(0, .5, 0)), col='#ffd23b')
bg.add(cyl(.55, .55, .06, 16, m=place(0, .56, 0)), col='#4fa44a')
bg.add(cyl(.5, .5, .2, 16, m=place(0, .3, 0), bevel=.04), col='#6b3b22')
bg.add(cyl(.48, .45, .3, 16, m=place(0, 0, 0), bevel=.06), col='#e9a54a')
fr = model('dest_fries', ao_dist=.2, ground=False)
fr.add(cyl(.32, .4, .7, 4, m=place(0, 0, 0, ry=PI / 4)), col='#e5383b')
for i in range(7):
    a = i * 2.4
    fr.add(box(math.cos(a) * .15 - .04, math.cos(a) * .15 + .04, .6, 1.05 + (i % 3) * .08, math.sin(a) * .15 - .04, math.sin(a) * .15 + .04), col='#ffd23b')
dn = model('dest_drink', ao_dist=.2, ground=False)
dn.add(cyl(.26, .33, .9, 12), col='#2f7dff')
dn.add(cyl(.35, .35, .08, 12, m=place(0, .9, 0)), col='#ffffff')
dn.add(cyl(.03, .03, .5, 6, m=place(.08, .95, 0, rz=-.2)), col='#ff5a7a')

# ---------------- CAR WASH ----------------
cw = model('dest_wash', ao_dist=1.8, ao_strength=.7)
cw.add(box(-4.5, 10, -.02, .03, -9.4, 9.4), col='#c8ccd2')
for zz in (-9, -4.3):                                                        # two walls of the wash bay, open to the road
    cw.add(box(0, 10, 0, 5.2, zz, zz + .7), col='#e9f2fb')
cw.add(box(0, 10, 0, 5.2, 4.3, 9.0), col='#e9f2fb')                          # office block
cw.add(box(-.2, 10.2, 5.2, 5.9, -9.3, 9.3), col='#2f7dff')
cw.add(box(-.2, 10.2, 5.9, 6.03, -9.32, 9.32), role='snow', occlude=False)
cw.add(box(-.1, .05, 1.4, 3.6, 5.2, 8.2), col='#bfe3ff')
cw.add(box(9.4, 10, 0, 5.2, -8.4, -4.3), col='#d7e4f2')                      # back wall of the bay
cw.add(box(-.06, 0, 4.4, 4.7, -9.05, 9.05), col='#ffcf3f')
cw.add(box(-.06, 0, 3.9, 4.2, -9.05, 9.05), col='#ff6b8a')
# bay floor guide rails
for zz in (-7.4, -5.6):
    cw.add(box(0, 9.4, 0, .1, zz - .08, zz + .08), col='#9aa1aa')
br = model('dest_brush', ao_dist=.2, ground=False)                           # spins about y, about 4.4 tall
COLS = ['#ff6b8a', '#ffd54a', '#6fd3ff', '#8be38b']
for i in range(12):
    a = i * 2 * PI / 12
    paddle = box(-.06, .06, .3, 4.4, .15, .95)
    paddle.transform(place(0, 0, 0, ry=a))
    br.add(paddle, col=COLS[i % 4])
br.add(cyl(.18, .18, 4.6, 8, m=place(0, .1, 0)), col='#9aa1aa')

# ---------------- THE RED CAR (seen from outside on arrival; front faces -z) ----------------
car = model('player_car', ao_dist=.5, ao_strength=.5)
RED, DK, GL = '#c4161c', '#26292e', '#1c2733'
car.add(box(-1.0, 1.0, .42, 1.1, -2.5, 2.5, bevel=.16), col=RED)                 # body
car.add(box(-1.03, 1.03, .3, .56, -2.42, 2.42), col=DK)                          # lower cladding
car.add(prism([(1.35, 1.06), (.7, 1.68), (-2.25, 1.72), (-2.5, 1.06)][::-1], -.9, .9, m=place(0, 0, 0, ry=PI / 2)), col=GL)  # glass house
car.add(box(-.95, .95, 1.68, 1.8, -.7, 2.26, bevel=.05), col=RED, occlude=False)                # roof
for zz in ((.45, .68), (1.98, 2.16)):
    for sx in (-1, 1):
        car.add(box(sx * .86, sx * .935, 1.06, 1.7, zz[0], zz[1]), col=RED)       # pillars (sides only)
for xx in (-.72, .72):
    car.add(box(xx - .04, xx + .04, 1.8, 1.88, -.45, 2.1), col=DK, occlude=False)              # roof rails
car.add(box(-.55, .55, .52, .86, -2.56, -2.45), col=DK)                          # grille
for xx in (-1, 1):
    car.add(box(xx * .58, xx * .92, .84, .98, -2.56, -2.44), col='#fff6d8')       # headlights
    car.add(box(xx * .62, xx * .95, .82, 1.02, 2.44, 2.56), col='#7a0c10')        # taillights
    car.add(box(xx * .98, xx * 1.14, 1.08, 1.26, -.95, -.7, bevel=.03), col=RED)  # mirrors
car.add(box(-.9, .9, .3, .45, 2.4, 2.58), col=DK)                                 # back bumper
car.add(box(-.9, .9, .3, .5, -2.58, -2.4), col=DK)                                # front bumper
for zz in (-1.55, 1.5):
    for xx in (-.86, .86):
        car.add(cyl(.42, .42, .3, 14, m=place(xx, .42, zz, rz=PI / 2) @ Matrix.Translation((0, -.15, 0)), bevel=.05), col='#1d1f22')
        car.add(cyl(.22, .22, .32, 10, m=place(xx, .42, zz, rz=PI / 2) @ Matrix.Translation((0, -.16, 0))), col='#b9c0c8')

if __name__ == '__main__':
    data = MD.export()
    kk = os.path.join(os.path.dirname(__file__), 'kaykit_models.json')
    if os.path.exists(kk): data.update(json.load(open(kk)))   # KayKit City Builder Bits (CC0), made by kaykit.py
    js = 'window.SCENERY_MODELS=' + json.dumps(data, separators=(',', ':')) + ';'
    open(os.path.join(os.path.dirname(__file__), 'models.js'), 'w').write(js)
    print('bytes', len(js))
