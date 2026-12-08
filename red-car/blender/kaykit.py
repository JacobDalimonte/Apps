"""KayKit City Builder Bits (CC0, Kay Lousberg) -> SCENERY_MODELS entries.
Texture colours sampled per vertex into vertex colours. Front of each building faces -x at x=0,
centred on z, sitting on y=0. Window glass goes into a separate '<name>_w' model."""
import bpy, json, base64, struct, math, sys, os
from mathutils import Vector
from PIL import Image
SRC='/tmp/kk/addons/kaykit_city_builder_bits/Assets/gltf/'
tex=Image.open(SRC+'citybits_texture.png').convert('RGB');TW,TH=tex.size;px=tex.load()
def samp(u,v):
    u-=math.floor(u);v-=math.floor(v);return px[min(TW-1,int(u*TW)),min(TH-1,int((1-v)*TH))]
def cell(u,v):
    u-=math.floor(u);v-=math.floor(v);return (int(u*8),int((1-v)*4))
ITEMS={'kk_bA':'building_A_withoutBase','kk_bB':'building_B_withoutBase','kk_bC':'building_C_withoutBase','kk_bD':'building_D_withoutBase',
 'kk_bE':'building_E_withoutBase','kk_bF':'building_F_withoutBase','kk_bG':'building_G_withoutBase','kk_bH':'building_H_withoutBase',
 'kk_bench':'bench','kk_hydrant':'firehydrant','kk_dumpster':'dumpster','kk_light':'streetlight','kk_trash':'trash_A'}
GLASS=[tuple(map(int,c.split(','))) for c in os.environ.get('GLASS','3,0').split(';')]
BLD={'kk_bA','kk_bB','kk_bC','kk_bD','kk_bE','kk_bF','kk_bG','kk_bH'}
FRONT=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '+z'
out={};info={}
def pack(tris):
    pos=[];col=[]
    mx=max(abs(c) for t in tris for p,_ in t for c in p) or 1;q=mx/32000
    for t in tris:
        for p,c in t: pos+=[round(p[0]/q),round(p[1]/q),round(p[2]/q)];col+=list(c)
    return q,base64.b64encode(struct.pack('<%dh'%len(pos),*pos)).decode(),base64.b64encode(bytes(col)).decode()
for name,f in ITEMS.items():
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=SRC+f+'.gltf')
    tris_body=[];tris_win=[];cells={}
    for o in [o for o in bpy.context.scene.objects if o.type=='MESH']:
        me=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();me.calc_loop_triangles();uv=me.uv_layers.active.data;W=o.matrix_world
        for lt in me.loop_triangles:
            pts=[];us=[]
            for li in lt.loops:
                b=W@me.vertices[me.loops[li].vertex_index].co;xg,yg,zg=b.x,b.z,-b.y   # glTF axes
                if FRONT=='+z':X,Z=-zg,xg
                elif FRONT=='-z':X,Z=zg,-xg
                elif FRONT=='+x':X,Z=-xg,-zg
                else:X,Z=xg,zg
                u,v=uv[li].uv;pts.append(((X,yg,Z),samp(u,v)));us.append((u,v))
            cu=sum(a for a,_ in us)/3;cv=sum(b for _,b in us)/3;ce=cell(cu,cv);cells[ce]=cells.get(ce,0)+1
            a=Vector(pts[0][0]);b=Vector(pts[1][0]);c=Vector(pts[2][0]);nrm=(b-a).cross(c-a);nrm=nrm.normalized() if nrm.length>0 else nrm
            (tris_win if ce in GLASS and abs(nrm.y)<0.5 and name in BLD else tris_body).append(pts)
    allp=[p for t in tris_body+tris_win for p,_ in t];mnx=min(p[0] for p in allp);mny=min(p[1] for p in allp);mnz=min(p[2] for p in allp);mxz=max(p[2] for p in allp);mxx=max(p[0] for p in allp);mxy=max(p[1] for p in allp)
    sh=lambda t:[((p[0]-mnx,p[1]-mny,p[2]-(mnz+mxz)/2),c) for p,c in t]
    tris_body=[sh(t) for t in tris_body];tris_win=[sh(t) for t in tris_win]
    q,P,C=pack(tris_body);out[name]=[q,[['',P,C]]]
    if tris_win:q2,P2,C2=pack(tris_win);out[name+'_w']=[q2,[['glass',P2,C2]]]
    info[name]={'tris':len(tris_body),'win':len(tris_win),'size':[round(mxx-mnx,2),round(mxy-mny,2),round(mxz-mnz,2)],'cells':sorted(cells.items(),key=lambda x:-x[1])[:6]}
json.dump(out,open('/tmp/kaykit_models.json','w'),separators=(',',':'));json.dump(info,open('/tmp/kaykit_info.json','w'))
print('DONE')
