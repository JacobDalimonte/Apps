#!/usr/bin/env python3
"""Turns the Sketchfab models for Red Plane, Red Train and Red Rocket into the
same compact format as lib/red-suv.js (flat triangles, baked colours, a paint mask).

    python3 red-car/variants/models.py <folder with plane/ train/ rocket/ m.bin>

Needs: pip install trimesh pillow scipy. Writes red-car/lib/red-<name>.js.
"""
import base64, colorsys, json, math, os, sys
import numpy as np
import trimesh

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.join(os.path.dirname(HERE), 'lib')

MODELS = {
    'plane': dict(var='RED_PLANE', length=7.5, axis='z',
                  credit='"Cartoon Plane" by Jorge Mayoral Asensi (https://sketchfab.com/3d-models/edbb12ffdd3c408d8908e02cbc1ba137), CC BY 4.0',
                  paint=lambda rgb, mat: _blue(rgb)),
    'train': dict(var='RED_TRAIN', length=16.0, axis='z',
                  credit='"Train | Locomotive, Low-poly locomotive" by Nikcore (https://sketchfab.com/3d-models/0eea1fa85cfa40769ce8e0cbb98e1d05), CC BY 4.0',
                  paint=lambda rgb, mat: 'custom8' in mat, skip=('attachment_barrelThin',), flip=True),
    'rocket': dict(var='RED_ROCKET', length=6.0, axis='y', tilt=True,
                   credit='"Rocket Ship - Low Poly" by Billy Jackman (https://sketchfab.com/3d-models/96858de4225f42048c88be630697f9cb), CC BY 4.0',
                   paint=lambda rgb, mat: 'Material_28' in mat),
}


def _blue(rgb):
    h, s, v = colorsys.rgb_to_hsv(*(c / 255 for c in rgb))
    return 0.5 < h < 0.72 and s > 0.35 and v > 0.25


def corner_colours(g):
    """One colour per face corner: texture at the corner's UV, times the base colour."""
    n = len(g.faces)
    vis = g.visual
    mat = getattr(vis, 'material', None)
    base = np.array([255, 255, 255, 255], float)
    if mat is not None and getattr(mat, 'baseColorFactor', None) is not None:
        base = np.array(mat.baseColorFactor, float)
        if base.max() <= 1.0:
            base *= 255
    tex = getattr(mat, 'baseColorTexture', None) if mat is not None else None
    uv = getattr(vis, 'uv', None)
    if tex is not None and uv is not None and len(uv):
        im = np.asarray(tex.convert('RGB'), float)
        h, w = im.shape[:2]
        fu = uv[g.faces.reshape(-1)]
        x = np.clip((fu[:, 0] % 1.0) * (w - 1), 0, w - 1).astype(int)
        y = np.clip((1 - fu[:, 1] % 1.0) * (h - 1), 0, h - 1).astype(int)
        col = im[y, x] * base[:3] / 255
    else:
        col = np.tile(base[:3], (n * 3, 1))
    return col, getattr(mat, 'name', '') or ''


def convert(name, src):
    cfg = MODELS[name]
    scene = trimesh.load(src, file_type='glb', force='scene')
    P, C, K = [], [], []
    for node in scene.graph.nodes_geometry:
        tf, gname = scene.graph[node]
        if any(x in gname for x in cfg.get('skip', ())):
            continue
        g = scene.geometry[gname].copy()
        g.apply_transform(tf)
        col, mat = corner_colours(g)
        tri = g.vertices[g.faces.reshape(-1)]
        P.append(tri)
        C.append(col)
        k = np.array([1 if cfg['paint'](tuple(c), mat) else 0 for c in col], np.uint8)
        K.append(k)
    P = np.concatenate(P)
    C = np.concatenate(C)
    K = np.concatenate(K)
    if cfg.get('tilt'):
        # the rocket lies on a diagonal: stand it up along +y
        a = math.radians(45)
        R = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])
        P = P @ R.T
        if P[:, 1].max() + P[:, 1].min() < 0:
            P[:, 1] *= -1
            P[:, 0] *= -1
    if cfg.get('flip'):
        P[:, 2] *= -1
        P[:, 0] *= -1
    lo, hi = P.min(0), P.max(0)
    ax = {'x': 0, 'y': 1, 'z': 2}[cfg['axis']]
    s = cfg['length'] / (hi[ax] - lo[ax])
    P = (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * s
    out = {
        'p': base64.b64encode(P.astype(np.float32).tobytes()).decode(),
        'c': base64.b64encode(np.clip(C, 0, 255).astype(np.uint8).tobytes()).decode(),
        'k': base64.b64encode(K.tobytes()).decode(),
    }
    path = os.path.join(LIB, f'red-{name}.js')
    with open(path, 'w') as f:
        f.write(f'/* {cfg["credit"]}. Colours baked, repainted red. */\nwindow.{cfg["var"]}=' + json.dumps(out) + ';\n')
    print(name, len(P) // 3, 'triangles, paint', int(K.sum()) // 3, 'size', [round(v, 2) for v in (P.max(0) - P.min(0))], os.path.getsize(path) // 1024, 'KB')


if __name__ == '__main__':
    root = sys.argv[1]
    for n in MODELS:
        convert(n, os.path.join(root, n, 'm.bin'))
