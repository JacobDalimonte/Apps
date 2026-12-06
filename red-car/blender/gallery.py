import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import models as MD
from lib import bake, hexc, s2l
bpy.ops.wm.read_factory_settings(use_empty=True)
names=['tractor','pond','slide','busstop','bench','hydrant','bin','mailbox','house2','barn','silo','watertower','acunit','pine_a','round_a','round_b']
TINT={'pine':'#3a8a52','pine2':'#3a8a52','can':'#5fae4f','can2':'#6cbd5e','wall':'#f6d6a8','roof':'#b5523f','shutter':'#2e6f8e','mbox':'#3f6fb5','water':'#5fb4e0','awn':'#e86a5a','trimb':'#a08f80'}
cols=4
for idx,n in enumerate(names):
    m=MD.M[n];baked=bake(m)
    verts=[];faces=[];colors=[]
    for p,tl in zip(m.parts,baked):
        if p['role']=='snow':continue
        base=[s2l(c) for c in hexc(p['col'])] if p['col'] else [s2l(c) for c in hexc(TINT.get(p['role'],'#ffffff'))]
        for t in tl:
            i=len(verts)
            for co,ao in t:
                verts.append((co.x,-co.z,co.y));colors.append((base[0]*ao,base[1]*ao,base[2]*ao,1))
            faces.append((i,i+1,i+2))
    me=bpy.data.meshes.new(n);me.from_pydata(verts,[],faces);me.update()
    ca=me.color_attributes.new('Col','FLOAT_COLOR','CORNER')
    for li,l in enumerate(me.loops):ca.data[li].color=colors[l.vertex_index]
    ob=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(ob)
    big=n in('house2','barn','watertower','pond','silo')
    sc=0.55 if big else 1.0
    ob.scale=(sc,sc,sc);ob.location=((idx%cols)*7.5,-(idx//cols)*7.5,0);ob.rotation_euler=(0,0,math.radians(-35))
mat=bpy.data.materials.new('vc');mat.use_nodes=True;nt=mat.node_tree
at=nt.nodes.new('ShaderNodeVertexColor');at.layer_name='Col';bs=nt.nodes['Principled BSDF'];nt.links.new(at.outputs['Color'],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=0.9
for ob in bpy.context.scene.objects:ob.data.materials.append(mat)
bpy.ops.mesh.primitive_plane_add(size=200,location=(11,-11,0));g=bpy.context.object;gm=bpy.data.materials.new('g');gm.use_nodes=True;gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.3,0.55,0.25,1);g.data.materials.append(gm)
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));bpy.context.scene.collection.objects.link(cam);cam.location=(11,-34,22);cam.rotation_euler=(math.radians(58),0,0);cam.data.lens=32;bpy.context.scene.camera=cam
sun=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN'));sun.data.energy=3.5;sun.rotation_euler=(math.radians(40),math.radians(20),math.radians(30));bpy.context.scene.collection.objects.link(sun)
w=bpy.data.worlds.new('w');w.use_nodes=True;w.node_tree.nodes['Background'].inputs['Color'].default_value=(0.6,0.75,0.9,1);w.node_tree.nodes['Background'].inputs['Strength'].default_value=0.8;bpy.context.scene.world=w
r=bpy.context.scene.render;r.engine='CYCLES';bpy.context.scene.cycles.samples=24;bpy.context.scene.cycles.device='CPU';r.resolution_x=1400;r.resolution_y=1000;r.filepath='/tmp/gallery.png'
bpy.ops.render.render(write_still=True)
