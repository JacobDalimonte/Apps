# Death Rally style pre-renders: one finished picture per car and upgrade stage, for the menus (angled)
# and for the races (straight down). Usage: python3 prerender.py <car> <stage 0|1|2> <out_dir> [samples]
import bpy, sys, math, mathutils
car, stage, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 64
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=f'/home/claude/kd/cars/car_{car}.glb')
objs = {o.name: o for o in bpy.data.objects}
A = {n: o.matrix_world.translation.copy() for n, o in objs.items() if n.startswith('A_')}

def part(name, loc, rot=0, scale=1.0):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f'/tmp/parts/{name}.glb')
    new = [o for o in bpy.data.objects if o not in before]
    root = [o for o in new if o.parent is None]
    for o in root:
        o.location = loc; o.rotation_euler = (0, 0, rot); o.scale = (scale, scale, scale)
    return new

# stage 0 stock, 1 mid, 2 maxed
show = set()
if stage >= 1: show |= {'opt_armorL', 'opt_armorR', 'opt_scoop'}
if stage >= 2: show |= {'opt_pipeL', 'opt_pipeR', 'opt_wing'}
for n, o in objs.items():
    if n.startswith('opt_') or n.startswith('decal'):
        o.hide_render = n not in show
TK = [1.0, 1.15, 1.32][stage]
lift = [0, .05, .12][stage]
body = [o for n, o in objs.items() if o.type == 'MESH' and not n.startswith('wheel_')]
for o in body: o.location.z += lift
for n, o in objs.items():
    if n.startswith('wheel_'):
        o.scale = (o.scale[0] * TK, o.scale[1] * (1 + (TK - 1) * .6), o.scale[2] * TK)
        o.location.z = o.location.z * TK
hood = A.get('A_hood', mathutils.Vector((1.6, 0, 1))) + mathutils.Vector((0, 0, lift))
roof = A.get('A_roof', mathutils.Vector((-.4, 0, 1.5))) + mathutils.Vector((0, 0, lift))
rear = A.get('A_rear', mathutils.Vector((-2.5, 0, .5))) + mathutils.Vector((0, 0, lift))
front = A.get('A_front', mathutils.Vector((2.5, 0, .45))) + mathutils.Vector((0, 0, lift))
# twin hood guns on every car (Wreck Rally's main guns), more gear with each stage
W = max(abs(o.dimensions.y) for n, o in objs.items() if n == 'car_body') / 2
for s in (-1, 1):
    part('p_gun_mg', hood + mathutils.Vector((-.25, s * W * .5, -.02)), 0, .7 + .08 * stage)
if stage >= 1:
    part('p_rockets', roof + mathutils.Vector((-.15, .42, 0)), 0, .55)
    part('p_rockets', roof + mathutils.Vector((-.15, -.42, 0)), 0, .55)
if stage >= 2:
    part('p_blower', hood + mathutils.Vector((-.15, 0, -.04)), 0, .75)
    part('p_ram', front + mathutils.Vector((.05, 0, 0)), 0, W * .95)
    part('p_turbo', rear + mathutils.Vector((-.05, 0, .1)), math.pi, .9)

# paint and finish
for m in bpy.data.materials:
    if not m.use_nodes: continue
    b = m.node_tree.nodes.get('Principled BSDF')
    if not b: continue
    n = m.name.split('.')[0]
    if n in ('paint', 'paintT') or n.startswith('stripe'):
        b.inputs['Base Color'].default_value = (0.72, 0.72, 0.72, 1)
        b.inputs['Metallic'].default_value = .35; b.inputs['Roughness'].default_value = .28
        b.inputs['Coat Weight'].default_value = .8
    if n == 'kitP':
        b.inputs['Base Color'].default_value = (0.09, 0.1, 0.11, 1); b.inputs['Metallic'].default_value = .7; b.inputs['Roughness'].default_value = .35
    if n.startswith('glass'):
        b.inputs['Base Color'].default_value = (.02, .04, .07, 1); b.inputs['Roughness'].default_value = .05; b.inputs['Metallic'].default_value = .6
        b.inputs['Alpha'].default_value = 1

# render setup: Cycles, transparent background so the game can put the car on any floor
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.device = 'CPU'
sc.render.film_transparent = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (.16, .18, .22, 1); world.node_tree.nodes['Background'].inputs[1].default_value = .7
def light(name, loc, energy, size, col=(1, 1, 1)):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = energy; d.size = size; d.color = col
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (mathutils.Vector((0, 0, 0)) - mathutils.Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
light('key', (3, 4, 7), 2200, 5); light('fill', (-5, -3, 3), 500, 6, (.7, .8, 1)); light('rim', (-6, 4, 2.5), 900, 3, (1, .85, .75))
cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); bpy.context.collection.objects.link(cam); sc.camera = cam

def aim(target):
    cam.rotation_euler = (mathutils.Vector(target) - cam.location).to_track_quat('-Z', 'Y').to_euler()

# frame sizes from the body, so every stage of a car lines up
bd = objs['car_body'].dimensions
LEN, WID = bd.x + 1.6, max(bd.y, 2.0) + 1.4
PPM = 100
import json, os
def shots(tag):
    # menu picture: three-quarter view from the front left, distance scaled to the car
    k = max(1.0, bd.x / 5.12)
    cam_d.type = 'PERSP'; cam_d.lens = 50
    cam.location = (8.6 * k, 6.9 * k, 4.6 * k); aim((0, 0, .5 * k))
    sc.render.resolution_x, sc.render.resolution_y = 960, 576
    sc.render.filepath = f'{out}/{car}_s{stage}_menu{tag}.png'; bpy.ops.render.render(write_still=True)
    # race sprite: straight down, orthographic, car facing right
    cam_d.type = 'ORTHO'; cam_d.ortho_scale = LEN
    cam.location = (0, 0, 30); cam.rotation_euler = (0, 0, 0)
    sc.render.resolution_x, sc.render.resolution_y = int(round(LEN * PPM / 2)) * 2, int(round(WID * PPM / 2)) * 2
    sc.render.filepath = f'{out}/{car}_s{stage}_top{tag}.png'; bpy.ops.render.render(write_still=True)
shots('')
# paint mask: paint glows white, everything else black
sc.cycles.samples = 8; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
world.node_tree.nodes['Background'].inputs[1].default_value = 0
for m in bpy.data.materials:
    if not m.use_nodes: continue
    nt = m.node_tree; outn = [x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL']
    if not outn: continue
    n = m.name.split('.')[0]; isp = n in ('paint', 'paintT') or n.startswith('stripe')
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, 1, 1, 1) if isp else (0, 0, 0, 1); e.inputs[1].default_value = 1
    nt.links.new(e.outputs[0], outn[0].inputs[0])
for o in bpy.data.objects:
    if o.type == 'LIGHT': o.hide_render = True
shots('_m')
wh = [[round(o.location.x * 10, 2), round(o.location.y * 10, 2)] for n, o in objs.items() if n.startswith('wheel_')]
r0 = max((o.dimensions.z for n, o in objs.items() if n.startswith('wheel_')), default=.68) / 2
json.dump({'len': LEN, 'wid': WID, 'ppm': PPM, 'wheels': wh, 'wr': round(r0 * 10, 2), 'gx': round((hood.x + .8) * 10, 2)}, open(f'{out}/{car}_s{stage}.json', 'w'))
print('DONE', car, stage)
