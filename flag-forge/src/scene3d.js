// ---------- 3D scene ----------
if(/iPhone|iPod/.test(navigator.userAgent)&&!navigator.standalone&&!matchMedia("(display-mode: standalone)").matches)document.documentElement.classList.add("iosbar");
const $=id=>document.getElementById(id);
const c3d=$("c3d"),flatCv=$("flat"),stage=$("stage");
let renderer=null,scene,camera,flagGeo,state=null,dyn=null;
const has3D=!!window.THREE&&(()=>{try{return!!document.createElement("canvas").getContext("webgl")}catch(e){return false}})();
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const LIGHT={day:["#2F6FD0","#BFE3FF",1,52,"#FFF6E8",3.2],golden_hour:["#46679E","#FFCF8A",.9,14,"#FFB25E",3],sunset:["#2B1B5A","#FF7A45",.8,8,"#FF8A4A",2.6],
 dawn:["#5B6FB5","#FFC3D6",.9,10,"#FFD1DC",2.4],overcast:["#8E98A2","#D7DCE0",1.5,45,"#FFFFFF",.9],night:["#01030C","#0D1C40",.35,30,"#9DB4FF",.25],
 storm:["#23272E","#5A616C",.9,30,"#CFD8E6",1.3],studio:["#1C1C20","#3A3A42",.6,40,"#FFFFFF",0]};
// camera: direction from the flag's middle (x right, y up, z toward viewer), lens (mm), how full the frame is
const CAM={hero_low:[[-.25,-.55,1],30,.86],eye_level:[[.05,0,1],40,.86],close_up:[[.18,.02,1],40,1.1],three_quarter:[[.8,-.18,1],38,.86],wide:[[-.05,-.28,1],32,.66]};
const WIND={calm:[.09,1.1,.3,2],breeze:[.17,1.45,.14,3.4],windy:[.19,1.8,.07,4.6],gale:[.21,2.2,.03,6.5]};
let orbit={yaw:0,pitch:0,zoom:1};

function clothTexture(s,flag){
 const W=1024,H=Math.round(W*s.ratioV),c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d"),r=RNG(s.seed+"cloth");
 g.drawImage(flag,0,0,W,H);
 if(s.fabric==="worn"||s.fabric==="tattered"){g.globalCompositeOperation="source-atop";for(let i=0;i<120;i++){const x=r()*W,y=r()*H,R=30+r()*120,rg=g.createRadialGradient(x,y,0,x,y,R);rg.addColorStop(0,"rgba(200,184,153,.22)");rg.addColorStop(1,"rgba(200,184,153,0)");g.fillStyle=rg;g.fillRect(x-R,y-R,2*R,2*R)}g.globalCompositeOperation="source-over"}
 if(s.fabric==="tattered"){g.globalCompositeOperation="destination-out";g.beginPath();g.moveTo(W,0);let x=W*.93;for(let y=0;y<=H;y+=H/60){x=Math.max(W*.85,Math.min(W*.99,x+(r()-.5)*W*.05));g.lineTo(x,y)}g.lineTo(W,H);g.closePath();g.fill();
  for(let i=0;i<8;i++){g.beginPath();const y=r()*H,d=W*(.04+r()*.1);g.moveTo(W,y-10);g.lineTo(W-d,y);g.lineTo(W,y+10);g.fill()}g.globalCompositeOperation="source-over"}
 const t=new THREE.CanvasTexture(c);if("colorSpace"in t)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t}

function std(o){return new THREE.MeshStandardMaterial(o)}
let sceneKey="",lastCamKind="",pmrem=null;
const hasMetal=s=>!s.world&&((s.cols||[]).some(isMetal)||(s.emblem!=="none"&&s._used&&isMetal(s._used.col))||(s.text&&isMetal(s.textColour)));
// metal maps: white where the flag is metal, so only those parts shine
function metalMaps(s,fabRough){const W=1024,H=Math.round(W*s.ratioV),m={...s,_mask:true,cols:s.cols.map(c=>isMetal(c)?"#FFFFFF":"#000000"),emblem:s.emblem==="emoji"?"none":s.emblem,
  emblem_colour:s._used&&isMetal(s._used.col)?"#FFFFFF":"#000000",textColour:isMetal(s.textColour)?"#FFFFFF":"#000000"};
 const mask=drawFlag(m,W),r=document.createElement("canvas");r.width=W;r.height=H;const rg=r.getContext("2d");rg.drawImage(mask,0,0);
 const id=rg.getImageData(0,0,W,H),d=id.data,fr=Math.round(fabRough*255),mr=Math.round(.22*255);for(let i=0;i<d.length;i+=4){const v=d[i]>127?mr:fr;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}rg.putImageData(id,0,0);
 const mc=document.createElement("canvas");mc.width=W;mc.height=H;const mg=mc.getContext("2d");mg.fillStyle="#000";mg.fillRect(0,0,W,H);mg.drawImage(mask,0,0);
 return[new THREE.CanvasTexture(mc),new THREE.CanvasTexture(r)]}
function applyMetal(mat,s,fab){[mat.metalnessMap,mat.roughnessMap].forEach(t=>t&&t.dispose());mat.metalnessMap=mat.roughnessMap=null;
 if(s.fabric==="metallic"){mat.metalness=.85;mat.roughness=.3;mat.envMapIntensity=1}
 else if(hasMetal(s)){const [mt,rt]=metalMaps(s,fab[0]);mat.metalnessMap=mt;mat.roughnessMap=rt;mat.metalness=1;mat.roughness=1;mat.envMapIntensity=1}
 else{mat.metalness=0;mat.roughness=fab[0];mat.envMapIntensity=.3}mat.needsUpdate=true}
const envCache={};
function envMap(s){if(envCache[s.time])return envCache[s.time];const L=LIGHT[s.time],c=document.createElement("canvas");c.width=512;c.height=256;const g=c.getContext("2d"),gr=g.createLinearGradient(0,0,0,256);
 gr.addColorStop(0,L[0]);gr.addColorStop(.48,L[1]);gr.addColorStop(.52,s.time==="studio"?"#1a1a1e":"#3a3a40");gr.addColorStop(1,"#101014");g.fillStyle=gr;g.fillRect(0,0,512,256);
 if(s.time==="studio"){g.fillStyle="#fff";[[90,70],[260,60],[420,80]].forEach(([x,y])=>g.fillRect(x,y,60,24))}
 else{const rg=g.createRadialGradient(150,70,0,150,70,60);rg.addColorStop(0,"rgba(255,250,235,1)");rg.addColorStop(1,"rgba(255,250,235,0)");g.fillStyle=rg;g.fillRect(90,10,120,120)}
 const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;if("colorSpace"in t)t.colorSpace=THREE.SRGBColorSpace;
 pmrem=pmrem||new THREE.PMREMGenerator(renderer);const e=pmrem.fromEquirectangular(t).texture;t.dispose();return envCache[s.time]=e}
function build3D(s,flag){
 if(!has3D)return;
 const key=[s.ratioV,s.time,s.wind,s.fabric,s.pole,s.finial,s.camera,s.backdrop,s.shape].join("|");
 if(scene&&dyn&&dyn.mat&&key===sceneKey){const old=dyn.mat.map;dyn.mat.map=clothTexture(s,flag);dyn.mat.needsUpdate=true;old&&old.dispose();applyMetal(dyn.mat,s,dyn.fab);return}
 sceneKey=key;
 if(!renderer){renderer=new THREE.WebGLRenderer({canvas:c3d,antialias:true,preserveDrawingBuffer:true});
  const tmq=(location.search.match(/tm=(\w+)/)||[])[1];renderer.toneMapping=tmq==="agx"?THREE.AgXToneMapping:tmq==="aces"?THREE.ACESFilmicToneMapping:tmq==="lin"?THREE.LinearToneMapping:THREE.ACESFilmicToneMapping;if("outputColorSpace"in renderer)renderer.outputColorSpace=THREE.SRGBColorSpace;camera=new THREE.PerspectiveCamera(40,1,.05,800)}
 if(scene){scene.traverse(o=>{o.geometry&&o.geometry.dispose();if(o.material)[].concat(o.material).forEach(m=>{m.map&&m.map.dispose();m.metalnessMap&&m.metalnessMap.dispose();m.roughnessMap&&m.roughnessMap.dispose();m.dispose()})});scene.background&&scene.background.dispose()}
 scene=new THREE.Scene();scene.background=skyTexture(s);scene.environment=envMap(s);
 const L=LIGHT[s.time],Lw=3,Hh=Lw*s.ratioV,[A,F,sag,w]=WIND[s.wind],r=RNG(s.seed+"3d");
 renderer.toneMappingExposure={storm:1.35,night:1.15,overcast:1.35,sunset:1.3,dawn:1.2,golden_hour:1.15,studio:1.15}[s.time]||1.05;
 const nu=90,nv=Math.max(30,Math.round(90*s.ratioV)),pos=new Float32Array(nu*nv*3),uv=new Float32Array(nu*nv*2),idx=[];
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*nu+i;uv[k*2]=i/(nu-1);uv[k*2+1]=1-j/(nv-1)}
 for(let j=0;j<nv-1;j++)for(let i=0;i<nu-1;i++){const a=j*nu+i;idx.push(a,a+nu,a+1,a+1,a+nu,a+nu+1)}
 flagGeo=new THREE.BufferGeometry();flagGeo.setAttribute("position",new THREE.BufferAttribute(pos,3));flagGeo.setAttribute("uv",new THREE.BufferAttribute(uv,2));flagGeo.setIndex(idx);
 const fab={cotton:[.8,.35],satin:[.35,.15],nylon:[.5,.15],worn:[.9,.25],tattered:[.9,.25],velvet:[.95,.8],metallic:[.3,0]}[s.fabric];
 const mat=new THREE.MeshPhysicalMaterial({map:clothTexture(s,flag),side:THREE.DoubleSide,alphaTest:.5,roughness:fab[0],sheen:fab[1],sheenRoughness:.5,sheenColor:new THREE.Color("#ffffff")});
 scene.add(new THREE.Mesh(flagGeo,mat));
 applyMetal(mat,s,fab);dyn={mat,fab,nu,nv,Lw,Hh,A,F,sag,w,ph:[r()*6.28,r()*6.28,r()*6.28]};animateCloth(0);
 // pole
 const pr=.045,pc={steel:["#c0c3c8",1,.25],gold:["#f2b84c",1,.2],wood:["#6a3c1c",0,.55],white:["#e6e6e6",0,.3],black:["#151515",.3,.3]}[s.pole];
 const pm=std({color:pc[0],metalness:pc[1],roughness:pc[2]}),gm=std({color:"#f2b84c",metalness:1,roughness:.2});
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(pr,pr,40,32),pm);pole.position.set(-pr,.12-20,0);scene.add(pole);
 const top=.12;let fin;
 if(s.finial==="spear"){fin=new THREE.Mesh(new THREE.ConeGeometry(.09,.35,24),gm);fin.position.set(-pr,top+.17,0)}
 else if(s.finial==="star"){const sh=new THREE.Shape(starPts(0,0,.17,5,.4,90).map(([x,y])=>new THREE.Vector2(x,y)));fin=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.03,bevelEnabled:false}),gm);fin.position.set(-pr,top+.28,-.015);
  const b=new THREE.Mesh(new THREE.SphereGeometry(.07,20,14),gm);b.position.set(-pr,top+.07,0);scene.add(b)}
 else{fin=new THREE.Mesh(new THREE.SphereGeometry(.1,24,16),gm);fin.position.set(-pr,top+.1,0)}
 scene.add(fin);
 for(const z of[-.05,-Hh+.05]){const t=new THREE.Mesh(new THREE.TorusGeometry(pr+.012,.01,8,24),pm);t.rotation.x=Math.PI/2;t.position.set(-pr,z,0);scene.add(t)}
 // lights: the sun always lights the side we look at
 const cx=Lw/2,cy=-Hh/2,cd=CAM[s.camera][0];
 scene.add(new THREE.HemisphereLight(new THREE.Color(L[0]).lerp(new THREE.Color(L[1]),.5).lerp(new THREE.Color("#ffffff"),.4),s.backdrop==="field"?"#3b5a28":"#4a4a52",L[2]*1.7));
 if(L[5]>0){const d=new THREE.DirectionalLight(new THREE.Color(L[4]).lerp(new THREE.Color("#ffffff"),.45),L[5]),el=L[3]*Math.PI/180,az=Math.atan2(cd[0],cd[2])+r.uni(-.9,.9);d.position.set(cx+10*Math.cos(el)*Math.sin(az),cy+10*Math.sin(el),10*Math.cos(el)*Math.cos(az));d.target.position.set(cx,cy,0);scene.add(d,d.target)}
 if(s.time==="night"){const sp=new THREE.SpotLight("#ffe6bf",75,0,.8,.6,1.2);sp.position.set(1.5,cy-4,4);sp.target.position.set(cx,cy,0);scene.add(sp,sp.target);const fl=new THREE.PointLight("#9db4ff",6,0,1.6);fl.position.set(-2,cy+2,-3);scene.add(fl)}
 if(s.time==="studio")[[-2.5,cy+2,4,1.8,"#fff7ec"],[4.5,cy+1,3,1.2,"#e6f0ff"],[2,cy+3,-3,1.2,"#ffffff"]].forEach(([x,y,z,i,c])=>{const d=new THREE.DirectionalLight(c,i);d.position.set(x,y,z);d.target.position.set(cx,cy,0);scene.add(d,d.target)});
 // ground, fading into the sky
 if(s.backdrop==="field"){const gc=document.createElement("canvas");gc.width=gc.height=256;const gg=gc.getContext("2d");gg.fillStyle=s.time==="studio"?"#141416":"#2c5420";gg.fillRect(0,0,256,256);for(let i=0;i<3000;i++){gg.fillStyle=`rgba(${s.time==="studio"?"40,40,44":"80,120,45"},${r()*.6})`;gg.fillRect(r()*256,r()*256,2,2)}
  const gt=new THREE.CanvasTexture(gc);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(80,80);if("colorSpace"in gt)gt.colorSpace=THREE.SRGBColorSpace;
  const gnd=new THREE.Mesh(new THREE.PlaneGeometry(600,600),std({map:gt,roughness:1}));gnd.rotation.x=-Math.PI/2;gnd.position.y=-Hh-5;scene.add(gnd);
  let hz=s.backdrop==="city_glow"&&["night","sunset","storm","dawn"].includes(s.time)?"#6A2A0E":L[1];scene.fog=new THREE.Fog(hz,10,45)}
 const v=new THREE.Vector3(...cd).normalize();
 dyn.cam={dir:v,lens:CAM[s.camera][1],fill:CAM[s.camera][2],target:new THREE.Vector3(cx,cy-(s.camera==="wide"?.4:0),0),R:8};
 if(lastCamKind!==s.camera){orbit={yaw:0,pitch:0,zoom:1};lastCamKind=s.camera}resize()}

let xsBuf=new Float32Array(200);
function animateCloth(t){
 if(!dyn)return;const {nu,nv,Lw,Hh,A,F,sag,w,ph}=dyn,p=flagGeo.attributes.position.array,du=Lw/(nu-1),TAU=Math.PI*2,ys=new Float32Array(nu),zs=new Float32Array(nu);
 for(let j=0;j<nv;j++){const v=j/(nv-1);
  for(let i=0;i<nu;i++){const u=i/(nu-1),env=Math.pow(u,1.15);
   ys[i]=Lw*.6*A*env*(Math.sin(TAU*(F*u-.18*v)-t*w+ph[0])+.45*Math.sin(TAU*(F*1.9*u+.35*v)-t*w*1.3+ph[1])+.18*u*Math.sin(TAU*(F*4.3*u-.6*v)-t*w*1.9+ph[2]));
   zs[i]=.03*Lw*env*Math.sin(TAU*(F*1.3*u+.2*v)-t*w*.8+ph[1])}
  let x=0;const xs=xsBuf;for(let i=0;i<nu;i++){if(i){const dy=ys[i]-ys[i-1],dz=zs[i]-zs[i-1];x+=Math.sqrt(Math.max(du*du-dy*dy-dz*dz,(du*.5)**2))}xs[i]=x}
  const st=Lw*.97/x;
  for(let i=0;i<nu;i++){const u=i/(nu-1),k=(j*nu+i)*3;p[k]=xs[i]*st;p[k+1]=-v*Hh-sag*Hh*Math.pow(u,1.8)*(.6+.4*v)+zs[i];p[k+2]=ys[i]}}
 flagGeo.attributes.position.needsUpdate=true;flagGeo.computeVertexNormals();flagGeo.computeBoundingSphere()}

function camDir(){const d=dyn.cam.dir;let yaw=Math.atan2(d.x,d.z)+orbit.yaw,pitch=Math.asin(d.y)+orbit.pitch;pitch=Math.max(-1.25,Math.min(1.25,pitch));return new THREE.Vector3(Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw))}
// distance that makes the flag and pole top fill the frame by `fill`
function fitCam(){
 if(!dyn||!dyn.cam)return;const {Lw,Hh,A,sag}=dyn,amp=Lw*.6*A*1.4,pts=[];
 for(const x of[-.1,Lw*.5,Lw*.97])for(const y of[.4,-Hh-sag*Hh*.8])for(const z of[-amp,amp])pts.push(new THREE.Vector3(x,y,z));
 const dir=camDir(),T=dyn.cam.target,f=dyn.cam.fill,ext=R=>{camera.position.copy(T).addScaledVector(dir,R);camera.lookAt(T);camera.updateMatrixWorld();let m=0;
  for(const p of pts){const q=p.clone().project(camera);if(q.z>1)return 9;m=Math.max(m,Math.abs(q.x)/.92,Math.abs(q.y)/.9)}return m};
 let lo=.8,hi=80;for(let i=0;i<32;i++){const mid=(lo+hi)/2;if(ext(mid)>f)lo=mid;else hi=mid}dyn.cam.R=hi/(orbit.zoom||1)}
function placeCam(){if(!dyn||!dyn.cam)return;camera.position.copy(dyn.cam.target).addScaledVector(camDir(),dyn.cam.R);camera.lookAt(dyn.cam.target)}
function resize(){
 if(!renderer)return;const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 renderer.setPixelRatio(Math.min(devicePixelRatio,w*h>700000?1.5:2));renderer.setSize(w,h,false);camera.aspect=w/h;
 if(dyn&&dyn.cam){const f=2*Math.atan(12/dyn.cam.lens);let vf=camera.aspect<1?2*Math.atan(Math.tan(f/2)/camera.aspect):f;camera.fov=Math.min(70,vf*180/Math.PI)}
 camera.updateProjectionMatrix();fitCam()}
new ResizeObserver(resize).observe(stage);

let t0=performance.now(),visible=true,view="3d";
document.addEventListener("visibilitychange",()=>visible=!document.hidden);
function loop(now){requestAnimationFrame(loop);if(!renderer||!scene||!visible||view!=="3d")return;const t=(now-t0)/1000*(reduce?.25:1);animateCloth(t);placeCam();renderer.render(scene,camera)}
requestAnimationFrame(loop);

let drag=null,refit=0;
c3d.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,yaw:orbit.yaw,pitch:orbit.pitch};c3d.setPointerCapture(e.pointerId);c3d.style.cursor="grabbing";$("hint").style.opacity=0});
c3d.addEventListener("pointermove",e=>{if(!drag||touches.size>1)return;orbit.yaw=drag.yaw-(e.clientX-drag.x)*.006;orbit.pitch=Math.max(-.9,Math.min(.9,drag.pitch+(e.clientY-drag.y)*.004));if(!refit)refit=requestAnimationFrame(()=>{refit=0;fitCam()})});
const end=()=>{drag=null;c3d.style.cursor="grab"};c3d.addEventListener("pointerup",end);c3d.addEventListener("pointercancel",end);
c3d.addEventListener("dblclick",()=>{orbit={yaw:0,pitch:0,zoom:1};fitCam()});
c3d.addEventListener("wheel",e=>{e.preventDefault();orbit.zoom=Math.max(.5,Math.min(3,orbit.zoom*Math.exp(-e.deltaY*.0015)));fitCam()},{passive:false});
const touches=new Map();let pinch0=0,zoom0=1;
c3d.addEventListener("pointerdown",e=>{touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2){const [a,b]=[...touches.values()];pinch0=Math.hypot(a[0]-b[0],a[1]-b[1]);zoom0=orbit.zoom;drag=null}});
c3d.addEventListener("pointermove",e=>{if(!touches.has(e.pointerId))return;touches.set(e.pointerId,[e.clientX,e.clientY]);if(touches.size===2&&pinch0){const [a,b]=[...touches.values()];orbit.zoom=Math.max(.5,Math.min(3,zoom0*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch0));fitCam()}});
const tEnd=e=>{touches.delete(e.pointerId);if(touches.size<2)pinch0=0};c3d.addEventListener("pointerup",tEnd);c3d.addEventListener("pointercancel",tEnd);

