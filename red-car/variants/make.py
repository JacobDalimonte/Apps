#!/usr/bin/env python3
"""Builds Nicky's Red Plane, Red Train and Red Rocket from Red Car.

Each one is the same game (dash, radio, stops, trips, signs, seasons, day and night)
with its own view out the front, nose, world and sounds. Run after every Red Car
change so the three stay in step:

    python3 red-car/variants/make.py

Every patch must match exactly once, so a Red Car change that moves code
stops the build with a clear message instead of making a broken game.
Shared files (three.js, scenery models, fonts, music) load from ../red-car/.
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
CAR = os.path.dirname(HERE)
APPS = os.path.dirname(CAR)


def rep(s, old, new, n=1, what=''):
    c = s.count(old)
    if c != n:
        sys.exit(f'patch "{what or old[:60]}" matched {c} times, expected {n}')
    return s.replace(old, new)


# ---------------------------------------------------------------- common
def common(s, v):
    s = rep(s, '<link rel="stylesheet" href="fonts/', '<link rel="stylesheet" href="../red-car/fonts/')
    for f in ('three.min.js', 'scenery-models.js', 'red-suv.js'):
        s = rep(s, f'<script src="lib/{f}">', f'<script src="../red-car/lib/{f}">')
    s = rep(s, "aud.src='music/'", "aud.src='../red-car/music/'")
    s = s.replace('nickyCar', v['key'])
    s = rep(s, 'Nicky&#39;s Red Car', 'Nicky&#39;s ' + v['name'])
    s = s.replace('My Red Car', 'My ' + v['name'])
    s = s.replace('Loading Red Car', 'Loading ' + v['name'])
    s = rep(s, '<h1>Red Car</h1><h2>Getting Ready To Drive</h2>', f'<h1>{v["name"]}</h1><h2>{v["ready"]}</h2>')
    s = s.replace('Red Car', v['name'])
    for a, b in v.get('words', []):
        s = s.replace(a, b)
    # what's new card
    i, j = s.index('<h2 style="margin:0 0 6px;color:#b3191e;font-size:24px">New In This Build</h2>'), s.index('<button id="newOk"')
    s = s[:i] + ('<h2 style="margin:0 0 6px;color:#b3191e;font-size:24px">New: ' + v['name'] + '</h2>\n<ul style="margin:0 0 12px;padding-left:20px;font-size:16px;line-height:1.35">\n'
                 + ''.join(f'<li>{x}</li>\n' for x in v['new']) + '</ul>\n') + s[j:]
    s = rep(s, '<button id="newOk" style="width:100%;min-height:48px;border:0;border-radius:14px;background:#d62b2b;color:#fff;font:800 18px \'Baloo 2\',system-ui,sans-serif">Drive</button>',
            '<button id="newOk" style="width:100%;min-height:48px;border:0;border-radius:14px;background:#d62b2b;color:#fff;font:800 18px \'Baloo 2\',system-ui,sans-serif">' + v['go'] + '</button>')
    return s


# the yoke used by the plane and the rocket, in place of the round wheel rim
YOKE_OLD_START = '<circle cx="100" cy="100" r="85" fill="none" stroke="#141619" stroke-width="23"/>'
YOKE_OLD_END = '<circle id="ledglow" class="amb-s" cx="100" cy="100" r="74.5" fill="none" stroke-width="2"/>'


def yoke(s, rim, grip, glow):
    i = s.index(YOKE_OLD_START)
    j = s.index(YOKE_OLD_END) + len(YOKE_OLD_END)
    new = (f'<path d="M18 70Q10 70 10 82V132Q10 150 26 150H44Q56 150 58 138L62 112H138L142 138Q144 150 156 150H174Q190 150 190 132V82Q190 70 182 70H162Q150 70 148 84L146 96H54L52 84Q50 70 38 70Z" fill="{rim}" stroke="#08090b" stroke-width="2"/>'
           f'<path d="M14 84V130Q14 146 28 146H42V76H22Q14 76 14 84ZM186 84V130Q186 146 172 146H158V76H178Q186 76 186 84Z" fill="{grip}"/>'
           f'<path id="ledglow" class="amb-s" d="M20 74H38M162 74H180" fill="none" stroke-width="3" stroke-linecap="round"/>'
           f'<path d="M22 80V138M178 80V138" stroke="{glow}" stroke-width="2" opacity=".35" stroke-linecap="round"/>')
    s = s[:i] + new + s[j:]
    # the chasing LED ring belongs to a round wheel: hide it
    s = rep(s, '<svg id="ringSvg" viewBox="0 0 200 200" aria-hidden="true">', '<svg id="ringSvg" viewBox="0 0 200 200" aria-hidden="true" style="display:none">')
    return s


def cam_height(s, y):
    s = rep(s, 'cam.rotation.order=\'YXZ\';cam.position.set(0,1.4,0);', f"cam.rotation.order='YXZ';cam.position.set(0,{y},0);")
    s = rep(s, 'const rx=dx,ry=1.4+2.2*r,', f'const rx=dx,ry={y}+(6.2-{y})*r*0.5,')
    s = rep(s, 'pcar.visible=cam.position.y>2.15||cam.position.z>3;', 'pcar.visible=false;')
    s = rep(s, "else{if(pcar)pcar.visible=false;cam.position.y=1.4;cam.position.z=0;cam.rotation.y=0;cam.rotation.x=camBaseX;}",
            f"else{{if(pcar)pcar.visible=false;cam.position.y={y}+BOB();cam.position.z=0;cam.rotation.y=0;cam.rotation.x=camBaseX;}}cam.rotation.z=ROLL();")
    # fruit and letters float at eye height instead of sitting on the road
    s = rep(s, 'const it=t.it,s=g.ppm*1.02,c=proj(t.wx,1.26,t.wz);', f'const it=t.it,c=proj(t.wx,{y}-0.1,t.wz),s=c.ppm*1.02;')
    return s


# ---------------------------------------------------------------- plane
PLANE_JS = r'''
  /* Red Plane: gentle bank when moving over, bigger in turns, a slow float up and down */
  let rollV=0;const BOB=()=>engine==='on'?Math.sin(clock*0.7)*0.35:0;
  const ROLL=()=>{const want=Math.max(-0.2,Math.min(0.2,-carVel*0.09-(TURN.steer||0)*0.16));rollV+=(want-rollV)*0.08;return rollV;};
  /* clouds that drift past the wings */
  const CLOUDS=[];for(let k=0;k<26;k++){const h=hash(k*3.17),h2=hash(k*7.31),side=h<0.5?-1:1;CLOUDS.push({x:side*(7+h2*34),y:PLANE_ALT+(hash(k*1.9)-0.35)*10,z:k*17+h*9,r:2.4+hash(k*5.5)*3.2,k});}
  function drawClouds(N){const L=26*17,run=dist*U;for(const c of CLOUDS){const zz=((c.z-run)%L+L)%L,wz=-(L-zz)+12;if(wz>-4)continue;const g=proj(c.x,c.y,wz);if(g.d<3)continue;const a=Math.min(1,(-wz-4)/10)*Math.min(1,(L-12+wz)/80);if(a<=0)continue;
    const r=c.r*g.ppm;ctx.globalAlpha=a*(N?0.35:0.9);ctx.fillStyle=N?'#9aa6d6':'#ffffff';ctx.beginPath();ctx.arc(g.x,g.y,r,0,7);ctx.arc(g.x+r*0.9,g.y+r*0.15,r*0.8,0,7);ctx.arc(g.x-r*0.9,g.y+r*0.2,r*0.75,0,7);ctx.arc(g.x+r*0.3,g.y-r*0.45,r*0.75,0,7);ctx.fill();
    ctx.globalAlpha=a*(N?0.15:0.35);ctx.fillStyle=N?'#5d6aa0':'#d6e6f5';ctx.beginPath();ctx.ellipse(g.x,g.y+r*0.55,r*1.6,r*0.35,0,0,7);ctx.fill();}ctx.globalAlpha=1;}
'''

PLANE_NOSE = r'''function bakeHood(hoodTop,N){const d=Math.min(window.devicePixelRatio||1,2),top=Math.floor(H*0.6);hoodC.width=Math.ceil(W*d);hoodC.height=Math.ceil((H-top)*d);const hx=hoodC.getContext('2d');hx.setTransform(d,0,0,d,0,-top*d);
  /* wings out to each side, tips a little higher (a low-wing plane seen from the seat) */
  for(const s of[-1,1]){const x0=W/2+s*W*0.2,x1=s<0?-W*0.02:W*1.02,g=hx.createLinearGradient(0,H*0.72,0,H);g.addColorStop(0,'#e0414a');g.addColorStop(1,'#8e1218');hx.fillStyle=g;
    hx.beginPath();hx.moveTo(x0,H*0.9);hx.lineTo(x1,H*0.74);hx.lineTo(x1,H*0.8);hx.lineTo(x0,H*1.0);hx.closePath();hx.fill();
    hx.fillStyle='rgba(255,255,255,.85)';hx.beginPath();const a=0.55,b=0.68;hx.moveTo(x0+(x1-x0)*a,H*(0.9-0.16*a));hx.lineTo(x0+(x1-x0)*b,H*(0.9-0.16*b));hx.lineTo(x0+(x1-x0)*b,H*(1-0.2*b));hx.lineTo(x0+(x1-x0)*a,H*(1-0.2*a));hx.closePath();hx.fill();
    hx.strokeStyle='rgba(255,200,200,.45)';hx.lineWidth=2;hx.beginPath();hx.moveTo(x0,H*0.9);hx.lineTo(x1,H*0.74);hx.stroke();}
  /* the round red engine cowling */
  const cw=W*0.27,g=hx.createLinearGradient(0,hoodTop-H*0.08,0,H);g.addColorStop(0,'#e23a42');g.addColorStop(0.4,'#b0161d');g.addColorStop(1,'#6e0c10');
  hx.fillStyle=g;hx.beginPath();hx.moveTo(W/2-cw,H);hx.bezierCurveTo(W/2-cw,hoodTop-H*0.02,W/2-cw*0.45,hoodTop-H*0.075,W/2,hoodTop-H*0.075);hx.bezierCurveTo(W/2+cw*0.45,hoodTop-H*0.075,W/2+cw,hoodTop-H*0.02,W/2+cw,H);hx.closePath();hx.fill();
  hx.strokeStyle='rgba(255,255,255,.3)';hx.lineWidth=2.5;hx.beginPath();hx.moveTo(W/2-cw*0.8,hoodTop+H*0.03);hx.bezierCurveTo(W/2-cw*0.4,hoodTop-H*0.06,W/2+cw*0.4,hoodTop-H*0.06,W/2+cw*0.8,hoodTop+H*0.03);hx.stroke();
  hx.fillStyle='rgba(255,255,255,.9)';hx.beginPath();hx.moveTo(W/2-cw*0.96,hoodTop+H*0.09);hx.bezierCurveTo(W/2-cw*0.5,hoodTop+H*0.02,W/2+cw*0.5,hoodTop+H*0.02,W/2+cw*0.96,hoodTop+H*0.09);hx.lineTo(W/2+cw*0.98,hoodTop+H*0.12);hx.bezierCurveTo(W/2+cw*0.5,hoodTop+H*0.05,W/2-cw*0.5,hoodTop+H*0.05,W/2-cw*0.98,hoodTop+H*0.12);hx.closePath();hx.fill();
  if(N){hx.fillStyle='rgba(6,12,38,.5)';hx.globalCompositeOperation='source-atop';hx.fillRect(0,top,W,H-top);hx.globalCompositeOperation='source-over';}
  return top;}
/* the propeller: a soft see-through disc when it spins fast, two blades you can count when it is slow */
let propA=0,propV=0;
function drawProp(hoodTop){const on=engine==='on',want=on?(gear==='D'||gear==='R'?26:14):engine==='starting'?6:0;propV+=(want-propV)*Math.min(1,fdt*(want>propV?0.9:0.6));propA+=propV*fdt;
  const cx=W/2,cy=hoodTop-H*0.06,R=Math.min(W*0.3,H*0.5);
  if(propV>8){ctx.save();ctx.globalAlpha=Math.min(night?0.07:0.16,(propV-8)/40);ctx.fillStyle=night?'#8a93b8':'#e7edf3';ctx.beginPath();ctx.ellipse(cx,cy,R,R*0.96,0,0,7);ctx.fill();ctx.globalAlpha=Math.min(0.22,(propV-8)/30);ctx.strokeStyle='#fff3a8';ctx.lineWidth=Math.max(2,R*0.025);ctx.beginPath();ctx.ellipse(cx,cy,R*0.97,R*0.93,0,0,7);ctx.stroke();ctx.restore();}
  /* the blades: shown at a slow wagon-wheel turn so they never flicker */
  const show=propV>8?propA*0.035:propA,ba=propV>8?0.18:0.95;ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=ba;
  for(const k of[0,Math.PI]){ctx.save();ctx.rotate(show+k);ctx.fillStyle='#22262c';ctx.beginPath();ctx.moveTo(-R*0.05,0);ctx.quadraticCurveTo(-R*0.09,-R*0.55,-R*0.03,-R*0.98);ctx.lineTo(R*0.03,-R*0.98);ctx.quadraticCurveTo(R*0.09,-R*0.55,R*0.05,0);ctx.closePath();ctx.fill();
    ctx.fillStyle='#ffd23b';ctx.fillRect(-R*0.03,-R*0.98,R*0.06,R*0.08);ctx.restore();}
  ctx.restore();
  const sg=ctx.createRadialGradient(cx-R*0.03,cy-R*0.04,R*0.01,cx,cy,R*0.09);sg.addColorStop(0,'#fff');sg.addColorStop(0.35,'#ff5a5f');sg.addColorStop(1,'#8e1218');ctx.fillStyle=sg;ctx.beginPath();ctx.arc(cx,cy,R*0.085,0,7);ctx.fill();
  /* wing tip lights: red on the left, green on the right, brighter with Lights on */
  const lt=engine!=='off'&&isL('head');for(const[x,c]of[[W*0.015,'255,60,60'],[W*0.985,'60,255,120']]){const y=H*0.765,r=Math.min(W,H)*(lt?0.06:0.03),gg=ctx.createRadialGradient(x,y,0,x,y,r);gg.addColorStop(0,`rgba(${c},${lt?0.95:0.5})`);gg.addColorStop(1,`rgba(${c},0)`);ctx.fillStyle=gg;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}}
'''


def plane(s):
    ALT = 9
    s = cam_height(s, ALT)
    s = rep(s, "const U=4,LW=3,ZONE=30,ZONES=['country','suburbs','city','suburbs'];",
            f"const U=4,LW=3,ZONE=30,ZONES=['country','suburbs','city','suburbs'],PLANE_ALT={ALT};")
    s = rep(s, '  /* static road */', PLANE_JS + '  /* static road */')
    s = rep(s, '    R.render(scene,cam);\n    /* fruit friends and roadside dancers, drawn crisp on top */',
            '    R.render(scene,cam);drawClouds(N);\n    /* fruit friends and roadside dancers, drawn crisp on top */')
    i = s.index('function bakeHood(hoodTop,N){')
    j = s.index('let hoodTopPx=0;')
    s = s[:i] + PLANE_NOSE + s[j:]
    s = rep(s, '  drawGlass(hoodTop);\n  /* dash top', '  drawProp(hoodTop);drawGlass(hoodTop);\n  /* dash top')
    s = yoke(s, '#22262c', '#121316', '#9aa2ad')
    s = plane_dash(s)
    s = outside_model(s, 'RED_PLANE', 'red-plane.js', 1.0)
    # a propeller hum instead of the car engine
    s = engine(s, 'eng-plane.wav', 0.07)
    s = credit(s, 'The red plane', 'Cartoon Plane', 'Jorge Mayoral Asensi', 'edbb12ffdd3c408d8908e02cbc1ba137', sound=True)
    return s


# ---------------------------------------------------------------- train
TRAIN_NOSE = r'''function bakeHood(hoodTop,N){const d=Math.min(window.devicePixelRatio||1,2),top=Math.floor(hoodTop-H*0.06);hoodC.width=Math.ceil(W*d);hoodC.height=Math.ceil((H-top)*d);const hx=hoodC.getContext('2d');hx.setTransform(d,0,0,d,0,-top*d);
  /* the engine's red nose, a yellow safety stripe and a big round headlamp in the middle */
  const g=hx.createLinearGradient(0,hoodTop-H*0.05,0,H);g.addColorStop(0,'#d92f35');g.addColorStop(0.4,'#a8161c');g.addColorStop(1,'#6e0c10');
  hx.fillStyle=g;hx.beginPath();hx.moveTo(0,H);hx.lineTo(0,hoodTop+H*0.01);hx.quadraticCurveTo(W/2,hoodTop-H*0.05,W,hoodTop+H*0.01);hx.lineTo(W,H);hx.closePath();hx.fill();
  hx.save();hx.beginPath();hx.moveTo(0,H);hx.lineTo(0,hoodTop+H*0.07);hx.quadraticCurveTo(W/2,hoodTop+H*0.01,W,hoodTop+H*0.07);hx.lineTo(W,H);hx.closePath();hx.clip();
  hx.fillStyle='#ffc61a';hx.fillRect(0,hoodTop,W,H);hx.fillStyle='#1d1f24';const st=H*0.09;for(let x=-H;x<W+H;x+=st*2){hx.beginPath();hx.moveTo(x,H);hx.lineTo(x+st,H);hx.lineTo(x+st+H*0.12,hoodTop);hx.lineTo(x+H*0.12,hoodTop);hx.closePath();hx.fill();}hx.restore();
  hx.strokeStyle='rgba(255,255,255,.3)';hx.lineWidth=2;hx.beginPath();hx.moveTo(W*0.05,hoodTop+H*0.005);hx.quadraticCurveTo(W/2,hoodTop-H*0.04,W*0.95,hoodTop+H*0.005);hx.stroke();
  /* hand rails on each side */
  hx.strokeStyle='#e9edf1';hx.lineWidth=Math.max(3,W*0.006);hx.lineCap='round';for(const s of[-1,1]){hx.beginPath();hx.moveTo(W/2+s*W*0.33,H);hx.lineTo(W/2+s*W*0.3,hoodTop+H*0.0);hx.lineTo(W/2+s*W*0.2,hoodTop-H*0.025);hx.stroke();}
  if(N){hx.fillStyle='rgba(6,12,38,.5)';hx.globalCompositeOperation='source-atop';hx.fillRect(0,top,W,H-top);hx.globalCompositeOperation='source-over';}
  return top;}
function drawLamp(hoodTop){const x=W/2,y=hoodTop-H*0.01,r=Math.min(W,H)*0.035,on=engine!=='off'&&isL('head');
  ctx.fillStyle='#2a2d33';ctx.beginPath();ctx.ellipse(x,y,r*1.3,r*0.75,0,0,7);ctx.fill();
  const g=ctx.createRadialGradient(x,y-r*0.1,0,x,y,r);g.addColorStop(0,on?'#ffffff':'#dfe6ee');g.addColorStop(1,on?'#ffe9a0':'#8d96a1');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,r,r*0.55,0,0,7);ctx.fill();
  if(on){ctx.save();ctx.globalCompositeOperation='lighter';const gg=ctx.createRadialGradient(x,y,0,x,y,r*4);gg.addColorStop(0,'rgba(255,240,190,.45)');gg.addColorStop(1,'rgba(255,240,190,0)');ctx.fillStyle=gg;ctx.beginPath();ctx.arc(x,y,r*4,0,7);ctx.fill();ctx.restore();}}
'''


def train(s):
    s = cam_height(s, 2.6)
    # the mirror shows the tracks behind
    s = rep(s, "sky.addColorStop(0,night?'#16213f':'#7cc4f2');sky.addColorStop(1,night?'#2b3a63':'#d6eeff');ctx.fillStyle=sky;ctx.fillRect(mx,my,mw,mh);\n    ctx.fillStyle=mirrorGround();ctx.fillRect(mx,hzm,mw,mh);\n    ctx.fillStyle=night?'#3a414c':'#6b7480';", "sky.addColorStop(0,night?'#16213f':'#7cc4f2');sky.addColorStop(1,night?'#2b3a63':'#d6eeff');ctx.fillStyle=sky;ctx.fillRect(mx,my,mw,mh);\n    ctx.fillStyle=mirrorGround();ctx.fillRect(mx,hzm,mw,mh);\n    ctx.fillStyle=night?'#5f5a58':'#8c847a';")
    s = rep(s, "const off=(dist*14)%(mh*0.5);ctx.fillStyle=night?'#9aa3ae':'#f4f1e6';", "const off=(dist*14)%(mh*0.5);ctx.strokeStyle='#c9d0d8';ctx.lineWidth=2;ctx.beginPath();for(const s2 of[-1,1]){ctx.moveTo(W/2+s2*mw*0.012,hzm);ctx.lineTo(W/2+s2*mw*0.12,my+mh);}ctx.stroke();ctx.fillStyle='rgba(0,0,0,0)';")
    s = rep(s, "  /* static road */", "  const BOB=()=>engine==='on'&&Math.abs(carVel)<0.05?Math.sin(clock*9)*0.008*Math.min(1,Math.abs(speed)):0,ROLL=()=>0;\n  /* static road */")
    # ballast stones instead of asphalt
    s = rep(s, "const roadTex=ctex(128,128,(x,w)=>{x.fillStyle='#fff';x.fillRect(0,0,w,w);for(let i=0;i<1400;i++){const v=200+Math.floor(hash(i*1.31)*55);x.fillStyle=`rgb(${v},${v},${v})`;",
            "const roadTex=ctex(128,128,(x,w)=>{x.fillStyle='#e8e2da';x.fillRect(0,0,w,w);for(let i=0;i<2600;i++){const v=150+Math.floor(hash(i*1.31)*105);x.fillStyle=`rgb(${v},${v-6},${v-14})`;")
    s = rep(s, "const roadMat=new T.MeshLambertMaterial({color:'#6a737e',map:roadTex});", "const roadMat=new T.MeshLambertMaterial({color:'#8c847a',map:roadTex});")
    s = rep(s, "roadMat.color.set(N?'#5c6572':'#6a737e');", "roadMat.color.set(N?'#5f5a58':'#8c847a');lineMat.visible=false;")
    # three tracks: rails on wooden sleepers, one under each lane
    s = rep(s, "    for(const s of[-1,1])B.s.add(G.box,M(s*1.5,0.012,-4.4,0.15,0.02,8.8),C('#f6f3ea'));",
            "    for(const L of[-3,0,3]){for(let i=0;i<25;i++)B.s.add(G.box,M(L,0.04,-0.4-i*0.8,2.3,0.08,0.3),C(i%2?'#6b4a32':'#5e4029'));for(const s of[-0.72,0.72]){B.s.add(G.box,M(L+s,0.13,-10,0.12,0.12,20),C('#9da5ae'));B.s.add(G.box,M(L+s,0.195,-10,0.07,0.012,20),C('#e9eef2'));}}")
    i = s.index('function bakeHood(hoodTop,N){')
    j = s.index('let hoodTopPx=0;')
    s = s[:i] + TRAIN_NOSE + s[j:]
    s = rep(s, '  drawGlass(hoodTop);\n  /* dash top', '  drawLamp(hoodTop);drawGlass(hoodTop);\n  /* dash top')
    # a train horn: three notes together, held as long as the button is
    s = rep(s, "const os=(N?[523.25,659.26]:[415,523]).map(fr=>{const o=ac.createOscillator();o.type=N?'sine':'square';",
            "const os=(N?[466.16,587.33,698.46]:[440,554.37,659.26]).map(fr=>{const o=ac.createOscillator();o.type=N?'sine':'sawtooth';")
    s = rep(s, "o.type='sawtooth';o.frequency.value=46;f.type='lowpass';f.frequency.value=240;", "o.type='sawtooth';o.frequency.value=38;f.type='lowpass';f.frequency.value=200;")
    # a classic engine driver's wheel: red rim, brass ring
    s = rep(s, YOKE_OLD_START, '<circle cx="100" cy="100" r="85" fill="none" stroke="#8e1a1f" stroke-width="23"/>')
    s = rep(s, '<circle cx="100" cy="100" r="74" fill="none" stroke="#0a0b0d" stroke-width="1.6"/>', '<circle cx="100" cy="100" r="74" fill="none" stroke="#c9a14a" stroke-width="3"/>')
    s = train_dash(s)
    s = outside_model(s, 'RED_TRAIN', 'red-train.js', 1.0)
    s = rep(s, 'pcar.position.set(cx,0,0.25);', 'pcar.position.set(dx,0,-3);')
    s = credit(s, 'The red train', 'Train | Locomotive, Low-poly locomotive', 'Nikcore', '0eea1fa85cfa40769ce8e0cbb98e1d05')
    return s


# ---------------------------------------------------------------- rocket
ROCKET_JS = r'''
  /* Red Rocket: a glowing space road, planets far away and rocks floating by */
  let rollV=0;const BOB=()=>engine==='on'?Math.sin(clock*0.9)*0.12:0;
  const ROLL=()=>{const want=Math.max(-0.14,Math.min(0.14,-carVel*0.06-(TURN.steer||0)*0.1));rollV+=(want-rollV)*0.08;return rollV;};
  const space=new T.Group();scene.add(space);
  const PL=[['#ff8a3d','#ffd08a',28,[-120,70,-260],1],['#5ec8ff','#d0f2ff',16,[150,40,-230],0],['#b77bff','#f0d8ff',10,[60,95,-300],1],['#7be08a','#e6ffd4',7,[-60,30,-200],0],['#ffd84a','#fff4b8',5,[200,110,-320],0]];
  for(const[c,c2,r,p,ring]of PL){const m=new T.Mesh(new T.SphereGeometry(r,24,16),new T.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:0.35,fog:false}));m.position.set(...p);space.add(m);
    const band=new T.Mesh(new T.SphereGeometry(r*1.005,24,4,0,Math.PI*2,Math.PI*0.42,Math.PI*0.08),new T.MeshBasicMaterial({color:c2,transparent:true,opacity:0.55,fog:false}));m.add(band);
    if(ring){const rg=new T.Mesh(new T.RingGeometry(r*1.4,r*2.1,48),new T.MeshBasicMaterial({color:c2,side:T.DoubleSide,transparent:true,opacity:0.6,fog:false}));rg.rotation.x=-1.2;rg.rotation.y=0.3;m.add(rg);}m.userData.spin=0.02+r*0.001;}
  const ROCKS=[],rockMat=new T.MeshLambertMaterial({color:'#8b84a8',flatShading:true}),rockGeo=new T.IcosahedronGeometry(1,0);
  for(let k=0;k<34;k++){const h=hash(k*3.17),side=h<0.5?-1:1,m=new T.Mesh(rockGeo,rockMat);const sc=0.6+hash(k*5.5)*2.4;m.scale.set(sc,sc*(0.7+hash(k*2.2)*0.5),sc);space.add(m);
    ROCKS.push({m,x:side*(9+hash(k*7.31)*30),y:-6+hash(k*1.9)*20,z:k*13+h*8,s:0.2+hash(k*4.4)*0.6});}
  function spaceStep(){const L=34*13,run=dist*U;for(const r of ROCKS){const zz=((r.z-run)%L+L)%L;r.m.position.set(r.x,r.y,-(L-zz)+15);r.m.rotation.x=clock*r.s;r.m.rotation.y=clock*r.s*0.7;}
    for(const p of space.children)if(p.userData.spin)p.rotation.y=clock*p.userData.spin;}
  /* only the road is out here: hide the town around it, keep the places you drive to */
  const ROADM=new Set();const spaceHide=g=>{g.traverse(o=>{if(o.isMesh&&!ROADM.has(o.material)&&!o.userData.keep)o.visible=false;});return g;};
'''

ROCKET_SKY = r'''  function paintSky(N){const w=Math.max(2,Math.round(Math.min(W,1400))),sc=w/W,h=Math.max(2,Math.round(H*sc)),x=skyC.getContext('2d');if(skyC.width!==w||skyC.height!==h){skyC.width=w;skyC.height=h;skyT.dispose();}x.setTransform(sc,0,0,sc,0,0);
    const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,N?'#05031a':'#120a3a');g.addColorStop(0.4,N?'#140c40':'#2a1670');g.addColorStop(1,N?'#05031a':'#140a40');x.fillStyle=g;x.fillRect(0,0,W,H);
    /* soft clouds of colour (nebula) */
    for(const[cx,cy,r,c]of[[0.2,0.25,0.35,'255,80,200'],[0.75,0.18,0.3,'80,170,255'],[0.55,0.7,0.4,'150,90,255'],[0.1,0.75,0.25,'60,220,200']]){const gg=x.createRadialGradient(W*cx,H*cy,0,W*cx,H*cy,Math.max(W,H)*r);gg.addColorStop(0,`rgba(${c},${N?0.16:0.26})`);gg.addColorStop(1,`rgba(${c},0)`);x.fillStyle=gg;x.fillRect(0,0,W,H);}
    for(let i=0;i<260;i++){x.globalAlpha=0.3+hash(i*4.1)*0.7;x.fillStyle=['#ffffff','#fff3c4','#cfe4ff','#ffd6f0'][i%4];const r=0.5+hash(i*8.3)*1.3;x.beginPath();x.arc(hash(i+.3)*W,hash(i+7.1)*H,r,0,7);x.fill();}
    x.globalAlpha=1;for(let i=0;i<12;i++){const sx=hash(i*9.7)*W,sy=hash(i*3.3)*H,r=2+hash(i)*2.5;x.strokeStyle='rgba(255,255,255,.7)';x.lineWidth=1;x.beginPath();x.moveTo(sx-r*2,sy);x.lineTo(sx+r*2,sy);x.moveTo(sx,sy-r*2);x.lineTo(sx,sy+r*2);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(sx,sy,r*0.45,0,7);x.fill();}
    skyT.needsUpdate=true;}
  function paintSkyEarth(N){'''


ROCKET_NOSE = r'''function bakeHood(hoodTop,N){const d=Math.min(window.devicePixelRatio||1,2),top=Math.floor(hoodTop-H*0.1);hoodC.width=Math.ceil(W*d);hoodC.height=Math.ceil((H-top)*d);const hx=hoodC.getContext('2d');hx.setTransform(d,0,0,d,0,-top*d);
  /* the rocket's red nose, rising to a rounded point, with a white stripe and two little fins */
  const g=hx.createLinearGradient(0,hoodTop-H*0.09,0,H);g.addColorStop(0,'#ff4b52');g.addColorStop(0.4,'#b8161d');g.addColorStop(1,'#6e0c10');
  hx.fillStyle=g;hx.beginPath();hx.moveTo(0,H);hx.lineTo(0,hoodTop+H*0.06);hx.bezierCurveTo(W*0.3,hoodTop+H*0.02,W*0.44,hoodTop-H*0.085,W/2,hoodTop-H*0.085);hx.bezierCurveTo(W*0.56,hoodTop-H*0.085,W*0.7,hoodTop+H*0.02,W,hoodTop+H*0.06);hx.lineTo(W,H);hx.closePath();hx.fill();
  hx.fillStyle='rgba(255,255,255,.92)';hx.beginPath();hx.moveTo(W*0.47,hoodTop-H*0.07);hx.lineTo(W*0.53,hoodTop-H*0.07);hx.lineTo(W*0.56,H);hx.lineTo(W*0.44,H);hx.closePath();hx.fill();
  hx.fillStyle='#2b6cff';for(const s of[-1,1]){hx.beginPath();hx.moveTo(W/2+s*W*0.3,H);hx.lineTo(W/2+s*W*0.34,hoodTop+H*0.03);hx.lineTo(W/2+s*W*0.4,hoodTop+H*0.04);hx.lineTo(W/2+s*W*0.42,H);hx.closePath();hx.fill();}
  hx.strokeStyle='rgba(255,255,255,.35)';hx.lineWidth=2;hx.beginPath();hx.moveTo(W*0.1,hoodTop+H*0.05);hx.bezierCurveTo(W*0.32,hoodTop+H*0.01,W*0.44,hoodTop-H*0.07,W*0.47,hoodTop-H*0.072);hx.stroke();
  if(N){hx.fillStyle='rgba(6,12,38,.4)';hx.globalCompositeOperation='source-atop';hx.fillRect(0,top,W,H-top);hx.globalCompositeOperation='source-over';}
  return top;}
/* sparkly star streaks rushing past when the rocket is moving */
const STREAKS=[];for(let i=0;i<46;i++)STREAKS.push({a:Math.random()*Math.PI*2,r:Math.random(),v:0.4+Math.random()*0.8});
function drawStreaks(){const sp=Math.max(0,Math.min(1,speed/3));if(sp<0.05)return;const cx=W/2,cy=H*0.4,M=Math.hypot(W,H)*0.6;ctx.save();ctx.lineCap='round';
  for(const s of STREAKS){s.r+=fdt*s.v*sp*0.6;if(s.r>1){s.r=0.05+Math.random()*0.1;s.a=Math.random()*Math.PI*2;}const r0=s.r*s.r*M,r1=r0+M*0.04*sp*(0.3+s.r);
    ctx.globalAlpha=Math.min(1,s.r*2.2)*0.7*sp;ctx.strokeStyle=s.v>0.9?'#ffd6f5':'#dff3ff';ctx.lineWidth=1+s.r*2;ctx.beginPath();ctx.moveTo(cx+Math.cos(s.a)*r0,cy+Math.sin(s.a)*r0*0.7);ctx.lineTo(cx+Math.cos(s.a)*r1,cy+Math.sin(s.a)*r1*0.7);ctx.stroke();}
  ctx.restore();}
'''


def rocket(s):
    s = cam_height(s, 2.4)
    # the mirror looks back into space too
    s = rep(s, "sky.addColorStop(0,night?'#16213f':'#7cc4f2');sky.addColorStop(1,night?'#2b3a63':'#d6eeff');ctx.fillStyle=sky;ctx.fillRect(mx,my,mw,mh);\n    ctx.fillStyle=mirrorGround();ctx.fillRect(mx,hzm,mw,mh);\n    ctx.fillStyle=night?'#3a414c':'#6b7480';", "sky.addColorStop(0,'#120a3a');sky.addColorStop(1,'#2a1670');ctx.fillStyle=sky;ctx.fillRect(mx,my,mw,mh);\n    ctx.fillStyle='#140a40';ctx.fillRect(mx,hzm,mw,mh);ctx.fillStyle='#fff';for(let i=0;i<14;i++)ctx.fillRect(mx+hash(i*3.1)*mw,my+hash(i*5.7)*mh,1.5,1.5);\n    ctx.fillStyle='#4a3c9a';")
    s = rep(s, '  /* static road */', ROCKET_JS + '  /* static road */')
    # the glowing road: dark glass with lane lines that glow
    s = rep(s, "const roadTex=ctex(128,128,(x,w)=>{x.fillStyle='#fff';x.fillRect(0,0,w,w);for(let i=0;i<1400;i++){const v=200+Math.floor(hash(i*1.31)*55);x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(hash(i*2.7)*w,hash(i*5.3)*w,1+hash(i)*2,1+hash(i*9.1)*2);}},true);",
            "const roadTex=ctex(128,128,(x,w)=>{x.fillStyle='#3b2d8c';x.fillRect(0,0,w,w);for(let i=0;i<500;i++){x.fillStyle=['#6a58c8','#8f80e0','#4f8fd8'][i%3];x.fillRect(hash(i*2.7)*w,hash(i*5.3)*w,1,1);}for(const u of[w/3,2*w/3]){const g=x.createLinearGradient(u-6,0,u+6,0);g.addColorStop(0,'rgba(120,255,255,0)');g.addColorStop(0.5,'#7ff6ff');g.addColorStop(1,'rgba(120,255,255,0)');x.fillStyle=g;x.fillRect(u-6,0,12,w*0.55);}},true);")
    s = rep(s, "const roadMat=new T.MeshLambertMaterial({color:'#6a737e',map:roadTex});", "const roadMat=new T.MeshBasicMaterial({color:'#ffffff',map:roadTex});")
    s = rep(s, "const lineMat=new T.MeshLambertMaterial({color:'#f6f3ea',", "const lineMat=new T.MeshBasicMaterial({color:'#6ff2ff',")
    s = rep(s, "roadMat.color.set(N?'#5c6572':'#6a737e');", "roadMat.color.set(N?'#b8b0e8':'#ffffff');")
    s = rep(s, "const shoulderMat=new T.MeshLambertMaterial({color:'#d9d3c1'});", "const shoulderMat=new T.MeshBasicMaterial({color:'#ff5fd8'});")
    s = rep(s, "fog.color.set(N?'#2a3b68':'#cdebff');fog.near=N?70:110;fog.far=N?215:240;", "fog.color.set(N?'#0a0624':'#1c0f4c');fog.near=50;fog.far=200;")
    s = rep(s, "sun.color.set(N?'#b4c2ff':'#fff3dc');", "sun.color.set('#e6d8ff');")
    s = rep(s, "hemi.color.set(N?'#6a78b8':'#ffffff');hemi.groundColor.set(N?'#1a2030':'#8a9a7a');", "hemi.color.set('#d6ccff');hemi.groundColor.set('#40306a');")
    # space sky; the old painter is kept under another name and never called
    s = rep(s, '  function paintSky(N){', ROCKET_SKY)
    # hide the ground and the town, keep the road pieces and the places
    s = rep(s, "base.rotation.x=-Math.PI/2;base.position.set(0,-0.3,-250);worldRoot.add(base);",
            "base.rotation.x=-Math.PI/2;base.position.set(0,-0.3,-250);worldRoot.add(base);base.visible=false;")
    s = rep(s, "const sideLine=lineMat.clone();sideLine.polygonOffsetFactor=-4;sideLine.polygonOffsetUnits=-4;",
            "const sideLine=lineMat.clone();sideLine.polygonOffsetFactor=-4;sideLine.polygonOffsetUnits=-4;for(const m of[roadMat,lineMat,shoulderMat,crossMat,filletMat,sideShoulder,sideLine])ROADM.add(m);")
    s = rep(s, "  function placeDest(c){const d=makeDest(DEST.kind);", "  function placeDest(c){const d=makeDest(DEST.kind);d.g.traverse(o=>o.userData.keep=1);")
    s = rep(s, "    worldRoot.add(grp);const det=grp.children.filter(o=>o.userData.detail);return{grp,dancers,det,sea:season,zone:zoneOf(n)};}",
            "    worldRoot.add(grp);spaceHide(grp);const det=[];return{grp,dancers,det,sea:season,zone:zoneOf(n)};}")
    s = rep(s, "    worldRoot.add(grp);return{grp,dancers:[],sea:season,zone,special:true,side:{grp:side,road:sideRoad,queue,list:[]},dir};}",
            "    worldRoot.add(grp);spaceHide(grp);return{grp,dancers:[],sea:season,zone,special:true,side:{grp:side,road:sideRoad,queue,list:[]},dir};}")
    s = rep(s, "    R.render(scene,cam);\n    /* fruit friends", "    spaceStep();R.render(scene,cam);\n    /* fruit friends")
    s = rep(s, "turnUpdate();crossMat.color.copy(roadMat.color);filletMat.color.copy(roadMat.color);", "turnUpdate();crossMat.color.copy(roadMat.color);")
    s = rep(s, "const showGround=(g,v)=>g.traverse(o=>{if(o.userData.ground)o.visible=v;});", "const showGround=(g,v)=>g.traverse(o=>{if(o.userData.ground)o.visible=false;});")
    s = rep(s, "const crossMat=new T.MeshLambertMaterial({color:'#6a737e',map:crossTex,", "const crossMat=new T.MeshBasicMaterial({color:'#ffffff',map:crossTex,")
    s = rep(s, "const filletMat=new T.MeshLambertMaterial({color:'#6a737e',", "const filletMat=new T.MeshBasicMaterial({color:'#3b2d8c',")
    i = s.index('function bakeHood(hoodTop,N){')
    j = s.index('let hoodTopPx=0;')
    s = s[:i] + ROCKET_NOSE + s[j:]
    s = rep(s, '  drawGlass(hoodTop);\n  /* dash top', '  drawGlass(hoodTop);\n  /* dash top')
    s = rep(s, "  drawWeather();\n  const on=engine!=='off';", "  drawStreaks();drawWeather();\n  const on=engine!=='off';")
    s = yoke(s, '#1b1d2a', '#0d0e15', '#7ff6ff')
    s = rocket_dash(s)
    s = outside_model(s, 'RED_ROCKET', 'red-rocket.js', 1.0)
    # a beep-boop space horn
    s = rep(s, "const os=(N?[523.25,659.26]:[415,523]).map(fr=>{const o=ac.createOscillator();o.type=N?'sine':'square';",
            "const os=(N?[587.33,880]:[659.26,987.77]).map(fr=>{const o=ac.createOscillator();o.type=N?'sine':'triangle';")
    s = engine(s, 'eng-rocket.wav', 0.06)
    s = credit(s, 'The red rocket', 'Rocket Ship - Low Poly', 'Billy Jackman', '96858de4225f42048c88be630697f9cb', sound=True)
    return s


# ---------------------------------------------------------------- dashes and outside models
def outside_model(s, var, lib, scale):
    """Show the real vehicle (a Sketchfab model) when the camera swings outside at a destination."""
    s = rep(s, '<script src="../red-car/lib/red-suv.js"></script>', f'<script src="../red-car/lib/{lib}"></script>')
    s = rep(s, 'function makeSuv(){const S=window.RED_SUV,', f'function makeSuv(){{const S=window.{var},')
    s = rep(s, 'm.scale.set(1.08,1.12,1.17);g.add(m);', f'm.scale.setScalar({scale});g.add(m);')
    s = rep(s, 'pcar.visible=false;pcar.position.set', 'pcar.visible=o>0.3;pcar.position.set')
    return s


def dash(s, css, cowl, swaps=()):
    """Re-theme the dash: colours by CSS, the canvas-drawn dash top by colour swap, and text swaps."""
    for a, b in zip(('#3a3f48', '#2e333b', '#2a2e35'), cowl):
        s = s.replace(a, b)
    for a, b in swaps:
        s = rep(s, a, b)
    return rep(s, '</body>', '<style id="vehDash">' + css + '</style>\n</body>')


GAUGE_SEL = dict(face='.gauges circle[fill="url(#dialG)"]', ring='.gauges circle[fill="#05070a"]', tick='.gauges line[stroke="#e9eef3"]',
                 num='.gauges text[fill="#e9eef3"]', lab='.gauges text[fill="#9aa4b0"],.gauges text[fill="#cfd6de"]', bars='.gauges rect[fill="#e9eef3"]',
                 hub='.gauges circle[fill="#20252c"]', ndl='#tachN path,#spdN path')


def gcss(face, ring, tick, num, lab, ndl, hub):
    g = GAUGE_SEL
    return (f'{g["face"]}{{fill:{face}}}{g["ring"]}{{fill:{ring};stroke:{hub}}}{g["tick"]}{{stroke:{tick}}}{g["num"]}{{fill:{num}}}'
            f'{g["lab"]}{{fill:{lab}}}{g["bars"]}{{fill:{tick}}}{g["hub"]}{{fill:{hub}}}{g["ndl"]}{{fill:{ndl}}}')


PLANE_CSS = ('.dash{--dash:#3d4248;--dash2:#555b63;background:radial-gradient(circle,rgba(0,0,0,.35) 1.2px,transparent 1.8px) 0 0/22px 22px,linear-gradient(#5a6068,#3d4248 30%)}'
             '.cluster{background:#141618;border-color:#7b828b}'
             + gcss('#111214', '#1b1d20', '#f4f4f0', '#f4f4f0', '#c8ccd0', '#f4f4f0', '#2a2d31') +
             '.sb{background:linear-gradient(#5b6169,#3b4046);box-shadow:0 4px 0 #1d2024,inset 0 1px 0 rgba(255,255,255,.25);color:#f2f4f6}'
             '.sb.haz{background:repeating-linear-gradient(135deg,#ffd23b 0 10px,#22252a 10px 20px);}.sb.haz span{background:#22252a;border-radius:6px;padding:0 6px}'
             '.cvent{border-color:#9aa1aa;background:radial-gradient(circle,#0a0b0d 45%,#2b2f35 50%) 0 0/100% 33%}'
             '.start{box-shadow:0 0 0 4px #c9ced4,0 0 0 7px #2a2d31,0 0 0 11px #ffd23b,0 5px 0 11px rgba(0,0,0,.35)}'
             '#att{transition:transform .1s linear}')

ATT_SVG = ('<clipPath id="attClip"><circle cx="70" cy="60" r="49"/></clipPath><circle cx="70" cy="60" r="57" fill="#1b1d20" stroke="#2a2d31" stroke-width="2.2"/>'
           '<g clip-path="url(#attClip)"><g id="att"><rect x="-60" y="-80" width="260" height="140" fill="#3d9be9"/><rect x="-60" y="60" width="260" height="140" fill="#a8672f"/>'
           '<line x1="-60" y1="60" x2="200" y2="60" stroke="#fff" stroke-width="2.2"/><g stroke="#fff" stroke-width="1.4" stroke-linecap="round"><line x1="58" y1="48" x2="82" y2="48"/><line x1="62" y1="38" x2="78" y2="38"/><line x1="58" y1="72" x2="82" y2="72"/><line x1="62" y1="82" x2="78" y2="82"/></g></g></g>'
           '<g stroke="#fff" stroke-width="1.6" stroke-linecap="round"><line x1="70" y1="7" x2="70" y2="14"/><line x1="43.5" y1="14.1" x2="47" y2="20.2"/><line x1="96.5" y1="14.1" x2="93" y2="20.2"/><line x1="24.1" y1="33.5" x2="30.2" y2="37"/><line x1="115.9" y1="33.5" x2="109.8" y2="37"/></g>'
           '<path d="M40 60H60L65 67L70 60L75 67L80 60H100" fill="none" stroke="#ffb020" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="70" cy="60" r="2.6" fill="#ffb020"/>'
           '<text x="70" y="112" text-anchor="middle" class="gtxt" font-size="7" fill="#c8ccd0">ATTITUDE</text>'
           '<g id="tachN" style="display:none"></g><path id="tach" style="display:none"/><text id="rpmTxt" style="display:none">0</text></svg>')


def plane_dash(s):
    # the left gauge becomes an artificial horizon that tilts as the plane banks
    i = s.index('<svg viewBox="0 0 140 122"><defs>')
    j = s.index('</defs>', i) + len('</defs>')
    k = s.index('</svg>', j) + len('</svg>')
    s = s[:j] + ATT_SVG + s[k:]
    s = rep(s, 'fill="#9aa4b0">km/h</text>', 'fill="#9aa4b0">KNOTS</text>')
    s = rep(s, "  const ROLL=()=>{const want=Math.max(-0.2,Math.min(0.2,-carVel*0.09-(TURN.steer||0)*0.16));rollV+=(want-rollV)*0.08;return rollV;};",
            "  const ROLL=()=>{const want=Math.max(-0.2,Math.min(0.2,-carVel*0.09-(TURN.steer||0)*0.16));rollV+=(want-rollV)*0.08;window.__roll=rollV;return rollV;};\n"
            "  setInterval(()=>{const a=document.getElementById('att');if(!a)return;const r=((window.__roll||0)*57.3).toFixed(1),y=(Math.sin(clock*0.7)*(engine==='on'?2:0)).toFixed(1),v=r+','+y;if(a.__v!==v){a.__v=v;a.setAttribute('transform',`rotate(${r} 70 60) translate(0 ${y})`);}},100);")
    return dash(s, PLANE_CSS, ('#5a6068', '#4a5057', '#3d4248'))


TRAIN_CSS = ('.dash{--dash:#24382b;--dash2:#355240;background:linear-gradient(#3b5a46,#24382b 30%)}'
             '.cluster{background:#16231a;border-color:#c9a14a}'
             + gcss('#f3ead2', '#c9a14a', '#2b2a26', '#2b2a26', '#5a5243', '#b3191e', '#8a6a2a') +
             '.sb{background:linear-gradient(#3e5f4a,#24382b);box-shadow:0 4px 0 #101a13,inset 0 0 0 2px #c9a14a;color:#f6ecd0}'
             '.cvent{border-color:#c9a14a}'
             '.knob{background:conic-gradient(from 0deg,#a87d2c,#f3d27a,#9a7024,#f3d27a,#a87d2c)}'
             '.start{background:radial-gradient(circle at 40% 35%,#3b5a46,#132018 70%);box-shadow:0 0 0 4px #e6c46a,0 0 0 7px #7a5a1e,0 0 0 11px var(--red),0 5px 0 11px rgba(0,0,0,.35)}')


def train_dash(s):
    return dash(s, TRAIN_CSS, ('#4a6b55', '#3b5a46', '#2c4434'))


ROCKET_CSS = ('.dash{--dash:#0b0e22;--dash2:#161c42;background:linear-gradient(#1c2350,#0b0e22 30%)}'
              '.dash::before{background:#2b3470}'
              '.cluster{background:#04061a;border-color:#3a4cc0;border-radius:26px 26px 40px 40px}'
              + gcss('#070b26', '#0b1030', '#7ff6ff', '#bdfaff', '#ff8ae6', '#ff4fd8', '#1b2260') +
              '.gauges svg{filter:drop-shadow(0 0 3px rgba(127,246,255,.45))}'
              '.sb{background:linear-gradient(#1f2760,#10153a);box-shadow:0 4px 0 #05071a,inset 0 0 0 2px #4a5ae0,0 0 12px rgba(127,246,255,.25);color:#bdfaff}'
              '.cvent{border-color:#7ff6ff;background:repeating-linear-gradient(180deg,#1b2260 0 3px,#05071a 3px 6px);box-shadow:0 0 8px rgba(127,246,255,.4)}'
              '.knob{background:conic-gradient(from 0deg,#3a4cc0,#bdfaff,#5a3ac0,#bdfaff,#3a4cc0)}'
              '.start{background:radial-gradient(circle at 40% 35%,#2a3380,#070a24 70%);box-shadow:0 0 0 4px #7ff6ff,0 0 0 7px #1b2260,0 0 0 11px #ff4fd8,0 5px 0 11px rgba(0,0,0,.35),0 0 30px rgba(255,79,216,.5)}'
              '.letters button{background:#10153a;color:#7ff6ff}')


def rocket_dash(s):
    s = dash(s, ROCKET_CSS, ('#262e66', '#1a2150', '#10153a'),
             swaps=[('>RPM</text>', '>POWER</text>'), ('fill="#9aa4b0">km/h</text>', 'fill="#9aa4b0">SPEED</text>')])
    return s


# ---------------------------------------------------------------- recorded engine sound
HUM_OLD_START = 'function humOn(){'
def engine(s, wav, vol):
    """Swap the synth engine hum for a recorded loop (Kenney Sci-fi Sounds, CC0) whose pitch follows speed."""
    import base64
    b64 = base64.b64encode(open(os.path.join(HERE, 'sounds', wav), 'rb').read()).decode()
    i = s.index('function humOn(){')
    j = s.index('function humOff(){')
    k = s.index('\n', j)
    new = ("const ENG_SRC='data:audio/wav;base64," + b64 + "',ENG_VOL=" + str(vol) + ";let engBuf=null,engLoading=false;\n"
           "function engLoad(){if(engBuf||engLoading||!ac)return;engLoading=true;try{const s=atob(ENG_SRC.slice(ENG_SRC.indexOf(',')+1)),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);"
           "ac.decodeAudioData(u.buffer,b=>{engBuf=b;if(hum&&!hum.s)engPlay(hum);},()=>{});}catch(e){}}\n"
           "function engPlay(h){const s=ac.createBufferSource();s.buffer=engBuf;s.loop=true;s.playbackRate.value=0.8;s.connect(h.g);s.start();h.s=s;}\n"
           "function humOn(){if(!ac||hum)return;engLoad();const g=ac.createGain(),t=ac.currentTime;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(ENG_VOL*(night?0.4:1),t+0.8);g.connect(master);hum={g};if(engBuf)engPlay(hum);}\n"
           "function humOff(){if(!hum)return;const h=hum;hum=null;const t=ac.currentTime;h.g.gain.cancelScheduledValues(t);h.g.gain.setValueAtTime(h.g.gain.value,t);h.g.gain.linearRampToValueAtTime(0,t+1.2);if(h.s){h.s.playbackRate.cancelScheduledValues(t);h.s.playbackRate.setValueAtTime(h.s.playbackRate.value,t);h.s.playbackRate.linearRampToValueAtTime(0.5,t+1.2);h.s.stop(t+1.3);}}\n"
           "setInterval(()=>{if(hum&&hum.s&&ac){const t=ac.currentTime;hum.s.playbackRate.setTargetAtTime(0.8+Math.min(1,Math.abs(speed)/3)*0.45,t,0.5);hum.g.gain.setTargetAtTime(ENG_VOL*(night?0.4:1),t,0.5);}},250);")
    s = s[:i] + new + s[k:]
    return rep(s, 'if(hum&&ac)hum.o.frequency.setTargetAtTime(46+Math.abs(speed)*6,ac.currentTime,0.25);', '')


SUV_CREDIT = """<p><b>The red SUV</b> seen from outside is based on "Urban '10 - Low poly model" by Daniel Zhabotinsky (<a href="https://sketchfab.com/3d-models/2866efdfa943484391ef8313768e074d">Sketchfab</a>), licensed <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Simplified and repainted.</p>"""


def credit(s, what, title, author, uid, sound=False):
    new = (f'<p><b>{what}</b> seen from outside is based on "{title}" by {author} (<a href="https://sketchfab.com/3d-models/{uid}">Sketchfab</a>), '
           'licensed <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Simplified and repainted red.</p>')
    if sound:
        new += '<p><b>Engine sound</b> from Sci-fi Sounds by Kenney (<a href="https://kenney.nl">kenney.nl</a>), CC0.</p>'
    return rep(s, SUV_CREDIT, new)


VARIANTS = {
    'red-plane': dict(name='Red Plane', key='nickyPlane', ready='Getting Ready To Fly', go='Fly', fn=plane, credits='The plane seen from outside: "Cartoon Plane" by Jorge Mayoral Asensi (https://sketchfab.com/3d-models/edbb12ffdd3c408d8908e02cbc1ba137), CC BY 4.0, simplified and repainted red (../red-car/lib/red-plane.js).\n\nEngine sound: Sci-fi Sounds by Kenney (kenney.nl), CC0.',
                      words=[('Start the car', 'Start the plane'), ('Stop the car', 'Stop the plane'), ('Tap to fix the car', 'Tap to fix the plane'),
                             ("'Car Wash','Bubbles and brushes'", "'Plane Wash','Bubbles and brushes'"), ("'Gas Station','Fill up the tank'", "'Fuel Stop','Fill up the tank'"),
                             (", the car is ", ", the plane is "), ("'The car is '", "'The plane is '"), ('🚗 Drive On', '✈️ Fly On')],
                      new=['<b>Cockpit dash:</b> a grey instrument panel with an artificial horizon that tilts as the plane banks, airspeed in knots, and a yellow and black hazard switch.', '<b>Real plane and engine:</b> when you arrive somewhere the camera swings outside to show the red plane (a real 3D model), and the engine hum is a real recorded sound.', '<b>Nicky&#39;s Red Plane:</b> the Red Car dash and radio, now up in the sky. Fly over the town and the countryside.',
                           '<b>Propeller:</b> start the engine and watch the propeller spin up. Wings with red and green tip lights.',
                           '<b>Bank and float:</b> the plane leans when it moves over and in turns, and floats gently up and down. Clouds drift past.',
                           '<b>Letters and numbers</b> float in the sky at the plane&#39;s height. The turn signal dings 3 times before each turn.']),
    'red-train': dict(name='Red Train', key='nickyTrain', ready='Getting Ready To Ride', go='All Aboard', fn=train, credits='The train seen from outside: "Train | Locomotive, Low-poly locomotive" by Nikcore (https://sketchfab.com/3d-models/0eea1fa85cfa40769ce8e0cbb98e1d05), CC BY 4.0, simplified and repainted red (../red-car/lib/red-train.js).',
                      words=[('Start the car', 'Start the train'), ('Stop the car', 'Stop the train'), ('Tap to fix the car', 'Tap to fix the train'),
                             ("'Car Wash','Bubbles and brushes'", "'Train Wash','Bubbles and brushes'"), ("'Gas Station','Fill up the tank'", "'Fuel Stop','Fill up the tank'"),
                             (", the car is ", ", the train is "), ("'The car is '", "'The train is '"), ('🚗 Drive On', '🚂 Ride On'),
                             ("'Horn, honk honk'", "'Train horn'")],
                      new=['<b>Train cab dash:</b> green paint, brass trim and cream gauges like an old engine.', '<b>Real locomotive:</b> when you arrive somewhere the camera swings outside to show the red engine on its track (a real 3D model).', '<b>Nicky&#39;s Red Train:</b> the Red Car dash and radio in a red engine on three railway tracks.',
                           '<b>Train horn:</b> hold the middle of the wheel for a big three-note train horn.',
                           '<b>Switch tracks:</b> tap left or right to move to the next track. Rails and sleepers roll by.',
                           '<b>Headlamp:</b> turn the Lights on for the big round lamp. The turn signal dings 3 times before each turn.']),
    'red-rocket': dict(name='Red Rocket', key='nickyRocket', ready='Getting Ready For Blast Off', go='Blast Off', fn=rocket, credits='The rocket seen from outside: "Rocket Ship - Low Poly" by Billy Jackman (https://sketchfab.com/3d-models/96858de4225f42048c88be630697f9cb), CC BY 4.0 (../red-car/lib/red-rocket.js).\n\nEngine sound: Sci-fi Sounds by Kenney (kenney.nl), CC0.',
                       words=[('Start the car', 'Start the rocket'), ('Stop the car', 'Stop the rocket'), ('Tap to fix the car', 'Tap to fix the rocket'),
                              ("'Car Wash','Bubbles and brushes'", "'Rocket Wash','Bubbles and brushes'"), ("'Gas Station','Fill up the tank'", "'Rocket Fuel','Fill up the tank'"),
                              (", the car is ", ", the rocket is "), ("'The car is '", "'The rocket is '"), ('🚗 Drive On', '🚀 Fly On'),
                              ("'Horn, honk honk'", "'Space horn, beep boop'")],
                       new=['<b>Space dash:</b> a glowing neon console with POWER and SPEED dials.', '<b>Real rocket and engine:</b> when you land somewhere the camera swings outside to show the red rocket (a real 3D model), and the engine hum is a real recorded space engine.', '<b>Nicky&#39;s Red Rocket:</b> the Red Car dash and radio in a red spaceship, flying a glowing road through space.',
                            '<b>Planets and stars:</b> ringed planets, a purple and blue nebula, space rocks floating by and star streaks when you go fast.',
                            '<b>Space horn:</b> the horn goes beep boop. The rocket leans gently in turns.',
                            '<b>Same fun:</b> letters and numbers, songs, stops and trips. The turn signal dings 3 times before each turn.']),
}


def main():
    src = open(os.path.join(CAR, 'index.html'), encoding='utf-8').read()
    only = sys.argv[1:]
    for slug, v in VARIANTS.items():
        if only and slug not in only:
            continue
        s = common(src, v)
        s = v['fn'](s)
        out = os.path.join(APPS, slug)
        os.makedirs(out, exist_ok=True)
        open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(s)
        man = json.load(open(os.path.join(CAR, 'manifest.json')))
        man['name'] = man['short_name'] = v['name']
        json.dump(man, open(os.path.join(out, 'manifest.json'), 'w'), indent=1)
        open(os.path.join(out, 'CREDITS.md'), 'w').write(
            f"# Nicky's {v['name']} - credits\n\nBuilt from Nicky's Red Car (../red-car) by red-car/variants/make.py; "
            "it uses Red Car's music, fonts, three.js and scenery, so those credits are in ../red-car/CREDITS.md.\n\n" + v['credits'] + "\n")
        print('built', slug, len(s))


if __name__ == '__main__':
    main()
