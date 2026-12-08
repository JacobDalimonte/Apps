// Slam Squad player renderer: builds a player from the CC0 Quaternius Universal Base Character,
// poses it with the CC0 Universal Animation Library and renders every sprite frame, on the device.
import * as THREE from 'three';
import {GLTFLoader} from './jsm/loaders/GLTFLoader.js';
import * as SU from './jsm/utils/SkeletonUtils.js';
const BASE=new URL('./',import.meta.url).href;
const PPM=140, FW=336, FH=420, FOOT=28;
let r=null; const sc=new THREE.Scene();
sc.add(new THREE.HemisphereLight(0xfff4e6,0x5a3a20,1.25));
const key=new THREE.DirectionalLight(0xffffff,2.6); key.position.set(-1.5,3,4); sc.add(key);
const rim=new THREE.DirectionalLight(0x9fc4ff,2.2); rim.position.set(2.5,1.5,-3); sc.add(rim);
const fill=new THREE.DirectionalLight(0xffd9b0,.7); fill.position.set(3,.5,2); sc.add(fill);
const PITCH=0.38;
const cam=new THREE.OrthographicCamera(-FW/2/PPM,FW/2/PPM,FH/2/PPM,-FH/2/PPM,.1,50);
const cy=(FH/2-FOOT)/PPM;
{ const up=new THREE.Vector3(0,Math.cos(PITCH),-Math.sin(PITCH)), dir=new THREE.Vector3(0,-Math.sin(PITCH),-Math.cos(PITCH));
  const tgt=up.clone().multiplyScalar(cy); cam.position.copy(tgt).addScaledVector(dir,-20); cam.up.copy(up); cam.lookAt(tgt); cam.updateMatrixWorld() }
let GLTF=null, UBC=null, T_SKIN, T_NRM, T_RGH, T_HN, ready=null;
export function init(){
  if(ready) return ready;
  ready=(async()=>{
    r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    r.setPixelRatio(2); r.setSize(FW,FH); r.setClearColor(0,0); r.outputColorSpace=THREE.SRGBColorSpace; r.toneMapping=THREE.ACESFilmicToneMapping; r.toneMappingExposure=1.05;
    const ld=new GLTFLoader();
    [GLTF,UBC]=await Promise.all([ld.loadAsync(BASE+'AnimationLibrary_Godot_Standard.gltf'),ld.loadAsync(BASE+'Superhero_Male_FullBody.gltf')]);
    const TL=new THREE.TextureLoader(); const tex=async(f,srgb)=>{const t=await TL.loadAsync(BASE+f); if(srgb)t.colorSpace=THREE.SRGBColorSpace; t.flipY=false; return t};
    [T_SKIN,T_NRM,T_RGH,T_HN]=await Promise.all([tex('T_Superhero_Male_Light.jpg',1),tex('T_Superhero_Male_Normal.jpg'),tex('T_Superhero_Male_Roughness.jpg'),tex('T_Hair_1_Normal.jpg')]);
    T_HN.wrapS=T_HN.wrapT=THREE.RepeatWrapping; T_HN.flipY=true; T_HN.needsUpdate=true;
  })();
  return ready;
}
const clip=n=>GLTF.animations.find(a=>a.name===n);
const V=(x,y,z)=>new THREE.Vector3(x,y,z).normalize();
const col=h=>new THREE.Color(h);
function setDir(C,name,d){ // point bone (its +Y axis) along model-space dir d
  const b=C.bone(name); b.parent.updateWorldMatrix(true,false); b.updateWorldMatrix(false,false);
  const wq=new THREE.Quaternion(); b.getWorldQuaternion(wq);
  const cur=new THREE.Vector3(0,1,0).applyQuaternion(wq);
  const rq=C.root.quaternion; const dw=d.clone().applyQuaternion(rq);
  const q=new THREE.Quaternion().setFromUnitVectors(cur,dw);
  const nw=q.multiply(wq); const pq=new THREE.Quaternion(); b.parent.getWorldQuaternion(pq);
  b.quaternion.copy(pq.invert().multiply(nw)); b.updateWorldMatrix(false,true);
}
function arm(C,s,up,fo){ setDir(C,'DEF-upper_arm'+s,up); setDir(C,'DEF-forearm'+s,fo); }
function leg(C,s,th,sh){ setDir(C,'DEF-thigh'+s,th); setDir(C,'DEF-shin'+s,sh); }
function sample(C,name,t,loopFrac){
  C.mixer.stopAllAction(); const cl=clip(name); const a=C.mixer.clipAction(cl); a.reset().play();
  C.mixer.setTime(loopFrac!==undefined?cl.duration*loopFrac:t);
  // keep in place
  const h=C.bone('DEF-hips'); const rt=C.bone('root'); if(rt){rt.position.x=0;rt.position.z=0}
  h.position.x=0; h.position.z=0;
  C.root.updateMatrixWorld(true);
}
// R side is model -x (character faces +z)
const FR={
 idle:[], dribI:[], run:[], dribR:[], shoot:[], dunk:[], block:[], shove:[], swipe:[], pass:[], down:[], fall:[]
};
function dribArm(C,k){ arm(C,'R',V(-.35,-.9,.25),V(-.15,-.85+k*.12,.45)); arm(C,'L',V(.5,-.75,.3),V(.3,-.35,.85)); }
const FRAMES=[];
const add=(n,f)=>FRAMES.push([n,f]);
for(let i=0;i<8;i++)add('idle',C=>{sample(C,'Idle_Loop',0,i/8); arm(C,'R',V(-.3,-.9,.15),V(-.15,-.8,.5)); arm(C,'L',V(.3,-.9,.15),V(.15,-.8,.5))});
for(let i=0;i<8;i++)add('dribI',C=>{sample(C,'Idle_Loop',0,i/8); dribArm(C,Math.sin(i/8*Math.PI*2))});
for(let i=0;i<12;i++)add('run',C=>{sample(C,'Sprint_Loop',0,i/12)});
for(let i=0;i<12;i++)add('dribR',C=>{sample(C,'Jog_Fwd_Loop',0,i/12); dribArm(C,Math.sin(i/12*Math.PI*2))});
// shoot: gather, apex, follow-through
add('shoot',C=>{sample(C,'Jump_Start',.05); arm(C,'R',V(-.25,.2,1),V(-.05,1,.25)); arm(C,'L',V(.35,.15,1),V(-.1,1,.3))});
add('shoot',C=>{sample(C,'Jump_Loop',0,.3); arm(C,'R',V(-.12,1,.3),V(-.02,1,.15)); arm(C,'L',V(.3,.85,.45),V(-.15,1,.2))});
add('shoot',C=>{sample(C,'Jump_Loop',0,.45); arm(C,'R',V(-.08,.98,.3),V(0,.9,.45)); arm(C,'L',V(.3,.8,.5),V(-.05,.95,.3))});
add('shoot',C=>{sample(C,'Jump_Loop',0,.6); arm(C,'R',V(-.05,.85,.55),V(0,.55,.85)); arm(C,'L',V(.35,.6,.6),V(.2,.4,.9))});
// dunk: leap (ball back), reach, slam, hang
add('dunk',C=>{sample(C,'Jump_Loop',0,.2); arm(C,'R',V(-.1,.95,-.3),V(0,.5,-.85)); arm(C,'L',V(.3,.6,.7),V(.1,.9,.3)); leg(C,'L',V(.05,-.3,.95),V(0,-1,.1)); leg(C,'R',V(-.05,-.95,-.2),V(0,-.7,-.7))});
add('dunk',C=>{sample(C,'Jump_Loop',0,.4); arm(C,'R',V(-.08,1,.25),V(-.02,1,.2)); arm(C,'L',V(.4,-.2,.85),V(.3,.2,.9)); leg(C,'L',V(.05,-.4,.9),V(0,-.9,-.3)); leg(C,'R',V(-.05,-.95,-.1),V(0,-.8,-.55))});
add('dunk',C=>{sample(C,'Jump_Loop',0,.5); arm(C,'R',V(-.05,.55,.83),V(0,-.35,.94)); arm(C,'L',V(.35,.75,.5),V(.1,1,.1)); leg(C,'L',V(.08,-.5,.85),V(0,-1,0)); leg(C,'R',V(-.08,-.8,.5),V(0,-1,-.2))});
add('dunk',C=>{sample(C,'Jump_Loop',0,.5); arm(C,'R',V(-.18,1,.25),V(-.05,1,.15)); arm(C,'L',V(.18,1,.25),V(.05,1,.15)); leg(C,'L',V(.06,-1,.25),V(0,-1,-.15)); leg(C,'R',V(-.06,-1,.05),V(0,-.9,-.4))});
add('block',C=>{sample(C,'Jump_Loop',0,.2); arm(C,'R',V(-.35,.75,.5),V(-.2,.9,.4)); arm(C,'L',V(.35,.75,.5),V(.2,.9,.4))});
add('block',C=>{sample(C,'Jump_Loop',0,.4); arm(C,'R',V(-.3,1,.15),V(-.15,1,.05)); arm(C,'L',V(.3,1,.15),V(.15,1,.05))});
add('shove',C=>{sample(C,'Punch_Cross',.1); arm(C,'R',V(-.3,-.2,.9),V(-.1,.3,.95)); arm(C,'L',V(.3,-.2,.9),V(.1,.3,.95))});
add('shove',C=>{sample(C,'Punch_Cross',.25); arm(C,'R',V(-.2,.05,1),V(-.1,.12,1)); arm(C,'L',V(.2,.05,1),V(.1,.12,1))});
add('swipe',C=>{sample(C,'Idle_Loop',0,0); arm(C,'R',V(-.4,-.6,.6),V(-.2,-.5,.8)); arm(C,'L',V(.45,-.7,.4),V(.2,-.3,.9))});
add('swipe',C=>{sample(C,'Idle_Loop',0,0); arm(C,'R',V(-.15,-.35,.95),V(-.05,-.25,1)); arm(C,'L',V(.45,-.7,.4),V(.2,-.3,.9))});
add('pass',C=>{sample(C,'Idle_Loop',0,0); arm(C,'R',V(-.25,-.3,.9),V(-.1,.4,.9)); arm(C,'L',V(.25,-.3,.9),V(.1,.4,.9))});
add('pass',C=>{sample(C,'Idle_Loop',0,0); arm(C,'R',V(-.12,.12,1),V(-.03,.1,1)); arm(C,'L',V(.12,.12,1),V(.03,.1,1))});
for(const f of [.2,.4,.62,.99])add('down',C=>{const cl=clip('Death01'); sample(C,'Death01',cl.duration*f)});
add('fall',C=>{sample(C,'Hit_Chest',.12)});
add('fall',C=>{sample(C,'Hit_Chest',.3)});

const YAW=Math.PI/2-0.78; // face right, turned toward camera
const proj=v=>{const p=v.clone().project(cam);return [Math.round((p.x+1)/2*FW),Math.round((1-p.y)/2*FH)]};
const TMP=new THREE.Vector3(), TMP2=new THREE.Vector3();
function wpos(b,v=new THREE.Vector3()){return b.getWorldPosition(v)}
function buildSrc(){ const root=SU.clone(GLTF.scene); root.traverse(o=>{if(o.isMesh)o.visible=false}); sc.add(root); return {root,bone:n=>root.getObjectByName(n),mixer:new THREE.AnimationMixer(root)} }
const STY={buzz:1,fade:2,afro:3,flat:4,curly:5,mohawk:6,spiky:7,braids:8,long:9,bald:0};
function regionsUBC(mesh,S,J){
  const g=mesh.geometry=mesh.geometry.clone();
  const pos=g.attributes.position, si=g.attributes.skinIndex, sw=g.attributes.skinWeight, nrm=g.attributes.normal, n=pos.count;
  const bones=mesh.skeleton.bones.map(b=>b.name);
  const rest=new Float32Array(n*3), wts=new Float32Array(n*4);
  for(let i=0;i<n;i++){
    TMP.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld); rest[i*3]=TMP.x; rest[i*3+1]=TMP.y; rest[i*3+2]=TMP.z;
    let wa=0,wh=0,wl=0;
    for(let k=0;k<4;k++){ const w=sw.getComponent(i,k), nm=bones[si.getComponent(i,k)]||'';
      if(/upperarm|lowerarm|hand|index|middle|ring|pinky|thumb/.test(nm))wa+=w; else if(/Head/.test(nm))wh+=w; else if(/thigh|calf|foot|ball/.test(nm))wl+=w }
    wts[i*4]=wa; wts[i*4+1]=wh; wts[i*4+2]=wl;
    // baggy shorts / jersey thickness (vertex level)
    const y=TMP.y, ax=Math.abs(TMP.x); let push=0;
    if(wa<.5&&wh<.5){ if(y>J.knee+.1&&y<J.waist+.02) push=.03*Math.min(1,(y-J.knee-.1)/.06); else if(y>=J.waist+.02&&y<J.neck-.02) push=.01; }
    if(y<J.ankle+.02&&wl>.5) push=.008;
    if(push){ TMP2.fromBufferAttribute(nrm,i); pos.setXYZ(i,pos.getX(i)+TMP2.x*push,pos.getY(i)+TMP2.y*push,pos.getZ(i)+TMP2.z*push) }
  }
  g.setAttribute('rest',new THREE.BufferAttribute(rest,3)); g.setAttribute('wts',new THREE.BufferAttribute(wts,4));
  const C=k=>new THREE.Color(k);
  const U={tone:C(S.skin),jer:C(S.c1),trim:C(S.c2),shrt:C(S.c1).multiplyScalar(.8),shoe:C(S.shoe),hairc:C(S.hc),band:C(S.band||'#000'),
    hasBand:S.band?1:0, beard:S.beard?1:0, sty:STY[S.h]??1,
    waist:J.waist, knee:J.knee, ankle:J.ankle, neck:J.neck, shY:J.shoulderY, wristX:J.wristX, hc:J.hc, hr:J.hr};
  const m=new THREE.MeshStandardMaterial({map:T_SKIN,normalMap:T_NRM,roughnessMap:T_RGH,roughness:1,metalness:0});
  m.onBeforeCompile=sh=>{
    for(const k in U){ const v=U[k]; sh.uniforms[k]={value: v.isColor?new THREE.Vector3(v.r,v.g,v.b): v.isVector3?v: v} }
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest; attribute vec4 wts; varying vec3 vR; varying vec4 vWt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=rest; vWt=wts;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform vec3 tone,jer,trim,shrt,shoe,hairc,band,hc; uniform float hasBand,beard,sty,waist,knee,ankle,neck,shY,wristX,hr;
varying vec3 vR; varying vec4 vWt;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float jersey(vec3 p,float m){ // 1 inside the tank top, shrunk by margin m
  float ax=abs(p.x);
  if(p.y<waist+m||p.y>neck+.05-m) return 0.;
  float scoop = p.z>0. ? (neck-.075-m) + 2.2*ax*ax : (neck-.02-m)+1.5*ax*ax;   // neckline (front deeper)
  if(p.y>scoop && ax<.16) return 0.;
  if(p.y>shY-.15+m && ax>.145-m) return 0.;   // armholes / straps
  return 1.;
}`).replace('#include <map_fragment>',`#include <map_fragment>
{ vec3 ref=vec3(0.80,0.56,0.45); vec3 col=clamp(diffuseColor.rgb/ref*tone,0.,1.);
  float isArm=step(.25,vWt.x), isHead=step(.5,vWt.y), isLeg=step(.5,vWt.z);
  vec3 p=vR; float ax=abs(p.x); float cloth=0.; float rough=-1.;
  if(isHead<.5){
    if(isArm<.5 && jersey(p,0.)>.5){ col=jer*(.9+.1*vn(p.xy*400.)); cloth=1.; if(jersey(p,.016)<.5) col=trim; }
    else if(isArm<.5 && p.y<waist && p.y>knee+.09){ col=shrt; cloth=1.; if(p.y<knee+.125||p.y>waist-.028) col=trim; if(ax>.0 && abs(p.y-(knee+.2))<.0 ) col=trim; }
    else if(isLeg>.5 && p.y<ankle+.15 && p.y>ankle-.005){ col=vec3(.95); cloth=1.; if(abs(p.y-(ankle+.11))<.012) col=trim; }
    else if(isLeg>.5 && p.y<=ankle-.005){ col=shoe; cloth=.6; if(p.y<.03) col=vec3(.96); if(abs(p.y-.055)<.012) col=mix(trim,vec3(1.),.2); }
    if(isArm>.5 && hasBand>.5 && ax>wristX-.085 && ax<wristX-.02){ col=band; cloth=1.; }
  } else {
    vec3 r=(p-hc)/hr;
    float front=smoothstep(-.2,.9,r.z);
    float line=mix(-.42,.40,front) + (abs(r.x)>.72 ? .25*(abs(r.x)-.72)/.28 : 0.);  // hairline, lifted over the ears
    if(sty==2.) line=mix(-.05,.42,front);              // fade: high and tight
    if(sty==6.) line= abs(r.x)<.28 ? mix(-.4,.38,front) : 2.; // mohawk strip only
    float hairA=0.;
    if(sty>0.){ hairA=smoothstep(line-.03,line+.03,r.y);
      if(sty==2.) hairA*=mix(.55,1.,smoothstep(.1,.5,r.y)); if(sty==1.) hairA*=.92; }
    if(hairA>0.){ float strand=vn(vec2(atan(r.x,r.z)*28.,r.y*6.))*.5+vn(p.xz*900.)*.5; vec3 hcol=hairc*(.7+.5*strand);
      col=mix(col,hcol,hairA); cloth=max(cloth,hairA*.7); }
    if(beard>.5){ float b=smoothstep(-.18,-.26,r.y)*smoothstep(-.1,.25,r.z)*step(abs(r.x),.86);
      float lips= step(abs(r.x),.36)*step(-.5,r.y)*step(r.y,-.27)*step(.55,r.z);
      b*= (1.-lips); float st=.75+.25*vn(p.xy*1500.); col=mix(col,hairc*st,b*.9); }
    if(hasBand>.5){ float by=mix(.08,.30,front); if(abs(r.y-by)<.085){ col=band*(.92+.08*vn(vec2(atan(r.x,r.z)*40.,r.y*30.))); cloth=1.; } }
  }
  diffuseColor.rgb=col; vCloth=cloth; }`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.82,vCloth);').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,vCloth*.8));');
    sh.fragmentShader=sh.fragmentShader.replace('void main() {','float vCloth=0.;\nvoid main() {');
  };
  mesh.material=m;
}
function hairGroup(S,hr){ // volume pieces only; the cap, hairline and headband are painted on the skull
  const G=new THREE.Group();
  const mat=new THREE.MeshStandardMaterial({color:S.hc,roughness:.9,normalMap:T_HN,normalScale:new THREE.Vector2(1.5,1.5)});
  const s=(r,x,y,z,sx=1,sy=1,sz=1,ws=24)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,ws,Math.round(ws*.7)),mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);G.add(m);return m};
  switch(S.h){
    case 'afro': s(hr*1.16,0,hr*.5,-hr*.3,1.04,.9,1.0,32); break;
    case 'flat': s(hr*.98,0,hr*.42,-hr*.1,1.0,.7,1.0); { const t=new THREE.Mesh(new THREE.CylinderGeometry(hr*.84,hr*.92,hr*.32,28),mat); t.position.set(0,hr*.86,-hr*.12); G.add(t) } break;
    case 'curly': for(let i=0;i<70;i++){const a=i*2.39996,t=Math.acos(1-(i+.5)/70*1.05); const d=new THREE.Vector3(Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)); if(d.z>.55&&d.y<.55)continue; s(hr*.2,d.x*hr*1.0,d.y*hr*1.0+hr*.04,d.z*hr*1.0-hr*.04,1,1,1,10)} break;
    case 'mohawk': { const sh=new THREE.Shape(); sh.moveTo(-1.05,0); sh.quadraticCurveTo(-.9,.75,-.2,.85); sh.quadraticCurveTo(.5,.9,.95,.2); sh.lineTo(.9,0); sh.lineTo(-1.05,0);
      const g=new THREE.ExtrudeGeometry(sh,{depth:.26,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2}); g.translate(0,0,-.13); g.rotateY(Math.PI/2); g.scale(hr,hr,hr); const m=new THREE.Mesh(g,mat); m.position.set(0,hr*.62,-hr*.12); m.rotation.x=.12; G.add(m) } break;
    case 'spiky': for(let i=0;i<22;i++){const a=i*2.39996,t=.15+.95*((i+.5)/22); const d=new THREE.Vector3(Math.sin(t)*Math.cos(a),Math.cos(t)*.9+.1,Math.sin(t)*Math.sin(a)).normalize(); if(d.z>.5&&d.y<.6)continue; const cn=new THREE.Mesh(new THREE.ConeGeometry(hr*.19,hr*.55,7),mat); cn.position.copy(d).multiplyScalar(hr*.95); cn.position.y+=hr*.05; cn.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().add(new THREE.Vector3(0,.6,-.3)).normalize()); G.add(cn)} s(hr*.95,0,hr*.25,-hr*.06,1,.85,1); break;
    case 'braids': for(let i=0;i<11;i++){ const a=-1.35+i*.27; const c=new THREE.CatmullRomCurve3([new THREE.Vector3(Math.sin(a)*hr*.9,hr*.55,Math.cos(a)*hr*.2-hr*.1),new THREE.Vector3(Math.sin(a)*hr*1.02,hr*.05,-Math.abs(Math.cos(a))*hr*.75),new THREE.Vector3(Math.sin(a)*hr*1.05,-hr*.75,-Math.abs(Math.cos(a))*hr*.9-hr*.15),new THREE.Vector3(Math.sin(a)*hr*1.0,-hr*1.4,-hr*.95)]);
        G.add(new THREE.Mesh(new THREE.TubeGeometry(c,24,hr*.075,6),mat)) } break;
    case 'long': s(hr*.98,0,-hr*.2,-hr*.42,1.06,1.2,.8); { const t=new THREE.Mesh(new THREE.CylinderGeometry(hr*.75,hr*.55,hr*1.3,20),mat); t.position.set(0,-hr*.95,-hr*.55); t.rotation.x=.25; G.add(t) } break;
  }
  return G;
}
const MAP=[ // [srcBone, srcChild, dstBone, dstChild]
 ['DEF-spine001','DEF-spine002','spine_01','spine_02'],['DEF-spine002','DEF-spine003','spine_02','spine_03'],
 ['DEF-neck','DEF-head','neck_01','Head'],
 ...['L','R'].flatMap(s=>{const d=s.toLowerCase(); return [
  ['DEF-shoulder'+s,'DEF-upper_arm'+s,'clavicle_'+d,'upperarm_'+d],['DEF-upper_arm'+s,'DEF-forearm'+s,'upperarm_'+d,'lowerarm_'+d],['DEF-forearm'+s,'DEF-hand'+s,'lowerarm_'+d,'hand_'+d],['DEF-hand'+s,'DEF-f_middle01'+s,'hand_'+d,'middle_01_'+d],
  ['DEF-thigh'+s,'DEF-shin'+s,'thigh_'+d,'calf_'+d],['DEF-shin'+s,'DEF-foot'+s,'calf_'+d,'foot_'+d],['DEF-foot'+s,'DEF-toe'+s,'foot_'+d,'ball_'+d]]})];
function basis(u,s){ const x=u.clone().normalize(); const z=new THREE.Vector3().crossVectors(x,s).normalize(); const y=new THREE.Vector3().crossVectors(z,x); return new THREE.Matrix4().makeBasis(x,y,z) }
function applyWorldRot(b,q){ const wq=new THREE.Quaternion(); b.getWorldQuaternion(wq); const nw=q.clone().multiply(wq); const pq=new THREE.Quaternion(); b.parent.getWorldQuaternion(pq); b.quaternion.copy(pq.invert().multiply(nw)); b.updateWorldMatrix(false,true) }
function align2(b,cu,cs,tu,ts){ const Mc=basis(cu,cs), Mt=basis(tu,ts); const R=Mt.multiply(Mc.transpose()); applyWorldRot(b,new THREE.Quaternion().setFromRotationMatrix(R)) }
function retarget(src,D){
  const sb=src.bone, db=D.bone; const P=(f,n)=>wpos(f(n));
  // pelvis: up + side
  D.root.updateMatrixWorld(true);
  align2(db('pelvis'), P(db,'spine_01').sub(P(db,'pelvis')), P(db,'thigh_l').sub(P(db,'thigh_r')), P(sb,'DEF-spine001').sub(P(sb,'DEF-hips')), P(sb,'DEF-thighL').sub(P(sb,'DEF-thighR')));
  for(const [a,ac,b,bc] of MAP.slice(0,2)){ const cur=P(db,bc).sub(P(db,b)), tgt=P(sb,ac).sub(P(sb,a)); applyWorldRot(db(b),new THREE.Quaternion().setFromUnitVectors(cur.normalize(),tgt.normalize())) }
  align2(db('spine_03'), P(db,'neck_01').sub(P(db,'spine_03')), P(db,'upperarm_l').sub(P(db,'upperarm_r')), P(sb,'DEF-neck').sub(P(sb,'DEF-spine003')), P(sb,'DEF-upper_armL').sub(P(sb,'DEF-upper_armR')));
  for(const [a,ac,b,bc] of MAP.slice(2)){ const cur=P(db,bc).sub(P(db,b)), tgt=P(sb,ac).sub(P(sb,a)); applyWorldRot(db(b),new THREE.Quaternion().setFromUnitVectors(cur.normalize(),tgt.normalize())) }
  // head: copy the source head's rotation change
  const hq=new THREE.Quaternion(); sb('DEF-head').getWorldQuaternion(hq); const d=hq.multiply(src.headRest.clone().invert());
  const cur=new THREE.Quaternion(); db('Head').getWorldQuaternion(cur); applyWorldRot(db('Head'),d.multiply(D.headRest.clone()).multiply(cur.invert()));
}
function buildReal(S){
  const root=SU.clone(UBC.scene); sc.add(root); root.updateMatrixWorld(true);
  const bone=n=>root.getObjectByName(n);
  const meshes=[]; root.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;meshes.push(o)}});
  const J={}; const y=n=>wpos(bone(n)).y;
  J.waist=y('pelvis')+.1; J.knee=y('calf_l'); J.ankle=y('foot_l'); J.neck=y('neck_01'); J.shoulderY=y('upperarm_l'); J.shoulderX=Math.abs(wpos(bone('upperarm_l')).x);
  const hp=wpos(bone('Head')); J.wristX=Math.abs(wpos(bone('hand_l')).x); J.headZ=hp.z+.03; J.mouthY=hp.y+.03; J.chinY=hp.y-.08; J.chestZ=wpos(bone('spine_03')).z+.08;
  const body=meshes.find(m=>/SuperHero/i.test(m.name))||meshes[meshes.length-1];
  const hb=bone('Head'); const hw=wpos(hb);
  let top=-1e9; { const pos=body.geometry.attributes.position, si=body.geometry.attributes.skinIndex; const hi=body.skeleton.bones.indexOf(hb); for(let i=0;i<pos.count;i++){ if(si.getX(i)===hi){ const v=TMP.fromBufferAttribute(pos,i).applyMatrix4(body.matrixWorld); if(v.y>top)top=v.y } } }
  const hr=(top-hw.y)*.52; const centre=new THREE.Vector3(hw.x,hw.y+hr*.95,hw.z+.005); J.hr=hr; J.hc=centre.clone();
  regionsUBC(body,S,J);
  for(const m of meshes)if(m!==body&&/Eyebrows/i.test(m.name)){ m.material=m.material.clone(); m.material.color=new THREE.Color(S.hc).multiplyScalar(1.4) }
  const hg=hairGroup(S,hr); const want=new THREE.Matrix4().compose(centre,new THREE.Quaternion(),new THREE.Vector3(1,1,1));
  hb.updateWorldMatrix(true,false); const loc=hb.matrixWorld.clone().invert().multiply(want); loc.decompose(hg.position,hg.quaternion,hg.scale); hb.add(hg);
  const headRest=new THREE.Quaternion(); hb.getWorldQuaternion(headRest);
  return {root,bone,headRest};
}
// ---------- on-device rendering ----------
function grab(){ // 2x supersampled WebGL frame -> half-size 2D canvas with a soft dark outline
  const c=document.createElement('canvas'); c.width=FW; c.height=FH; const g=c.getContext('2d');
  g.imageSmoothingEnabled=true; g.imageSmoothingQuality='high'; g.drawImage(r.domElement,0,0,FW,FH);
  const sil=document.createElement('canvas'); sil.width=FW; sil.height=FH; const s=sil.getContext('2d');
  s.drawImage(c,0,0); s.globalCompositeOperation='source-in'; s.fillStyle='rgba(16,11,9,.85)'; s.fillRect(0,0,FW,FH);
  const o=document.createElement('canvas'); o.width=FW; o.height=FH; const og=o.getContext('2d');
  for(const [dx,dy] of [[-1.3,0],[1.3,0],[0,-1.3],[0,1.3],[-1,-1],[1,1],[-1,1],[1,-1]]) og.drawImage(sil,dx,dy);
  og.drawImage(c,0,0); return o;
}
function bbox(c){ const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let x0=c.width,y0=c.height,x1=-1,y1=-1;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){ if(d[(y*c.width+x)*4+3]>8){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y } }
  return x1<0?[0,0,1,1]:[x0,y0,x1+1,y1+1] }
function pose(src,D,f,n){
  src.root.rotation.y=0; src.root.position.set(0,0,0); src.root.updateMatrixWorld(true); f(src);
  D.root.rotation.y=0; D.root.position.set(0,0,0); D.bone('Head').scale.setScalar(1); D.root.updateMatrixWorld(true);
  retarget(src,D);
  applyWorldRot(D.bone('Head'),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-.45));
  D.bone('Head').scale.setScalar(1.8);
  D.root.rotation.y=YAW; D.root.updateMatrixWorld(true);
  let mn=1e9; const v=new THREE.Vector3(); D.root.traverse(o=>{ if(o.isBone&&!/index|middle|pinky|ring|thumb|leaf/.test(o.name)){ o.getWorldPosition(v); if(v.y<mn)mn=v.y } });
  D.root.position.y=-(mn-(n==='down'?.1:.045)); D.root.updateMatrixWorld(true);
}
function newSrc(){ const src=buildSrc(); src.root.updateMatrixWorld(true); src.headRest=new THREE.Quaternion(); src.bone('DEF-head').getWorldQuaternion(src.headRest); return src }
// all sprite frames, packed into one atlas canvas + frame list in the game's format
export async function renderPlayer(S,onProg){
  await init(); const src=newSrc(), D=buildReal(S);
  const frames=[], meta=[];
  for(let i=0;i<FRAMES.length;i++){ const [n,f]=FRAMES[i];
    pose(src,D,f,n); r.render(sc,cam); const c=grab(); const b=bbox(c);
    const hp=s=>proj(wpos(D.bone('middle_01_'+s))); meta.push({n,R:hp('r'),L:hp('l'),H:proj(wpos(D.bone('Head'))),ox:b[0],oy:b[1],w:b[2]-b[0],h:b[3]-b[1]});
    frames.push(c); if(onProg)onProg((i+1)/FRAMES.length); if(i%4===3) await new Promise(r=>setTimeout(r,0)) }
  sc.remove(src.root); sc.remove(D.root);
  const Wmax=2048; let x=0,y=0,rowh=0; const order=meta.map((m,i)=>i).sort((a,b)=>meta[b].h-meta[a].h);
  for(const i of order){ const m=meta[i]; if(x+m.w>Wmax){x=0;y+=rowh+2;rowh=0} m.x=x; m.y=y; x+=m.w+2; rowh=Math.max(rowh,m.h) }
  const atlas=document.createElement('canvas'); atlas.width=Wmax; atlas.height=y+rowh; const ag=atlas.getContext('2d');
  meta.forEach((m,i)=>ag.drawImage(frames[i],m.ox,m.oy,m.w,m.h,m.x,m.y,m.w,m.h));
  meta.forEach(m=>{ if(m.n==='down')m.oy=390-m.h });
  return {atlas,meta};
}
// one idle pose for the team builder preview, turned by the player's drag (no auto spin)
export async function preview(S,yaw=-.35){
  await init(); const src=newSrc(), D=buildReal(S);
  sample(src,'Idle_Loop',0,.1); arm(src,'R',V(-.3,-.9,.15),V(-.15,-.8,.45)); arm(src,'L',V(.3,-.9,.15),V(.15,-.8,.45));
  retarget(src,D); D.bone('Head').scale.setScalar(1.8); D.root.rotation.y=yaw; D.root.updateMatrixWorld(true);
  let mn=1e9; const v=new THREE.Vector3(); D.root.traverse(o=>{ if(o.isBone&&!/index|middle|pinky|ring|thumb|leaf/.test(o.name)){ o.getWorldPosition(v); if(v.y<mn)mn=v.y } }); D.root.position.y=-(mn-.045); D.root.updateMatrixWorld(true);
  r.render(sc,cam); const c=grab(); sc.remove(src.root); sc.remove(D.root);
  // free GPU memory used by this build
  D.root.traverse(o=>{ if(o.isMesh){ o.geometry.dispose&&o.geometry.dispose(); } });
  return c;
}
