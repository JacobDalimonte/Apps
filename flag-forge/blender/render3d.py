"""Blender (bpy) 3D render of a generated flag: waving cloth on a pole with randomized scene.
Usage: python3 render3d.py spec.json flag.png out.png [samples] [width]"""
import sys, json, math, random
import numpy as np
import bpy

spec = json.load(open(sys.argv[1]))
flag_png, out = sys.argv[2], sys.argv[3]
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 48
RES_W = int(sys.argv[5]) if len(sys.argv) > 5 else 1280
rng = random.Random(str(spec.get("seed")) + "3d")

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = SAMPLES
sc.cycles.use_adaptive_sampling = True
try:
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
except Exception as e:
    print("denoise:", e)
sc.cycles.max_bounces = 6
sc.render.resolution_x, sc.render.resolution_y = RES_W, round(RES_W * 0.625)
sc.render.film_transparent = False
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast" if spec["time"] != "night" else "None"

# ---------------- flag cloth ----------------
ratio = spec["shape_ratio"]
Lw = 3.0
Hh = Lw * ratio
Ztop = 0.0
wind = {"calm": (0.09, 1.1, 0.3), "breeze": (0.17, 1.45, 0.14), "windy": (0.22, 1.9, 0.07), "gale": (0.28, 2.6, 0.03)}[spec["wind"]]
A, F, sag = wind
nu, nv = 140, max(40, int(140 * ratio))
u = np.linspace(0, 1, nu)[None, :]
v = np.linspace(0, 1, nv)[:, None]
ph1, ph2, ph3 = (rng.uniform(0, 6.28) for _ in range(3))
env = u ** 1.15
y = A * env * (np.sin(2 * np.pi * (F * u - 0.18 * v) + ph1) + 0.45 * np.sin(2 * np.pi * (F * 1.9 * u + 0.35 * v) + ph2)
               + 0.18 * np.sin(2 * np.pi * (F * 4.3 * u - 0.6 * v) + ph3) * u)
y = y * Lw * 0.6
zr = 0.03 * Lw * env * np.sin(2 * np.pi * (F * 1.3 * u + 0.2 * v) + ph2)
# keep cloth length: integrate x along each row so arc length ≈ Lw
du = Lw / (nu - 1)
dy = np.diff(y, axis=1)
dz = np.diff(zr, axis=1)
dx = np.sqrt(np.clip(du ** 2 - dy ** 2 - dz ** 2, (du * 0.35) ** 2, None))
x = np.concatenate([np.zeros((nv, 1)), np.cumsum(dx, axis=1)], axis=1)
z = Ztop - v * Hh - sag * Hh * (u ** 1.8) * (0.6 + 0.4 * v) + zr
verts = np.stack([x, y, z], axis=-1).reshape(-1, 3)
faces = []
for j in range(nv - 1):
    for i in range(nu - 1):
        a = j * nu + i
        faces.append((a, a + 1, a + nu + 1, a + nu))
me = bpy.data.meshes.new("flag")
me.from_pydata(verts.tolist(), [], faces)
me.update()
uvl = me.uv_layers.new(name="UVMap")
uvs = np.zeros((len(faces) * 4, 2))
k = 0
for j in range(nv - 1):
    for i in range(nu - 1):
        for (ii, jj) in [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]:
            uvs[k] = (ii / (nu - 1), 1 - jj / (nv - 1)); k += 1
uvl.data.foreach_set("uv", uvs.ravel())
for p in me.polygons:
    p.use_smooth = True
flag = bpy.data.objects.new("Flag", me)
sc.collection.objects.link(flag)
sol = flag.modifiers.new("thick", "SOLIDIFY"); sol.thickness = 0.004

# flag material
fab = spec["fabric"]
mat = bpy.data.materials.new("Cloth")
nt = mat.node_tree
N = nt.nodes; L = nt.links
bsdf = N.get("Principled BSDF")
tex = N.new("ShaderNodeTexImage"); tex.image = bpy.data.images.load(flag_png); tex.interpolation = "Cubic"
tc = N.new("ShaderNodeTexCoord")
col_out = tex.outputs["Color"]
alpha_out = tex.outputs["Alpha"]
# weave bump
wave = N.new("ShaderNodeTexWave"); wave.inputs["Scale"].default_value = 260; wave.wave_type = "BANDS"
wave2 = N.new("ShaderNodeTexWave"); wave2.inputs["Scale"].default_value = 260; wave2.bands_direction = "Y"
L.new(tc.outputs["UV"], wave.inputs["Vector"]); L.new(tc.outputs["UV"], wave2.inputs["Vector"])
addw = N.new("ShaderNodeMath"); addw.operation = "ADD"
L.new(wave.outputs["Fac"], addw.inputs[0]); L.new(wave2.outputs["Fac"], addw.inputs[1])
bump = N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = {"satin": 0.04, "velvet": 0.02, "nylon": 0.05}.get(fab, 0.12)
bump.inputs["Distance"].default_value = 0.002
L.new(addw.outputs[0], bump.inputs["Height"]); L.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
noise = N.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 6; noise.inputs["Detail"].default_value = 8
L.new(tc.outputs["UV"], noise.inputs["Vector"])
if fab in ("worn", "tattered"):
    mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MIX"
    ramp = N.new("ShaderNodeMapRange"); ramp.inputs["To Min"].default_value = 0.05; ramp.inputs["To Max"].default_value = 0.2
    L.new(noise.outputs["Fac"], ramp.inputs["Value"])
    L.new(ramp.outputs["Result"], mix.inputs["Factor"])
    L.new(col_out, mix.inputs["A"]); mix.inputs["B"].default_value = (0.78, 0.72, 0.6, 1)
    col_out = mix.outputs["Result"]
if fab == "tattered":
    # ragged fly edge: alpha cut where u + noise > threshold
    sep = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["UV"], sep.inputs["Vector"])
    n2 = N.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 14; n2.inputs["Detail"].default_value = 12
    L.new(tc.outputs["UV"], n2.inputs["Vector"])
    m1 = N.new("ShaderNodeMath"); m1.operation = "MULTIPLY_ADD"; m1.inputs[1].default_value = 0.22
    L.new(n2.outputs["Fac"], m1.inputs[0]); L.new(sep.outputs["X"], m1.inputs[2])
    lt = N.new("ShaderNodeMath"); lt.operation = "LESS_THAN"; lt.inputs[1].default_value = 1.03
    L.new(m1.outputs[0], lt.inputs[0])
    mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"
    L.new(alpha_out, mul.inputs[0]); L.new(lt.outputs[0], mul.inputs[1])
    alpha_out = mul.outputs[0]
L.new(col_out, bsdf.inputs["Base Color"])
L.new(alpha_out, bsdf.inputs["Alpha"])
prm = {"cotton": (0.78, 0.5, 0.0), "satin": (0.3, 0.15, 0.08), "nylon": (0.45, 0.2, 0.12), "worn": (0.85, 0.3, 0.0),
       "tattered": (0.85, 0.3, 0.0), "velvet": (0.95, 1.0, 0.0)}[fab]
bsdf.inputs["Roughness"].default_value = prm[0]
bsdf.inputs["Sheen Weight"].default_value = prm[1]
bsdf.inputs["Sheen Roughness"].default_value = 0.4
bsdf.inputs["Thin Wall"].default_value = True
bsdf.inputs["Transmission Weight"].default_value = prm[2]
if fab == "satin":
    bsdf.inputs["Anisotropic"].default_value = 0.5
flag.data.materials.append(mat)

# ---------------- pole ----------------
pole = spec["pole"]
pole_r = 0.045
if pole != "none":
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=pole_r, depth=20, location=(-pole_r, 0, Ztop + 0.12 - 10))
    po = bpy.context.object
    bpy.ops.object.shade_smooth()
    pm = bpy.data.materials.new("Pole"); pb = pm.node_tree.nodes["Principled BSDF"]
    pc = {"steel": ((0.75, 0.76, 0.78, 1), 1, 0.25), "gold": ((0.95, 0.7, 0.3, 1), 1, 0.2), "wood": ((0.35, 0.2, 0.1, 1), 0, 0.55),
          "white": ((0.9, 0.9, 0.9, 1), 0, 0.3), "black": ((0.02, 0.02, 0.02, 1), 0.3, 0.3)}[pole]
    pb.inputs["Base Color"].default_value = pc[0]; pb.inputs["Metallic"].default_value = pc[1]; pb.inputs["Roughness"].default_value = pc[2]
    po.data.materials.append(pm)
    gm = bpy.data.materials.new("Gold"); gb = gm.node_tree.nodes["Principled BSDF"]
    gb.inputs["Base Color"].default_value = (0.95, 0.72, 0.3, 1); gb.inputs["Metallic"].default_value = 1; gb.inputs["Roughness"].default_value = 0.18
    top = Ztop + 0.12
    fin = spec["finial"]
    if fin == "spear":
        bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.09, depth=0.35, location=(-pole_r, 0, top + 0.17))
    elif fin == "star":
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=(-pole_r, 0, top + 0.07))
        bpy.ops.object.shade_smooth(); bpy.context.object.data.materials.append(gm)
        pts = []
        for i in range(10):
            a = math.pi / 2 + i * math.pi / 5; r = 0.17 if i % 2 == 0 else 0.07
            pts.append((r * math.cos(a), 0, r * math.sin(a)))
        sm = bpy.data.meshes.new("star"); sm.from_pydata(pts + [(0, 0, 0)], [], [(i, (i + 1) % 10, 10) for i in range(10)])
        so = bpy.data.objects.new("Star", sm); so.location = (-pole_r, 0, top + 0.28); sc.collection.objects.link(so)
        sv = so.modifiers.new("s", "SOLIDIFY"); sv.thickness = 0.03
        sm.materials.append(gm)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.1, location=(-pole_r, 0, top + 0.1))
        bpy.ops.object.shade_smooth()
    if fin != "star":
        bpy.context.object.data.materials.append(gm)
    # rings holding the flag
    for zz in (Ztop - 0.05, Ztop - Hh + 0.05):
        bpy.ops.mesh.primitive_torus_add(major_radius=pole_r + 0.012, minor_radius=0.01, location=(-pole_r, 0, zz))
        bpy.context.object.data.materials.append(pm)

# ---------------- world & light ----------------
T = spec["time"]
LIGHT = {  # zenith, horizon, world strength, sun elev, sun colour, sun strength
    "day": ("#2F6FD0", "#BFE3FF", 1.0, 52, "#FFF6E8", 4.0),
    "golden_hour": ("#46679E", "#FFCF8A", 0.9, 12, "#FFB25E", 3.6),
    "sunset": ("#2B1B5A", "#FF7A45", 0.8, 4, "#FF6A2A", 3.0),
    "dawn": ("#5B6FB5", "#FFC3D6", 0.9, 9, "#FFD1DC", 2.6),
    "overcast": ("#8E98A2", "#D7DCE0", 1.6, 45, "#FFFFFF", 0.5),
    "night": ("#01030C", "#0D1C40", 0.25, 30, "#9DB4FF", 0.15),
    "storm": ("#23272E", "#5A616C", 0.9, 30, "#CFD8E6", 1.0),
    "studio": ("#1C1C20", "#3A3A42", 0.4, 40, "#FFFFFF", 0.0),
}[T]


def rgb(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x ** 2.2 for x in c) + (1,)


w = bpy.data.worlds.new("W"); sc.world = w
wn = w.node_tree.nodes; wl = w.node_tree.links
bg = wn["Background"]
wtc = wn.new("ShaderNodeTexCoord")
sepw = wn.new("ShaderNodeSeparateXYZ"); wl.new(wtc.outputs["Generated"], sepw.inputs["Vector"])
cr = wn.new("ShaderNodeValToRGB")
cr.color_ramp.elements[0].position = 0.0; cr.color_ramp.elements[0].color = rgb(LIGHT[1])
cr.color_ramp.elements[1].position = 0.55; cr.color_ramp.elements[1].color = rgb(LIGHT[0])
grad_in = sepw.outputs["Z"]
bd = spec["backdrop"]
if T == "studio" or bd == "plain":
    cr.color_ramp.elements[1].color = rgb(LIGHT[1]) if T != "studio" else rgb(LIGHT[0])
wl.new(grad_in, cr.inputs["Fac"])
sky_col = cr.outputs["Color"]
if bd == "clouds" and T != "studio":
    cn = wn.new("ShaderNodeTexNoise"); cn.inputs["Scale"].default_value = 3.0; cn.inputs["Detail"].default_value = 10
    wl.new(wtc.outputs["Generated"], cn.inputs["Vector"])
    cmr = wn.new("ShaderNodeMapRange"); cmr.inputs["From Min"].default_value = 0.5; cmr.inputs["From Max"].default_value = 0.75
    wl.new(cn.outputs["Fac"], cmr.inputs["Value"])
    mx = wn.new("ShaderNodeMix"); mx.data_type = "RGBA"
    cloud_c = {"night": (0.02, 0.025, 0.05, 1), "storm": (0.08, 0.085, 0.1, 1), "sunset": (1.0, 0.45, 0.35, 1),
               "golden_hour": (1.0, 0.75, 0.5, 1), "dawn": (1, 0.8, 0.85, 1)}.get(T, (0.95, 0.96, 1.0, 1))
    mx.inputs["B"].default_value = cloud_c
    wl.new(cmr.outputs["Result"], mx.inputs["Factor"]); wl.new(sky_col, mx.inputs["A"])
    sky_col = mx.outputs["Result"]
if bd == "city_glow" and T in ("night", "sunset", "storm", "dawn"):
    cr.color_ramp.elements[0].color = (0.35, 0.12, 0.03, 1)
if T == "night" and bd != "city_glow":
    st = wn.new("ShaderNodeTexVoronoi"); st.inputs["Scale"].default_value = 180
    wl.new(wtc.outputs["Generated"], st.inputs["Vector"])
    smr = wn.new("ShaderNodeMapRange"); smr.inputs["From Min"].default_value = 0.0; smr.inputs["From Max"].default_value = 0.045
    smr.inputs["To Min"].default_value = 6.0; smr.inputs["To Max"].default_value = 0.0
    wl.new(st.outputs["Distance"], smr.inputs["Value"])
    ad = wn.new("ShaderNodeMix"); ad.data_type = "RGBA"; ad.blend_type = "ADD"; ad.inputs["Factor"].default_value = 1
    cmb = wn.new("ShaderNodeCombineColor")
    for i in range(3): wl.new(smr.outputs["Result"], cmb.inputs[i])
    wl.new(sky_col, ad.inputs["A"]); wl.new(cmb.outputs["Color"], ad.inputs["B"])
    sky_col = ad.outputs["Result"]
wl.new(sky_col, bg.inputs["Color"])
bg.inputs["Strength"].default_value = LIGHT[2]

az = math.radians(rng.choice([-140, -120, -60, -40, 30]))
if LIGHT[5] > 0:
    sd = bpy.data.lights.new("Sun", "SUN"); sd.energy = LIGHT[5]; sd.color = rgb(LIGHT[4])[:3]
    sd.angle = math.radians(25 if T in ("overcast", "storm") else 1.5)
    so = bpy.data.objects.new("Sun", sd); sc.collection.objects.link(so)
    so.rotation_euler = (math.radians(90 - LIGHT[3]), 0, az)
cx, cz = Lw / 2, Ztop - Hh / 2
if T in ("night", "studio"):
    for (lx, ly, lz, e, c) in ([(1.5, -4, cz - 4, 1800, (1, 0.9, 0.75)), (-2, 3, cz + 2, 300, (0.6, 0.7, 1))] if T == "night"
                               else [(-2.5, -4, cz + 2, 900, (1, 0.97, 0.92)), (4.5, -3, cz + 1, 500, (0.9, 0.95, 1)), (2, 3, cz + 3, 600, (1, 1, 1))]):
        ld = bpy.data.lights.new("L", "SPOT" if T == "night" else "AREA"); ld.energy = e; ld.color = c
        if T == "night": ld.spot_size = math.radians(40); ld.spot_blend = 0.6
        else: ld.size = 2.5
        lo = bpy.data.objects.new("L", ld); lo.location = (lx, ly, lz); sc.collection.objects.link(lo)
        tc_ = lo.constraints.new("TRACK_TO"); tgt = bpy.data.objects.get("Tgt")
        if not tgt:
            tgt = bpy.data.objects.new("Tgt", None); tgt.location = (cx, 0, cz); sc.collection.objects.link(tgt)
        tc_.target = tgt; tc_.track_axis = "TRACK_NEGATIVE_Z"; tc_.up_axis = "UP_Y"
if T == "storm":
    sc.view_settings.exposure = 0.3

# ground for wide / field shots
cam_kind = spec["camera"]
if bd == "field" or cam_kind == "wide":
    gz = Ztop - Hh - 6.5
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, gz))
    gnd = bpy.context.object
    gmat = bpy.data.materials.new("Ground"); gn = gmat.node_tree.nodes; gb2 = gn["Principled BSDF"]
    gnz = gn.new("ShaderNodeTexNoise"); gnz.inputs["Scale"].default_value = 40
    gr = gn.new("ShaderNodeValToRGB")
    gr.color_ramp.elements[0].color = (0.04, 0.12, 0.02, 1) if T != "studio" else (0.05, 0.05, 0.06, 1)
    gr.color_ramp.elements[1].color = (0.12, 0.25, 0.04, 1) if T != "studio" else (0.1, 0.1, 0.11, 1)
    gmat.node_tree.links.new(gnz.outputs["Fac"], gr.inputs["Fac"]); gmat.node_tree.links.new(gr.outputs["Color"], gb2.inputs["Base Color"])
    gb2.inputs["Roughness"].default_value = 0.95
    gnd.data.materials.append(gmat)

# ---------------- camera ----------------
spread = max(Lw, Hh * 1.6)
CAM = {  # (x, y, z) relative to flag centre, lens
    "hero_low": ((-0.25, -1.45, -0.85), 30, 0.0),
    "eye_level": ((0.1, -2.0, 0.0), 40, 0.0),
    "close_up": ((0.25, -1.55, 0.05), 40, 0.05),
    "three_quarter": ((1.25, -1.5, -0.3), 38, 0.05),
    "wide": ((-0.05, -2.35, -0.6), 32, -0.1),
}[cam_kind]
cd = bpy.data.cameras.new("Cam"); cd.lens = CAM[1]
cam = bpy.data.objects.new("Cam", cd); sc.collection.objects.link(cam); sc.camera = cam
off = CAM[0]
cam.location = (cx + off[0] * spread, off[1] * spread, cz + off[2] * spread)
tgt = bpy.data.objects.new("CamTgt", None); tgt.location = (cx + CAM[2] * spread, 0, cz); sc.collection.objects.link(tgt)
ct = cam.constraints.new("TRACK_TO"); ct.target = tgt; ct.track_axis = "TRACK_NEGATIVE_Z"; ct.up_axis = "UP_Y"
if cam_kind == "close_up":
    cd.dof.use_dof = True; cd.dof.focus_object = tgt; cd.dof.aperture_fstop = 2.8

sc.render.filepath = out
sc.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True)
print("RENDERED", out)
