function skyTexture(s){
 const L=LIGHT[s.time],c=document.createElement("canvas");c.width=512;c.height=512;const g=c.getContext("2d"),r=RNG(s.seed+"sky");
 const gr=g.createLinearGradient(0,0,0,512);let hz=L[1];if(s.backdrop==="city_glow"&&["night","sunset","storm","dawn"].includes(s.time))hz="#6A2A0E";
 const plain=s.backdrop==="plain"||s.time==="studio";gr.addColorStop(0,plain&&s.time!=="studio"?"#"+new THREE.Color(L[0]).lerp(new THREE.Color(L[1]),.6).getHexString():L[0]);gr.addColorStop(.75,hz);gr.addColorStop(1,hz);g.fillStyle=gr;g.fillRect(0,0,512,512);
 if(s.time==="studio"){const rg=g.createRadialGradient(256,230,20,256,230,360);rg.addColorStop(0,"#4a4a55");rg.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=rg;g.fillRect(0,0,512,512)}
 if(s.backdrop==="clouds"&&s.time!=="studio"){const cc={night:"8,10,22",storm:"30,32,40",sunset:"255,120,90",golden_hour:"255,200,140",dawn:"255,205,215"}[s.time]||"245,247,255";
  for(let i=0;i<70;i++){const x=r()*512,y=r()*330,R=20+r()*60,rg=g.createRadialGradient(x,y,0,x,y,R);rg.addColorStop(0,`rgba(${cc},.42)`);rg.addColorStop(1,`rgba(${cc},0)`);g.fillStyle=rg;g.fillRect(x-R,y-R,R*2,R*2)}}
 if(s.time==="night"&&s.backdrop!=="city_glow")for(let i=0;i<260;i++){g.fillStyle=`rgba(255,255,255,${.3+r()*.7})`;const z=r()<.1?1.6:.9;g.fillRect(r()*512,r()*400,z,z)}
 const t=new THREE.CanvasTexture(c);if("colorSpace"in t)t.colorSpace=THREE.SRGBColorSpace;return t}

function clothTexture(s,flag){
 const W=1024,H=Math.round(W*s.ratioV),c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d"),r=RNG(s.seed+"cloth");
 g.drawImage(flag,0,0,W,H);
 if(s.fabric==="worn"||s.fabric==="tattered"){g.globalCompositeOperation="source-atop";for(let i=0;i<120;i++){const x=r()*W,y=r()*H,R=30+r()*120,rg=g.createRadialGradient(x,y,0,x,y,R);rg.addColorStop(0,"rgba(200,184,153,.22)");rg.addColorStop(1,"rgba(200,184,153,0)");g.fillStyle=rg;g.fillRect(x-R,y-R,2*R,2*R)}g.globalCompositeOperation="source-over"}
 if(s.fabric==="tattered"){g.globalCompositeOperation="destination-out";g.beginPath();g.moveTo(W,0);let x=W*.9;for(let y=0;y<=H;y+=H/60){x=Math.max(W*.8,Math.min(W*.99,x+(r()-.5)*W*.05));g.lineTo(x,y)}g.lineTo(W,H);g.closePath();g.fill();
  for(let i=0;i<8;i++){g.beginPath();const y=r()*H,d=W*(.04+r()*.12);g.moveTo(W,y-10);g.lineTo(W-d,y);g.lineTo(W,y+10);g.fill()}g.globalCompositeOperation="source-over"}
 const t=new THREE.CanvasTexture(c);if("colorSpace"in t)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t}

