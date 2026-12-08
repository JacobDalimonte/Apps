// Slam Squad 3D arena: court, hoops, courtside and stands in three.js.
// Players stay as pre-rendered sprites on the 2D canvas above; this camera matches the game's proj() exactly.
import * as THREE from 'three';
import {RoomEnvironment} from '../builder/jsm/environments/RoomEnvironment.js';

const CL=94, CWD=50, CH=40, CZ=118, PITCH=Math.atan2(37,93), SA=Math.sin(PITCH), CA=Math.cos(PITCH);
const HX=[88.75,5.25], DIRX=[1,-1];
const loadImg=src=>new Promise((res,rej)=>{const im=new Image(); im.onload=()=>res(im); im.onerror=rej; im.src=src});

export async function createArena(canvas,opts={}){
  const R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  R.outputColorSpace=THREE.SRGBColorSpace; R.toneMapping=THREE.ACESFilmicToneMapping; R.toneMappingExposure=1.0;
  R.setClearColor(0x05060d,1);
  const scene=new THREE.Scene(); scene.fog=new THREE.Fog(0x070915,120,250);
  const pm=new THREE.PMREMGenerator(R); scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture; scene.environmentIntensity=.35;
  const cam=new THREE.PerspectiveCamera(30,2,5,420); cam.rotation.order='XYZ'; cam.rotation.x=-PITCH;

  const [woodIm,woodR,fansIm,fansMeta]=await Promise.all([loadImg('arena/wood.jpg'),loadImg('arena/wood_r.jpg'),loadImg('arena/fans.webp'),fetch('arena/fans.json').then(r=>r.json())]);
  const maxAniso=R.capabilities.getMaxAnisotropy();

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight(0xb9c6ff,0x2a1a10,.55));
  const spots=[];
  for(const [x,z] of [[20,18],[47,22],[74,18],[33,38],[61,38]]){
    const s=new THREE.SpotLight(0xfff1dc,2.2,0,Math.PI/5.5,.55,0); s.position.set(x,70,z+4); s.target.position.set(x,0,z); scene.add(s,s.target); spots.push(s) }
  const standLight=new THREE.DirectionalLight(0x9fb2ff,.55); standLight.position.set(47,40,80); standLight.target.position.set(47,0,-30); scene.add(standLight,standLight.target);

  // ---------- floor: wood + paint + lines on one canvas ----------
  const S=24, cw=CL*S, ch=CWD*S;
  const courtCv=document.createElement('canvas'); courtCv.width=cw; courtCv.height=ch; const g=courtCv.getContext('2d');
  const courtTex=new THREE.CanvasTexture(courtCv); courtTex.colorSpace=THREE.SRGBColorSpace; courtTex.anisotropy=maxAniso;
  const rTex=new THREE.Texture(woodR); rTex.needsUpdate=true; rTex.wrapS=rTex.wrapT=THREE.RepeatWrapping; rTex.repeat.set(CL/10,CWD/10);
  const quadGeo=(x0,z0,x1,z1,y=0)=>{const ge=new THREE.BufferGeometry();
    ge.setAttribute('position',new THREE.Float32BufferAttribute([x0,y,z0, x1,y,z0, x1,y,z1, x0,y,z1],3));
    ge.setAttribute('uv',new THREE.Float32BufferAttribute([0,1, 1,1, 1,0, 0,0],2)); ge.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));
    ge.setIndex([0,3,1, 1,3,2]); return ge};
  const court=new THREE.Mesh(quadGeo(0,0,CL,CWD),new THREE.MeshStandardMaterial({map:courtTex,roughnessMap:rTex,roughness:.42,metalness:0}));
  scene.add(court);
  // apron: same wood, stained darker
  const woodTex=new THREE.Texture(woodIm); woodTex.needsUpdate=true; woodTex.colorSpace=THREE.SRGBColorSpace; woodTex.wrapS=woodTex.wrapT=THREE.RepeatWrapping; woodTex.anisotropy=maxAniso;
  const ap=quadGeo(-70,-12,164,64,-.02); ap.attributes.uv.array.set([0,7.6, 23.4,7.6, 23.4,0, 0,0]);
  scene.add(new THREE.Mesh(ap,new THREE.MeshStandardMaterial({map:woodTex,color:0x6a3c24,roughness:.5,metalness:0})));

  // ---------- courtside: LED ad boards and scorer's table ----------
  const adCv=document.createElement('canvas'); adCv.width=2048; adCv.height=64; const ag=adCv.getContext('2d');
  const adTex=new THREE.CanvasTexture(adCv); adTex.colorSpace=THREE.SRGBColorSpace; adTex.wrapS=THREE.RepeatWrapping; adTex.repeat.set(2.2,1);
  const adMat=new THREE.MeshBasicMaterial({map:adTex,toneMapped:false,fog:false});
  const boxMat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.6,metalness:.1});
  const board=new THREE.Mesh(new THREE.BoxGeometry(150,2.6,1.2),[boxMat(0x101320),boxMat(0x101320),boxMat(0x101320),boxMat(0x101320),adMat,boxMat(0x101320)]);
  board.position.set(47,1.3,-6.5); scene.add(board);
  const tableTop=new THREE.Mesh(new THREE.BoxGeometry(20,.3,3),boxMat(0x1a1d2a)); tableTop.position.set(47,2.75,-3); scene.add(tableTop);
  const skirtCv=document.createElement('canvas'); skirtCv.width=1024; skirtCv.height=128; const sg=skirtCv.getContext('2d');
  const skirtTex=new THREE.CanvasTexture(skirtCv); skirtTex.colorSpace=THREE.SRGBColorSpace;
  const skirt=new THREE.Mesh(new THREE.PlaneGeometry(20,2.6),new THREE.MeshBasicMaterial({map:skirtTex,toneMapped:false})); skirt.position.set(47,1.35,-1.49); scene.add(skirt);

  // ---------- stands: risers, seats (instanced) and rendered fans ----------
  const ROWS=13, X0=-60, X1=154, SEATW=2.0;
  const stands=new THREE.Group(); scene.add(stands);
  const riserMat=new THREE.MeshStandardMaterial({color:0x1a1c28,roughness:.9});
  const rowZ=r=>-10-r*3.1, rowY=r=>1.0+r*1.7;
  for(let r=0;r<ROWS;r++){ const b=new THREE.Mesh(new THREE.BoxGeometry(X1-X0,rowY(r),3.1),riserMat); b.position.set((X0+X1)/2,rowY(r)/2,rowZ(r)-1.55); stands.add(b) }
  const nSeat=Math.floor((X1-X0)/SEATW);
  const seatGeo=new THREE.BoxGeometry(1.7,2.3,.35); seatGeo.translate(0,1.15,0);
  const seats=new THREE.InstancedMesh(seatGeo,new THREE.MeshStandardMaterial({roughness:.55,metalness:0}),ROWS*nSeat);
  const mtx=new THREE.Matrix4(); let si=0;
  for(let r=0;r<ROWS;r++)for(let i=0;i<nSeat;i++){ mtx.makeTranslation(X0+SEATW*(i+.5),rowY(r),rowZ(r)-2.5); seats.setMatrixAt(si++,mtx) }
  stands.add(seats);
  // fans: one quad per occupied seat, facing the camera; uv for sitting and cheering frames
  const fm=fansMeta, aw=fansIm.width, ah=fansIm.height, fw=fm.cw/70*3.2808, fh=fm.ch/70*3.2808; // 70 px per metre in the atlas
  const pos=[],uvA=[],uvB=[],rn=[],idx=[]; let vi=0; let seed=7; const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
  for(let r=0;r<ROWS;r++)for(let i=0;i<nSeat;i++){ if(rand()<.1)continue;
    const k=(rand()*fm.n)|0, col=k%fm.cols, row=(k/fm.cols)|0;
    const u0=(col*2*fm.cw)/aw, u1=u0+fm.cw/aw, u2=u1, u3=u2+fm.cw/aw, v1=1-(row*fm.ch)/ah, v0=v1-fm.ch/ah;
    const x=X0+SEATW*(i+.5)+(rand()-.5)*.3, y=rowY(r)-.28, z=rowZ(r)-1.9, hw=fw/2*(.92+rand()*.12), hh=fh*(.92+rand()*.12);
    // corners: bottom-left, bottom-right, top-right, top-left (top = up the camera's screen-up axis)
    pos.push(x-hw,y,z, x+hw,y,z, x+hw,y+hh*CA,z-hh*SA, x-hw,y+hh*CA,z-hh*SA);
    uvA.push(u0,v0,u1,v0,u1,v1,u0,v1); uvB.push(u2,v0,u3,v0,u3,v1,u2,v1);
    const q=rand(); rn.push(q,q,q,q); idx.push(vi,vi+1,vi+2, vi,vi+2,vi+3); vi+=4 }
  const fg=new THREE.BufferGeometry(); fg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); fg.setAttribute('uvA',new THREE.Float32BufferAttribute(uvA,2)); fg.setAttribute('uvB',new THREE.Float32BufferAttribute(uvB,2)); fg.setAttribute('rnd',new THREE.Float32BufferAttribute(rn,1)); fg.setIndex(idx);
  const fansTex=new THREE.Texture(fansIm); fansTex.needsUpdate=true; fansTex.colorSpace=THREE.SRGBColorSpace; fansTex.anisotropy=4; fansTex.generateMipmaps=true; fansTex.minFilter=THREE.LinearMipmapLinearFilter;
  const fanU={map:{value:fansTex},hype:{value:0},time:{value:0},light:{value:.5},fogColor:{value:new THREE.Color(0x070915)},fogNear:{value:105},fogFar:{value:215},flash:{value:0}};
  const fanMat=new THREE.ShaderMaterial({uniforms:fanU,vertexShader:`
    attribute vec2 uvA; attribute vec2 uvB; attribute float rnd; uniform float hype,time; varying vec2 vUv; varying float vFogD; varying float vR;
    void main(){ float up=step(rnd,hype*.95+.02); float bob=up*max(0.,sin(time*8.+rnd*40.))*.35; vUv=mix(uvA,uvB,up); vR=rnd;
      vec4 mv=modelViewMatrix*vec4(position+vec3(0.,bob,0.),1.); vFogD=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`uniform sampler2D map; uniform float light,flash; uniform vec3 fogColor; uniform float fogNear,fogFar; varying vec2 vUv; varying float vFogD; varying float vR;
    void main(){ vec4 c=texture2D(map,vUv); if(c.a<.45) discard; vec3 col=c.rgb*(light*(.85+vR*.3))+flash*step(.985,fract(vR*91.7))*vec3(1.);
      col=mix(col,fogColor,smoothstep(fogNear,fogFar,vFogD)); gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  stands.add(new THREE.Mesh(fg,fanMat));
  // dark wall behind the top row
  const wall=new THREE.Mesh(new THREE.PlaneGeometry(X1-X0,40),new THREE.MeshBasicMaterial({color:0x06070f})); wall.position.set(47,rowY(ROWS)+20,rowZ(ROWS)-2); stands.add(wall);

  // ---------- hoops: stanchion, pad, arm, glass backboard with frame ----------
  const hoops=[];
  const padMat=[new THREE.MeshStandardMaterial({roughness:.7}),new THREE.MeshStandardMaterial({roughness:.7})];
  const steel=new THREE.MeshStandardMaterial({color:0x2c2f3a,roughness:.45,metalness:.6});
  const white=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.4,emissive:0x222222});
  const glassMat=new THREE.MeshStandardMaterial({color:0xcfe8ff,roughness:.05,metalness:.2,transparent:true,opacity:.22,depthWrite:false});
  for(let t=0;t<2;t++){
    const x=HX[t], d=DIRX[t], bx=x+d*1.25, grp=new THREE.Group(); scene.add(grp);
    const base=new THREE.Mesh(new THREE.BoxGeometry(3.2,3.4,5.2),padMat[t]); base.position.set(x+d*9.4,1.7,25); grp.add(base);
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.38,.45,9,12),steel); pole.position.set(x+d*9,7.6,25); grp.add(pole);
    const a0=new THREE.Vector3(x+d*9,11.7,25), a1=new THREE.Vector3(bx+d*.25,11.2,25), len=a0.distanceTo(a1);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(len,.55,.7),steel); arm.position.copy(a0).add(a1).multiplyScalar(.5); arm.rotation.z=Math.atan2(a1.y-a0.y,a1.x-a0.x); grp.add(arm);
    const strut=new THREE.Mesh(new THREE.BoxGeometry(len*.55,.3,.4),steel); strut.position.set(lerp(a0.x,a1.x,.6),10.2,25); strut.rotation.z=d*.55; grp.add(strut);
    const glass=new THREE.Mesh(new THREE.BoxGeometry(.12,3.9,6),glassMat); glass.position.set(bx,11.55,25); grp.add(glass);
    const frame=new THREE.Group(); grp.add(frame);
    const bar=(w,h,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.16,h,w),white); m.position.set(bx-d*.04,y,z); frame.add(m)};
    bar(6.1,.16,13.5,25); bar(6.1,.16,9.6,25); bar(.16,3.9,11.55,22); bar(.16,3.9,11.55,28);
    bar(2,.09,11.6,25); bar(.09,1.45,10.875,24); bar(.09,1.45,10.875,26);
    const backPad=new THREE.Mesh(new THREE.BoxGeometry(.3,.45,6.2),padMat[t]); backPad.position.set(bx+d*.05,9.35,25); grp.add(backPad);
    hoops.push({grp,glass,frame});
  }
  function lerp(a,b,t){return a+(b-a)*t}

  // ---------- team colours ----------
  const ADS=['SLAM SQUAD','TURBO KICKS','SLAM COLA','HOT STREAK HOT SAUCE','SKY HIGH AIR'];
  const arcPts=(cx,cz,r,a0,a1,n)=>{const o=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;o.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r])}return o};
  function paintCourt(T0,T1,lines){
    const pat=g.createPattern(woodIm,'repeat'); const sc=10*S/woodIm.width; g.save(); g.scale(sc,sc); g.fillStyle=pat; g.fillRect(0,0,cw/sc,ch/sc); g.restore();
    g.fillStyle='rgba(255,236,205,.10)'; g.fillRect(0,0,cw,ch); // light maple finish
    const P=(pts)=>{g.beginPath(); pts.forEach((q,i)=>i?g.lineTo(q[0]*S,q[1]*S):g.moveTo(q[0]*S,q[1]*S))};
    for(const [bx,d,T] of [[0,1,T1],[94,-1,T0]]){ g.globalAlpha=.82; g.fillStyle=T.c1; g.fillRect(Math.min(bx,bx+d*19)*S,17*S,19*S,16*S);
      g.globalAlpha=.22; P(arcPts(bx+d*19,25,6,0,6.2832,40)); g.fill(); g.globalAlpha=1 }
    g.globalAlpha=.85; g.fillStyle=T0.c1; P(arcPts(47,25,6,0,6.2832,48)); g.fill(); g.globalAlpha=1;
    g.save(); g.translate(47*S,25*S); g.fillStyle=T0.c3||'#fff'; g.font=`${3.2*S|0}px Bungee`; g.textAlign='center'; g.textBaseline='middle'; g.fillText(T0.ab,0,0); g.restore();
    for(const [x,T,rot] of [[2.2,T1,-Math.PI/2],[91.8,T0,Math.PI/2]]){ g.save(); g.translate(x*S,25*S); g.rotate(rot); g.fillStyle='rgba(255,255,255,.6)'; g.font=`${2.4*S|0}px Bungee`; g.textAlign='center'; g.textBaseline='middle'; g.fillText(T.name.toUpperCase(),0,0); g.restore() }
    g.strokeStyle='rgba(255,255,255,.95)'; g.lineWidth=.19*S; g.lineJoin='round'; for(const L of lines){ P(L); g.stroke() }
    courtTex.needsUpdate=true;
    // ad boards
    ag.fillStyle='#05060c'; ag.fillRect(0,0,2048,64); const seg=2048/5;
    for(let i=0;i<5;i++){ const c=i%2?T0.c1:T1.c1; const gr=ag.createLinearGradient(0,0,0,64); gr.addColorStop(0,c); gr.addColorStop(1,'#000'); ag.fillStyle=gr; ag.fillRect(i*seg+3,3,seg-6,58);
      ag.fillStyle='#fff'; ag.font='34px Bungee'; ag.textAlign='center'; ag.textBaseline='middle'; ag.fillText(ADS[i],i*seg+seg/2,34,seg*.9) }
    adTex.needsUpdate=true;
    sg.fillStyle='#0c0e18'; sg.fillRect(0,0,1024,128); const gg=sg.createLinearGradient(0,0,1024,0); gg.addColorStop(0,T1.c1); gg.addColorStop(.5,'#0c0e18'); gg.addColorStop(1,T0.c1); sg.fillStyle=gg; sg.globalAlpha=.65; sg.fillRect(0,0,1024,128); sg.globalAlpha=1;
    sg.fillStyle='#fff'; sg.font='64px Bungee'; sg.textAlign='center'; sg.textBaseline='middle'; sg.fillText('SLAM SQUAD',512,68); skirtTex.needsUpdate=true;
    padMat[0].color.set(T0.c1); padMat[1].color.set(T1.c1);
    // seats: team-colour sections either side of centre, dark elsewhere
    const c0=new THREE.Color(T0.c1).multiplyScalar(.45), c1=new THREE.Color(T1.c1).multiplyScalar(.45), dk=new THREE.Color(0x1d2033);
    let k=0; for(let r=0;r<ROWS;r++)for(let i=0;i<nSeat;i++){ const x=X0+SEATW*(i+.5); seats.setColorAt(k++, x<10?c1:x>84?c0:dk) }
    seats.instanceColor.needsUpdate=true;
  }

  let W=800,H=400;
  function resize(w,h,dpr){ W=w; H=h; R.setPixelRatio(dpr); R.setSize(w,h,false) }
  // camera: same pinhole as proj(): focal PF px, principal point (W/2+shx, OYk+shy)
  function render(s){
    cam.position.set(s.camX,CH,CZ); cam.updateMatrixWorld();
    const n=cam.near, f=cam.far, PF=s.PF, px=W/2+s.shx, py=s.OYk+s.shy;
    cam.projectionMatrix.makePerspective(-px/PF*n,(W-px)/PF*n,py/PF*n,-(H-py)/PF*n,n,f); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    fanU.hype.value=s.hype; fanU.time.value=s.time; fanU.flash.value=s.hype>.5&&Math.random()<s.hype*.4?1:0;
    adTex.offset.x=(s.time*.02)%1;
    for(let t=0;t<2;t++){ const h=hoops[t]; h.glass.visible=!(s.glassT&&s.glassT[t]>0) }
    R.render(scene,cam);
  }
  return {resize,render,paintCourt,renderer:R};
}
