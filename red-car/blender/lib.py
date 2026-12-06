import bpy
"""Small modelling kit on top of Blender's bmesh.
Coordinates are written directly in three.js space: x right, y up, z toward the viewer.
Each model is a list of parts. A part has a role (tinted at runtime) or a fixed colour."""
import bmesh, math, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

PI = math.pi
RX = Matrix.Rotation(-PI / 2, 4, 'X')  # Blender primitives are Z-up; this makes them Y-up


def hexc(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def s2l(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def l2s(c):
    c = max(0.0, min(1.0, c))
    return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


class Model:
    def __init__(self, name, ao_dist=2.0, ao_strength=0.8, ground=True):
        self.name, self.parts = name, []
        self.ao_dist, self.ao_strength, self.ground = ao_dist, ao_strength, ground

    def add(self, bm, role=None, col=None, occlude=True):
        """role: runtime tint key; col: fixed hex colour. occlude=False keeps it out of the AO (snow shells)."""
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        self.parts.append(dict(bm=bm, role=role, col=col, occ=occlude))
        return bm


def T(bm, m):
    bm.transform(m)
    return bm


def place(x=0, y=0, z=0, ry=0, rx=0, rz=0, s=(1, 1, 1)):
    S = Matrix.Diagonal((*s, 1))
    R = Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z')
    return Matrix.Translation((x, y, z)) @ R @ S


def box(x0, x1, y0, y1, z0, z1, bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector(((v.co.x + .5) * (x1 - x0) + x0, (v.co.y + .5) * (y1 - y0) + y0, (v.co.z + .5) * (z1 - z0) + z0))
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=bevel, segments=1, affect='EDGES', profile=0.5, clamp_overlap=True)
    return bm


def cyl(r1, r2, h, seg=8, m=None, cap=True, bevel=0.0):
    """Cylinder or cone standing on y=0, then moved by m."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=cap, cap_tris=False, segments=seg, radius1=r1, radius2=max(r2, 0.0), depth=h)
    bm.transform(Matrix.Translation((0, h / 2, 0)) @ RX)
    if bevel:
        rim = [e for e in bm.edges if len(e.link_faces) == 2 and abs(e.link_faces[0].normal.dot(e.link_faces[1].normal)) < 0.5]
        if rim:
            bmesh.ops.bevel(bm, geom=rim, offset=bevel, segments=2, affect='EDGES', profile=0.5, clamp_overlap=True)
    if m is not None:
        bm.transform(m)
    return bm


def ico(r, sub=1, m=None, jitter=0.0, rng=None, sy=1.0):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    rng = rng or random.Random(1)
    for v in bm.verts:
        k = 1 + (rng.random() - .5) * 2 * jitter
        v.co = Vector((v.co.x * k, v.co.y * k * sy, v.co.z * k))
    if m is not None:
        bm.transform(m)
    return bm


def prism(pts, z0, z1, m=None):
    """Extrude a 2D polygon (x, y), counter-clockwise, from z0 to z1."""
    bm = bmesh.new()
    a = [bm.verts.new((x, y, z0)) for x, y in pts]
    b = [bm.verts.new((x, y, z1)) for x, y in pts]
    n = len(pts)
    bm.faces.new(list(reversed(a)))
    bm.faces.new(b)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if m is not None:
        bm.transform(m)
    return bm


def tier(r, y0, h, n=16, jag=0.74, droop=0.14, rng=None, bottom=0.25):
    """A jagged pine tier: a star-shaped skirt rising to a point."""
    rng = rng or random.Random(2)
    bm = bmesh.new()
    apex = bm.verts.new((rng.uniform(-.04, .04), y0 + h, rng.uniform(-.04, .04)))
    off = rng.random() * 2 * PI
    ring = []
    for i in range(n):
        a = off + 2 * PI * i / n
        out = i % 2 == 0
        rr = r * (1 if out else jag) * (1 + rng.uniform(-.07, .07))
        yy = y0 + (-droop if out else droop * .5) + rng.uniform(-.04, .04)
        ring.append(bm.verts.new((math.cos(a) * rr, yy, math.sin(a) * rr)))
    c = bm.verts.new((0, y0 + h * bottom, 0))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((apex, ring[j], ring[i]))
        bm.faces.new((c, ring[i], ring[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return bm


def join(*bms):
    out = bmesh.new()
    for b in bms:
        tmp = b.copy()
        me = __import__('bpy').data.meshes.new('tmp')
        tmp.to_mesh(me)
        out.from_mesh(me)
        __import__('bpy').data.meshes.remove(me)
    return out


# ---------- ambient occlusion, baked per face corner ----------
_DIRS = None


def _dirs(k=48):
    global _DIRS
    if _DIRS is None:
        rng = random.Random(7)
        d = []
        for i in range(k):
            u, v = (i + .5) / k, rng.random()
            r, a = math.sqrt(u), 2 * PI * v
            d.append((r * math.cos(a), r * math.sin(a), math.sqrt(max(0, 1 - u))))
        _DIRS = d
    return _DIRS


def bake(model):
    verts, polys = [], []
    for p in model.parts:
        if not p['occ']:
            continue
        for f in p['bm'].faces:
            base = len(verts)
            verts += [l.vert.co.copy() for l in f.loops]
            polys.append(tuple(range(base, base + len(f.loops))))
    if model.ground:
        g = 400
        base = len(verts)
        verts += [Vector((-g, -0.002, -g)), Vector((-g, -0.002, g)), Vector((g, -0.002, g)), Vector((g, -0.002, -g))]
        polys.append((base, base + 1, base + 2, base + 3))
    bvh = BVHTree.FromPolygons(verts, polys)
    D, maxd = _dirs(), model.ao_dist
    out = []
    for p in model.parts:
        tris = []
        for f in p['bm'].faces:
            n = f.normal.normalized()
            t = n.orthogonal().normalized()
            b = n.cross(t)
            cen = f.calc_center_median()
            corners = []
            for l in f.loops:
                c = l.vert.co
                o = c + (cen - c) * 0.18 + n * 0.012
                occ = 0.0
                for dx, dy, dz in D:
                    d = t * dx + b * dy + n * dz
                    hit = bvh.ray_cast(o, d, maxd)
                    if hit[0] is not None:
                        occ += 1 - (hit[3] / maxd) ** 2 * 0.6
                ao = 1 - model.ao_strength * occ / len(D)
                corners.append((Vector((c.x, c.y, c.z)), ao))
            tris.append(corners)
        out.append(tris)
    return out
