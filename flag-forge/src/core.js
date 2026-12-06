// ---------- data ----------
const PALETTES={classic:["#C8102E","#FFFFFF","#012169","#007A3D","#FCD116","#000000","#FF8200","#75AADB","#8D153A","#0033A0","#D52B1E","#009B3A"],
pastel:["#F7B7C8","#B5D8F7","#C9F2C7","#FFF1A8","#D9C2F0","#FFD3A5","#FFFFFF","#A8E6E2"],
neon:["#FF2E88","#00F0FF","#B6FF00","#FFE600","#9D00FF","#FF5F00","#0A0A0A","#FFFFFF"],
earthy:["#6B4226","#A0522D","#556B2F","#DAA520","#F5DEB3","#2F4F4F","#8B0000","#EEE8D5"],
ocean:["#03045E","#0077B6","#00B4D8","#90E0EF","#CAF0F8","#FFFFFF","#F4D35E","#023E8A"],
sunset:["#FF5E5B","#FFB400","#FF7B00","#6A0572","#AB83A1","#FFE5B4","#2D0A3E","#FFFFFF"],
forest:["#1B4332","#2D6A4F","#52B788","#B7E4C7","#FFFFFF","#7F5539","#E9C46A","#081C15"],
royal:["#4B0082","#D4AF37","#800020","#FFFFFF","#000080","#C0C0C0","#0B0B0B","#B22222"],
ice:["#FFFFFF","#DFF3FF","#9AD0EC","#1B6CA8","#0B2545","#C0C0C0","#7FDBFF"],
fire:["#7F0000","#D00000","#FF4800","#FFAA00","#FFE066","#000000","#FFFFFF"],
candy:["#FF6FB5","#FFFFFF","#6FD3FF","#FFE45C","#A36BFF","#5CFFB0","#FF8A5C"],
mono:["#000000","#FFFFFF","#555555","#AAAAAA","#222222","#DDDDDD"],
metallic:["metal:gold","metal:silver","#0B1228","metal:bronze","#8D153A","metal:copper","#FFFFFF","metal:chrome"],random:null};
const RATIOS={"2:3":2/3,"5:8":.625,"3:5":.6,"10:19":10/19,"1:2":.5,"2:5":.4};
const rep=(a,n)=>Array(n).fill(a);
const FLAGCATS={
 layout:["center_disc","offset_disc","target","ring_field","pale","zigzag","waves","rising_sun","four_triangles","polka","star_field","steps","corner_triangles","fly_triangle","chevrons","greek","tee","harlequin","lightning","rainbow","mountains","bunting","tartan","quarter_circle","eclipse","framed_cross","solid","h_stripes","v_stripes","nordic_cross","cross","saltire","union","diag_band","diag_split","hoist_triangle","chevron","quartered","canton","pall","serrated","checkered","sunburst","hoist_bar","rhombus","diag_stripes","pinwheel","nested","center_band","bordered"],
 palette:Object.keys(PALETTES), colours:[2,3,4,5], stripes:[2,3,4,5,6,7,8,9,10,11,12,13],
 stripe_pattern:["equal","wide_center","alternating","graduated","thin_edges"],
 emblem:["none","star5","star6","star7","star8","disc","ring","diamond","crescent","crescent_star","sun","heart","shield","leaf","bolt","crown","mountain","greek_cross","tree","wheel","triangle","waves","eye"],
 arrangement:[...rep("single",6),"row","column","arc","ring","grid","scatter","constellation"],
 emblem_count:[2,3,3,4,5,6,7,9,12,13], emblem_size:["small","medium","large","huge"],
 position:["center","hoist","canton","fly","top","bottom","offset_hoist"], emblem_colour:["auto","auto","white","gold","palette"],
 fimbriation:["none","none","white","black","gold"], border:["none","none","none","thin","thick","dashed"],
 shape:[...rep("rectangle",14),"swallowtail","pennant","burgee","rounded","triangle_tail"], ratio:Object.keys(RATIOS), mirror:[false,false,false,true]};
const SCENECATS={time:["day","sunset","night","overcast","golden_hour","studio","dawn","storm"],wind:["calm","breeze","windy","gale"],
 fabric:["cotton","satin","nylon","worn","tattered","velvet","metallic"],pole:["steel","gold","wood","white","black"],finial:["ball","spear","star"],
 camera:["hero_low","eye_level","close_up","three_quarter","wide"],backdrop:["sky","clouds","plain","city_glow","field"]};
const LABELS={layout:"Layout",palette:"Colours",colours:"How Many Colours",stripes:"Stripes",stripe_pattern:"Stripe Pattern",emblem:"Emblem",arrangement:"Emblem Layout",emblem_count:"How Many Emblems",emblem_size:"Emblem Size",position:"Emblem Spot",emblem_colour:"Emblem Colour",fimbriation:"Outlines",border:"Border",shape:"Flag Shape",ratio:"Size Ratio",mirror:"Mirror",time:"Time of Day",wind:"Wind",fabric:"Fabric",pole:"Pole",finial:"Pole Top",camera:"Camera",backdrop:"Backdrop"};
const NAMEFIX={metallic:"Metallic",center_disc:"Big Circle",offset_disc:"Side Circle",ring_field:"Ring",pale:"Side Bands",rising_sun:"Rising Sun",four_triangles:"Four Triangles",polka:"Polka Dots",star_field:"Star Field",corner_triangles:"Corner Triangles",fly_triangle:"End Triangle",chevrons:"Many Chevrons",greek:"Stripes and Cross",tee:"T Split",harlequin:"Diamonds",bunting:"Party Flags",quarter_circle:"Corner Circle",framed_cross:"Framed Cross",h_stripes:"Stripes Across",v_stripes:"Stripes Up and Down",diag_band:"Diagonal Band",diag_split:"Diagonal Split",hoist_triangle:"Side Triangle",hoist_bar:"Side Bar",diag_stripes:"Diagonal Stripes",pall:"Y Shape",star5:"5-Point Star",star6:"6-Point Star",star7:"7-Point Star",star8:"8-Point Star",greek_cross:"Small Cross",nordic_cross:"Nordic Cross",center_band:"Wide Middle Band",offset_hoist:"Left of Middle",hoist:"Left Side",fly:"Right Side",canton:"Top Corner",fimbriation:"Outlines",hero_low:"Hero (Low)",city_glow:"City Glow",triangle_tail:"Pointed Tail",true:"Yes",false:"No",mono:"Black and White"};
const nice=v=>NAMEFIX[v]||String(v).replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
const SYL=["vor","ka","lin","dar","mo","zen","tal","ri","an","bel","sor","gu","ny","el","pra","qua","vel","thor","is","ma","ko","ru"],END=["ia","land","stan","ora","eth","mark","ica","ova","ar","is","ana"];
const FORMS=["Republic of {}","Kingdom of {}","United Isles of {}","{}","Free State of {}","Grand Duchy of {}","Federation of {}","{} Commonwealth","Principality of {}","People's Union of {}","Empire of {}"];
const MW1=["Unity","Courage","Light","Harbour","Freedom","Honour","Stone","Wind","Hope","Truth","Fire","Peace","Strength"],MW2=["Above All","Forever","and Bread","Through Storms","for All","We Rise","Endures","Before Gold","in Every Heart"];

// ---------- random ----------
function hashStr(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}return h>>>0}
function RNG(seed){let a=typeof seed==="number"?seed>>>0:hashStr(String(seed));const f=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 f.pick=arr=>arr[Math.floor(f()*arr.length)];f.int=(a,b)=>a+Math.floor(f()*(b-a+1));f.uni=(a,b)=>a+f()*(b-a);return f}

function randSpec(seed,fixed={}){
 const r=RNG(seed),s={seed};
 for(const k in FLAGCATS)s[k]=r.pick(FLAGCATS[k]);
 for(const k in SCENECATS)s[k]=r.pick(SCENECATS[k]);
 Object.assign(s,fixed);
 let list=s.palette==="random"?Array.from({length:6},()=>"#"+[0,0,0].map(()=>r.int(0,255).toString(16).padStart(2,"0")).join("")):PALETTES[s.palette].slice();
 for(let i=list.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 s.cols=list.slice(0,Math.max(+s.colours,2));
 if(s.arrangement==="single")s.emblem_count=1;
 s.ratioV=RATIOS[s.ratio]||2/3;
 const nm=Array.from({length:r.int(1,2)},()=>r.pick(SYL)).join("")+r.pick(END);
 s.country=r.pick(FORMS).replace("{}",nm[0].toUpperCase()+nm.slice(1));
 s.motto=r.pick(MW1)+" "+r.pick(MW2);
 return s}

// ---------- flat flag drawing ----------
// metal colours: shiny bands of light and dark
const METALS={gold:["#7A5A12","#F6E27A","#B8860B","#FFF3B0","#9A7414"],silver:["#6D6D6D","#F4F4F4","#9A9A9A","#FFFFFF","#7A7A7A"],bronze:["#5A3A1A","#E0A46A","#8C5A2B","#F0C090","#6B4423"],
 copper:["#6B2E12","#F4A07A","#B4532A","#FFC4A8","#7A3418"],chrome:["#2A2F36","#E8EEF5","#5B6470","#FFFFFF","#3A414B"],rose_gold:["#8A4E4A","#F7C9C0","#B76E79","#FFE4DE","#9A5A58"]};
const isMetal=c=>typeof c==="string"&&c.startsWith("metal:");
function metalFill(ctx,c,x0,y0,x1,y1){const st=METALS[c.slice(6)]||METALS.gold,gr=ctx.createLinearGradient(x0,y0,x1,y1),n=st.length*3;for(let k=0;k<3;k++)st.forEach((s,i)=>gr.addColorStop((k*st.length+i)/(n-1),s));return gr}
const lum=h=>{if(isMetal(h))h=(METALS[h.slice(6)]||METALS.gold)[2];const n=parseInt(h.slice(1),16);return(.2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255))/255};
function starPts(cx,cy,r,n=5,inner=.38,rot=-90){const p=[];for(let i=0;i<n*2;i++){const a=(rot+i*180/n)*Math.PI/180,rr=i%2?r*inner:r;p.push([cx+rr*Math.cos(a),cy+rr*Math.sin(a)])}return p}
function band([x0,y0],[x1,y1],w){const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L*w/2,ny=dx/L*w/2;return[[x0+nx,y0+ny],[x1+nx,y1+ny],[x1-nx,y1-ny],[x0-nx,y0-ny]]}
function stripeSizes(n,p){if(p==="wide_center"&&n>=3){const s=Array(n).fill(1);s[n>>1]=2;return s}if(p==="graduated")return Array.from({length:n},(_,i)=>1+i*.35);if(p==="thin_edges"&&n>=3)return[.4,...Array(n-2).fill(1),.4];return Array(n).fill(1)}

function drawFlag(s,W){
 const H=Math.round(W*s.ratioV),cv=document.createElement("canvas");cv.width=W;cv.height=H;
 const g=cv.getContext("2d",{willReadFrequently:true}),rng=RNG(s.seed+"draw"),U=Math.min(W,H);
 const cols=s.cols,c0=cols[0],c1=cols[1%cols.length],c2=cols[2%cols.length],last=cols[cols.length-1],n=+s.stripes,pat=s.stripe_pattern;
 let fimb={white:"#FFFFFF",black:"#111111",gold:"#D4AF37"}[s.fimbriation];const fw=U*.03;if(fimb&&s._mask)fimb="#000000";
 const pc={},paint=c=>isMetal(c)?(pc[c]||(pc[c]=metalFill(g,c,0,0,W,H*.8))):c;
 if(s.mirror)g.setTransform(-1,0,0,1,W,0);
 const poly=(p,c)=>{g.fillStyle=paint(c);g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
 const rect=(a,b,c,d,col)=>{g.fillStyle=paint(col);g.fillRect(a,b,c-a,d-b)};
 const ell=(x,y,rx,ry,c)=>{g.fillStyle=paint(c);g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()};
 const line=(p,c,w)=>{g.strokeStyle=paint(c);g.lineWidth=w;g.lineJoin=g.lineCap="round";g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
 const outline=p=>{if(fimb)line([...p,p[0]],fimb,fw)};
 function stripes(hor=true,k=n,x0=0,y0=0,x1=W,y1=H){const sz=stripeSizes(k,pat),tot=sz.reduce((a,b)=>a+b);let acc=0;
  sz.forEach((v,i)=>{const col=pat==="alternating"?cols[i%2]:cols[i%cols.length];
   if(hor){const a=y0+(y1-y0)*acc/tot,b=y0+(y1-y0)*(acc+v)/tot;rect(x0,a,x1,b+1,col);if(fimb&&i)rect(x0,a-fw/4,x1,a+fw/4,fimb)}
   else{const a=x0+(x1-x0)*acc/tot,b=x0+(x1-x0)*(acc+v)/tot;rect(a,y0,b+1,y1,col);if(fimb&&i)rect(a-fw/4,y0,a+fw/4,y1,fimb)}acc+=v})}
 function crossbar(cx,cy,w,col){if(fimb){rect(0,cy-w/2-fw,W,cy+w/2+fw,fimb);rect(cx-w/2-fw,0,cx+w/2+fw,H,fimb)}rect(0,cy-w/2,W,cy+w/2,col);rect(cx-w/2,0,cx+w/2,H,col)}
 function saltire(w,col){const L=[[[0,0],[W,H]],[[0,H],[W,0]]];if(fimb)L.forEach(([a,b])=>poly(band(a,b,w+2*fw),fimb));L.forEach(([a,b])=>poly(band(a,b,w),col))}
 let anchor=null;
 rect(0,0,W,H,c0);
 switch(s.layout){
 case"h_stripes":stripes(true);break;
 case"v_stripes":stripes(false);break;
 case"center_band":stripes(true,3);break;
 case"nordic_cross":crossbar(W*.36,H/2,U*.2,c1);if(cols.length>2){rect(0,H/2-U*.05,W,H/2+U*.05,c2);rect(W*.36-U*.05,0,W*.36+U*.05,H,c2)}anchor=[W*.36,H/2,U*.09];break;
 case"cross":crossbar(W/2,H/2,U*.2,c1);anchor=[W/2,H/2,U*.1];break;
 case"saltire":saltire(U*.18,c1);anchor=[W/2,H/2,U*.1];break;
 case"union":saltire(U*.14,c2);crossbar(W/2,H/2,U*.14,c1);anchor=[W/2,H/2,U*.07];break;
 case"diag_band":if(fimb)poly(band([0,H],[W,0],U*.32+2*fw),fimb);poly(band([0,H],[W,0],U*.32),c1);break;
 case"diag_split":poly([[0,0],[W,0],[0,H]],c1);if(fimb)line([[W,0],[0,H]],fimb,fw);break;
 case"hoist_triangle":{if(cols.length>2)stripes(true,Math.min(n,3));const p=[[0,0],[W*rng.pick([.33,.45,.6]),H/2],[0,H]];poly(p,last);outline(p);anchor=[p[1][0]*.36,H/2,U*.12];break}
 case"chevron":{if(cols.length>2)stripes(true,2);const t=W*.42;if(fimb)poly([[0,-fw*2],[t+fw*2,H/2],[0,H+fw*2]],fimb);poly([[0,0],[t,H/2],[0,H]],c1);poly([[0,H*.2],[t*.6,H/2],[0,H*.8]],last);anchor=[t*.2,H/2,U*.08];break}
 case"quartered":rect(0,0,W/2,H/2,c1);rect(W/2,H/2,W,H,c1);if(cols.length>2)rect(W/2,0,W,H/2,c2);if(fimb){rect(0,H/2-fw/2,W,H/2+fw/2,fimb);rect(W/2-fw/2,0,W/2+fw/2,H,fimb)}break;
 case"canton":{stripes(true,Math.max(n,3));const cw=W*.42,ch=H*(n<7?.5:7/13);if(fimb)rect(0,0,cw+fw,ch+fw,fimb);rect(0,0,cw,ch,cols.length>2?last:c1);anchor=[cw/2,ch/2,ch*.32];break}
 case"pall":{const w=U*.2,L=[[[0,0],[W*.4,H/2]],[[0,H],[W*.4,H/2]],[[W*.4,H/2],[W,H/2]]];if(fimb)L.forEach(([a,b])=>poly(band(a,b,w+2*fw),fimb));L.forEach(([a,b])=>poly(band(a,b,w),c1));poly([[0,H*.2],[W*.28,H/2],[0,H*.8]],last);break}
 case"serrated":{const x=W*.3,k=rng.pick([5,7,9]),p=[[0,0],[x,0]];for(let i=0;i<=k*2;i++)p.push([x+(i%2?U*.08:0),H*i/(k*2)]);p.push([0,H]);poly(p,c1);anchor=[W*.65,H/2,U*.14];break}
 case"checkered":{const k=rng.pick([4,6,8]),cs=H/k;for(let i=0;i<Math.ceil(W/cs);i++)for(let j=0;j<k;j++)if((i+j)%2)rect(i*cs,j*cs,(i+1)*cs+1,(j+1)*cs+1,c1);break}
 case"sunburst":{const corner=rng()<.5,cx=corner?0:W/2,cy=corner?H:H/2,k=rng.pick([12,16,24]),R=W*2;for(let i=1;i<k;i+=2){const a0=2*Math.PI*i/k,a1=2*Math.PI*(i+1)/k;poly([[cx,cy],[cx+R*Math.cos(a0),cy+R*Math.sin(a0)],[cx+R*Math.cos(a1),cy+R*Math.sin(a1)]],c1)}anchor=corner?[U*.18,H-U*.18,U*.14]:[cx,cy,U*.14];break}
 case"hoist_bar":stripes(true,Math.min(n,3));rect(0,0,W*.27,H,last);if(fimb)rect(W*.27,0,W*.27+fw,H,fimb);anchor=[W*.135,H/2,U*.11];break;
 case"rhombus":{const m=U*.08,p=[[W/2,m],[W-m*1.4,H/2],[W/2,H-m],[m*1.4,H/2]];outline(p);poly(p,c1);ell(W/2,H/2,H*.26,H*.26,c2);anchor=[W/2,H/2,H*.16];break}
 case"diag_stripes":{const k=n*2,st=(W+H)/k,rest=cols.length>1?cols.slice(1):[c1];for(let i=1;i<k+2;i+=2){const x=i*st-H;poly([[x,H],[x+st,H],[x+st+H,0],[x+H,0]],rest[((i-1)/2)%rest.length])}break}
 case"pinwheel":{const cx=W/2,cy=H/2;[[[0,0],[W/2,0]],[[W,0],[W,H/2]],[[W,H],[W/2,H]],[[0,H],[0,H/2]]].forEach((t,i)=>poly([...t,[cx,cy]],i%2?c1:cols[i%cols.length]));break}
 case"nested":{const k=Math.min(cols.length,4)+1;for(let i=1;i<k;i++){const m=U*.11*i;rect(m,m,W-m,H-m,cols[i%cols.length])}break}
 case"bordered":{const m=U*.12;rect(m,m,W-m,H-m,c1);break}
 case"center_disc":ell(W/2,H/2,H*.3,H*.3,c1);anchor=[W/2,H/2,H*.15];break;
 case"offset_disc":ell(W*.45,H/2,H*.3,H*.3,c1);anchor=[W*.45,H/2,H*.15];break;
 case"target":{const k=Math.min(cols.length+1,5);for(let i=0;i<k;i++){const R=H*.44*(1-i/k);ell(W/2,H/2,R,R,cols[(i+1)%cols.length])}anchor=[W/2,H/2,H*.06];break}
 case"ring_field":ell(W/2,H/2,H*.36,H*.36,c1);ell(W/2,H/2,H*.25,H*.25,c0);anchor=[W/2,H/2,H*.14];break;
 case"pale":rect(0,0,W*.25,H,c1);rect(W*.75,0,W,H,c1);if(fimb){rect(W*.25-fw/2,0,W*.25+fw/2,H,fimb);rect(W*.75-fw/2,0,W*.75+fw/2,H,fimb)}anchor=[W/2,H/2,H*.26];break;
 case"zigzag":{const k=rng.pick([6,8,10]),p=[[0,0],[W,0],[W,H/2]];for(let i=k*2;i>=0;i--)p.push([W*i/(k*2),H/2+(i%2?-1:1)*H*.07]);poly(p,c1);if(cols.length>2)rect(0,H*.82,W,H,c2);break}
 case"waves":{const k=Math.max(2,Math.min(n,8)),amp=H*.035;for(let i=1;i<k;i++){const y0=H*i/k,p=[];for(let j=0;j<=60;j++)p.push([W*j/60,y0+amp*Math.sin(j/60*Math.PI*4+i)]);p.push([W,H],[0,H]);poly(p,cols[i%cols.length])}break}
 case"rising_sun":{const cx=W/2,cy=H*.82,R=W*2;for(let i=0;i<24;i+=2){const a0=Math.PI+Math.PI*i/24,a1=Math.PI+Math.PI*(i+1)/24;poly([[cx,cy],[cx+R*Math.cos(a0),cy+R*Math.sin(a0)],[cx+R*Math.cos(a1),cy+R*Math.sin(a1)]],c1)}
  ell(cx,cy,H*.26,H*.26,last);rect(0,cy,W,H,c2);for(let i=1;i<3;i++){const y=cy+(H-cy)*i/3,p=[];for(let j=0;j<=40;j++)p.push([W*j/40,y+H*.012*Math.sin(j/40*Math.PI*8)]);line(p,c0,H*.012)}break}
 case"four_triangles":{const l=[[0,0],[W/2,H/2],[0,H]],r=[[W,0],[W/2,H/2],[W,H]];poly(l,c1);poly(r,cols.length>2?c2:c1);if(fimb){line([[0,0],[W,H]],fimb,fw*2);line([[0,H],[W,0]],fimb,fw*2)}anchor=[W/2,H/2,U*.1];break}
 case"polka":{const sp=U*.22,r=U*.055;for(let y=sp/2,row=0;y<H+sp;y+=sp*.866,row++)for(let x=(row%2?sp/2:0);x<W+sp;x+=sp)ell(x,y,r,r,c1);break}
 case"star_field":{const sp=U*.2;for(let y=sp/2,row=0;y<H+sp/2;y+=sp*.8,row++)for(let x=(row%2?sp:sp/2);x<W;x+=sp)poly(starPts(x,y,U*.055),c1);break}
 case"steps":{const k=rng.pick([4,5,6]),p=[[W,0],[W,H],[0,H]];for(let i=0;i<k;i++){p.push([W*i/k,H-H*i/k],[W*i/k,H-H*(i+1)/k])}p.push([W,0]);poly(p,c1);break}
 case"corner_triangles":poly([[0,0],[W*.5,0],[0,H*.75]],c1);poly([[W,H],[W*.5,H],[W,H*.25]],cols.length>2?c2:c1);anchor=[W*.15,H*.22,U*.1];break;
 case"fly_triangle":{if(cols.length>2)stripes(true,Math.min(n,3));const p=[[W,0],[W*.55,H/2],[W,H]];poly(p,last);outline(p);anchor=[W*.86,H/2,U*.1];break}
 case"chevrons":{const k=Math.max(2,Math.min(n,5));for(let i=0;i<k;i++){const t=W*.62*(1-i/k);poly([[0,0],[t,H/2],[0,H]],cols[(i+1)%cols.length])}break}
 case"greek":{for(let i=0;i<9;i++)rect(0,H*i/9,W,H*(i+1)/9+1,i%2?c1:c0);const s=H*5/9;rect(0,0,s,s,c0);rect(0,s*2/5,s,s*3/5,c1);rect(s*2/5,0,s*3/5,s,c1);break}
 case"tee":rect(0,H/2,W/2,H,c1);rect(W/2,H/2,W,H,cols.length>2?c2:c1);if(fimb){rect(0,H/2-fw/2,W,H/2+fw/2,fimb);rect(W/2-fw/2,H/2,W/2+fw/2,H,fimb)}anchor=[W/2,H/4,U*.12];break;
 case"harlequin":{const k=8,dw=W/k,dh=H/4;for(let j=0;j<=4;j++)for(let i=0;i<=k;i++)if((i+j)%2)poly([[i*dw,j*dh-dh/2],[i*dw+dw/2,j*dh],[i*dw,j*dh+dh/2],[i*dw-dw/2,j*dh]],c1);break}
 case"lightning":{const p=[[0,0],[W*.66,0],[W*.42,H*.5],[W*.64,H*.5],[W*.34,H],[0,H]];poly(p,c1);outline(p);break}
 case"rainbow":{const k=Math.max(3,Math.min(n,7)),rb=cols.length>=3?cols:["#E40303","#FF8C00","#FFED00","#008026","#004DFF","#750787"];for(let i=0;i<k;i++){const R=H*.95*(1-i/(k+1.5));ell(W/2,H,R,R,rb[i%rb.length])}ell(W/2,H,H*.95*(1-k/(k+1.5)),H*.95*(1-k/(k+1.5)),c0);break}
 case"mountains":{const p=[[0,H]];const k=rng.pick([3,4,5]);for(let i=0;i<=k*2;i++)p.push([W*i/(k*2),i%2?H*(.3+rng()*.15):H*.7]);p.push([W,H]);poly(p,c1);rect(0,H*.84,W,H,cols.length>2?c2:last);break}
 case"bunting":{const k=rng.pick([5,6,7]),w=W/k;line([[0,H*.06],[W,H*.06]],last,H*.015);for(let i=0;i<k;i++)poly([[i*w+w*.08,H*.06],[i*w+w*.92,H*.06],[i*w+w/2,H*.45]],cols[(i+1)%cols.length]);anchor=[W/2,H*.72,U*.12];break}
 case"tartan":{g.globalAlpha=.55;for(let x=W*.08;x<W;x+=W*.28)rect(x,0,x+W*.12,H,c1);for(let y=H*.1;y<H;y+=H*.42)rect(0,y,W,y+H*.18,c1);g.globalAlpha=.8;for(let x=W*.14;x<W;x+=W*.28)rect(x,0,x+W*.012,H,c2);for(let y=H*.19;y<H;y+=H*.42)rect(0,y,W,y+H*.012,c2);g.globalAlpha=1;break}
 case"quarter_circle":ell(0,0,H*.62,H*.62,c1);if(cols.length>2)ell(0,0,H*.4,H*.4,c2);anchor=[H*.2,H*.2,H*.1];break;
 case"eclipse":ell(W*.43,H/2,H*.32,H*.32,c1);ell(W*.57,H/2,H*.32,H*.32,cols.length>2?c2:last);break;
 case"framed_cross":{const m=U*.1;rect(m,m,W-m,H-m,c0);rect(0,0,W,m,c1);rect(0,H-m,W,H,c1);rect(0,0,m,H,c1);rect(W-m,0,W,H,c1);rect(m,H/2-U*.07,W-m,H/2+U*.07,c1);rect(W/2-U*.07,m,W/2+U*.07,H-m,c1);anchor=[W/2,H/2,U*.06];break}
 }
 // emblems
 if(s.emblem!=="none"){
  const sf=typeof s.emblem_size==="number"?s.emblem_size:{small:.09,medium:.15,large:.24,huge:.34}[s.emblem_size];
  const A={center:[W/2,H/2],hoist:[W*.25,H/2],canton:[W*.2,H*.27],fly:[W*.75,H/2],top:[W/2,H*.28],bottom:[W/2,H*.72],offset_hoist:[W*.45,H/2]};
  let [cx,cy]=A[s.position]||A.center,r=U*sf;
  if(s.custom){g.setTransform(1,0,0,1,0,0);if(anchor&&s.mirror)anchor[0]=W-anchor[0];
   if(s.posXY){cx=s.posXY[0]*W;cy=s.posXY[1]*H}else if(anchor){cx=anchor[0];cy=anchor[1]}else{cx=W/2;cy=H/2}}
  else if(["pennant","triangle_tail","burgee","swallowtail"].includes(s.shape)){cx=Math.min(cx,W*(s.shape==="pennant"?.3:.45));r=Math.min(r,H*(s.shape==="pennant"?.2:.3))}
  if(!s.custom&&anchor&&rng()<.7){[cx,cy,r]=anchor;r*={small:.8,medium:1,large:1.3,huge:1.6}[s.emblem_size]}
  let cnt=+s.emblem_count;const arr=s.arrangement;if(arr==="single")cnt=1;
  let pts=[];
  if(cnt===1)pts=[[cx,cy,r]];else{
   const rr=r*Math.max(.25,1.4/Math.sqrt(cnt)),span=r*2.6;
   if(arr==="row")for(let i=0;i<cnt;i++)pts.push([cx-span/2+span*i/(cnt-1),cy,rr]);
   else if(arr==="column")for(let i=0;i<cnt;i++)pts.push([cx,cy-span/2+span*i/(cnt-1),rr]);
   else if(arr==="arc"){const R=span*.6;for(let i=0;i<cnt;i++){const a=(200+140*i/(cnt-1))*Math.PI/180;pts.push([cx+R*Math.cos(a),cy+R*.55+R*Math.sin(a),rr])}}
   else if(arr==="ring")for(let i=0;i<cnt;i++){const a=2*Math.PI*i/cnt-Math.PI/2;pts.push([cx+r*1.1*Math.cos(a),cy+r*1.1*Math.sin(a),rr*.8])}
   else if(arr==="grid"){const c=Math.ceil(Math.sqrt(cnt*1.5)),rw=Math.ceil(cnt/c),gp=rr*2.4;for(let i=0;i<cnt;i++)pts.push([cx-(c-1)*gp/2+(i%c)*gp,cy-(rw-1)*gp/2+Math.floor(i/c)*gp,rr])}
   else{let t=0;while(pts.length<cnt&&t++<400){const q=rr*rng.uni(.6,1.1),a=cx+rng.uni(-1,1)*span*.7,b=cy+rng.uni(-1,1)*span*.45;if(pts.every(([x,y,rq])=>Math.hypot(a-x,b-y)>(q+rq)*1.1))pts.push([a,b,q])}}
  }
  if(pts.length>1){let d=1e9;for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++)d=Math.min(d,Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1]));pts=pts.map(([a,b,q])=>[a,b,Math.min(q,d*.46)])}
  const m=U*.04;pts=pts.map(([a,b,q])=>[Math.max(m+q,Math.min(W-m-q,a)),Math.max(m+q,Math.min(H-m-q,b)),q]);
  const sx=Math.max(0,Math.min(W-1,Math.round(s.mirror&&!s.custom?W-cx:cx))),sy=Math.max(0,Math.min(H-1,Math.round(cy)));
  const px=g.getImageData(sx,sy,1,1).data,ul=(.2126*px[0]+.7152*px[1]+.0722*px[2])/255,under=`rgb(${px[0]},${px[1]},${px[2]})`;
  let col;if(s.emblem_colour&&(s.emblem_colour[0]==="#"||isMetal(s.emblem_colour)))col=s.emblem_colour;else if(s.emblem_colour==="white")col="#FFFFFF";else if(s.emblem_colour==="gold")col="#E8B923";else{const cand=s.emblem_colour==="palette"?cols:[...cols,"#FFFFFF","#E8B923","#111111"];col=cand.reduce((b,c)=>Math.abs(lum(c)-ul)+rng()*.05>Math.abs(lum(b)-ul)?c:b)}
  s._used={x:(s.mirror&&!s.custom?W-cx:cx)/W,y:cy/H,r:r/U,col};
  pts.forEach(([x,y,q])=>emblem(g,s.emblem,x,y,q,col,under,{poly,ell,line,rect,paint},s));
 }
 // border
 const bw={thin:U*.03,thick:U*.08,dashed:U*.05}[s.border];
 if(bw){if(s.border==="dashed"){const sg=bw*2;for(let x=0;x<W;x+=sg*2){rect(x,0,x+sg,bw,last);rect(x,H-bw,x+sg,H,last)}for(let y=0;y<H;y+=sg*2){rect(0,y,bw,y+sg,last);rect(W-bw,y,W,y+sg,last)}}
  else[[0,0,W,bw],[0,H-bw,W,H],[0,0,bw,H],[W-bw,0,W,H]].forEach(a=>rect(...a,last))}
 // words on the flag
 if(s.text){g.setTransform(1,0,0,1,0,0);let fs=H*.17;const fam='"Big Shoulders Display","Arial Black",Impact,sans-serif';g.font=`900 ${fs}px ${fam}`;const tw=g.measureText(s.text).width;if(tw>W*.88){fs*=W*.88/tw;g.font=`900 ${fs}px ${fam}`}
  g.textAlign="center";g.textBaseline="middle";const ty=H*({top:.17,middle:.5,bottom:.83}[s.textPos]||.5);g.lineJoin="round";g.lineWidth=fs*.09;g.strokeStyle=lum(s.textColour||"#FFFFFF")>.5?"rgba(0,0,0,.45)":"rgba(255,255,255,.5)";if(!s._mask)g.strokeText(s.text,W/2,ty);g.fillStyle=paint(s.textColour||"#FFFFFF");g.fillText(s.text,W/2,ty)}
 // shape cut
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation="destination-in";g.fillStyle="#000";g.beginPath();
 const sh=s.shape,P=p=>{p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()};
 if(sh==="swallowtail")P([[0,0],[W,0],[W*.72,H/2],[W,H],[0,H]]);else if(sh==="pennant")P([[0,0],[W,H/2],[0,H]]);
 else if(sh==="burgee")P([[0,0],[W,H*.18],[W*.78,H/2],[W,H*.82],[0,H]]);else if(sh==="triangle_tail")P([[0,0],[W*.8,0],[W,H/2],[W*.8,H],[0,H]]);
 else if(sh==="rounded"&&g.roundRect)g.roundRect(0,0,W,H,U*.08);else g.rect(0,0,W,H);
 g.fill();g.globalCompositeOperation="source-over";
 return cv}

function cutout(g,x,y,r,col,draw,cut){ // shape with holes, on its own small canvas
 const sz=Math.ceil(r*2.6),c=document.createElement("canvas");c.width=c.height=sz;const h=c.getContext("2d"),o=sz/2;
 const fl=isMetal(col)?metalFill(h,col,0,0,sz,sz):col;h.fillStyle=fl;h.beginPath();draw(h,o,o);h.fill();h.globalCompositeOperation="destination-out";h.beginPath();cut(h,o,o);h.fill();
 if(cut.after){h.globalCompositeOperation="source-over";h.fillStyle=fl;h.beginPath();cut.after(h,o,o);h.fill()}
 g.drawImage(c,x-o,y-o)}
function emblem(g,em,x,y,r,col,under,{poly,ell,line,rect,paint=c=>c},s={}){
 if(em==="emoji"){g.save();g.font=`${r*1.75}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;g.textAlign="center";g.textBaseline="middle";g.fillText(s.emoji||"⭐",x,y+r*.08);g.restore();return}
 const C=(h,cx,cy,rad)=>{h.moveTo(cx+rad,cy);h.arc(cx,cy,rad,0,Math.PI*2)};
 if(em.startsWith("star")){const k=+em[4];poly(starPts(x,y,r,k,{5:.38,6:.5,7:.45,8:.4}[k]),col)}
 else if(em==="disc")ell(x,y,r,r,col);
 else if(em==="ring")cutout(g,x,y,r,col,(h,a,b)=>C(h,a,b,r),(h,a,b)=>C(h,a,b,r*.72));
 else if(em==="diamond")poly([[x,y-r],[x+r*.7,y],[x,y+r],[x-r*.7,y]],col);
 else if(em==="crescent"||em==="crescent_star"){cutout(g,x,y,r,col,(h,a,b)=>C(h,a,b,r),(h,a,b)=>C(h,a+r*.32,b,r*.82));if(em==="crescent_star")poly(starPts(x+r*.55,y,r*.32),col)}
 else if(em==="sun"){for(let i=0;i<16;i++){const a=2*Math.PI*i/16;poly([[x+r*.55*Math.cos(a-.12),y+r*.55*Math.sin(a-.12)],[x+r*Math.cos(a),y+r*Math.sin(a)],[x+r*.55*Math.cos(a+.12),y+r*.55*Math.sin(a+.12)]],col)}ell(x,y,r*.5,r*.5,col)}
 else if(em==="heart"){const p=[];for(let i=0;i<60;i++){const t=2*Math.PI*i/60;p.push([x+r*.06*16*Math.sin(t)**3,y-r*.06*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))-r*.1])}poly(p,col)}
 else if(em==="shield"){const p=[[x-r*.7,y-r*.8],[x+r*.7,y-r*.8],[x+r*.7,y-r*.1]];for(let i=0;i<=10;i++){const t=i/10;p.push([x+r*.7*Math.cos(t*Math.PI/2),y-r*.1+r*.9*Math.sin(t*Math.PI/2)])}
  const half=p.slice(3).reverse().map(([a,b])=>[2*x-a,b]);poly([...p,...half],col);poly(starPts(x,y-r*.1,r*.3),under)}
 else if(em==="leaf"){const p=[];for(let i=0;i<=40;i++){const t=i/40;p.push([x+r*.55*Math.sin(Math.PI*t),y+r-2*r*t])}for(let i=0;i<=40;i++){const t=1-i/40;p.push([x-r*.55*Math.sin(Math.PI*t),y+r-2*r*t])}poly(p,col);line([[x,y+r*1.15],[x,y-r*.6]],under,r*.06)}
 else if(em==="bolt")poly([[x+r*.15,y-r],[x-r*.5,y+r*.1],[x-r*.02,y+r*.1],[x-r*.2,y+r],[x+r*.5,y-r*.15],[x+r*.02,y-r*.15]],col);
 else if(em==="crown"){poly([[x-r,y+r*.5],[x-r,y-r*.4],[x-r*.5,y+r*.05],[x,y-r*.7],[x+r*.5,y+r*.05],[x+r,y-r*.4],[x+r,y+r*.5]],col);ell(x-r,y-r*.52,r*.12,r*.12,col);ell(x,y-r*.82,r*.12,r*.12,col);ell(x+r,y-r*.52,r*.12,r*.12,col)}
 else if(em==="mountain")poly([[x-r,y+r*.6],[x-r*.25,y-r*.7],[x+r*.15,y-r*.05],[x+r*.45,y-r*.45],[x+r,y+r*.6]],col);
 else if(em==="greek_cross"){const w=r*.38;rect(x-r,y-w,x+r,y+w,col);rect(x-w,y-r,x+w,y+r,col)}
 else if(em==="tree"){[[1,.35],[.8,-.15],[.55,-.6]].forEach(([wf,yf])=>poly([[x-r*wf*.8,y+r*yf+r*.25],[x,y+r*yf-r*.6],[x+r*wf*.8,y+r*yf+r*.25]],col));rect(x-r*.1,y+r*.55,x+r*.1,y+r,col)}
 else if(em==="wheel"){cutout(g,x,y,r,col,(h,a,b)=>C(h,a,b,r),(h,a,b)=>C(h,a,b,r*.85));g.strokeStyle=paint(col);g.lineWidth=Math.max(1,r*.07);g.beginPath();for(let i=0;i<6;i++){const a=Math.PI*i/6;g.moveTo(x-r*Math.cos(a),y-r*Math.sin(a));g.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))}g.stroke();ell(x,y,r*.15,r*.15,col)}
 else if(em==="triangle")poly([[x,y-r],[x+r*.9,y+r*.6],[x-r*.9,y+r*.6]],col);
 else if(em==="waves")for(let k=0;k<3;k++){const yy=y-r*.5+k*r*.5;line(Array.from({length:41},(_,i)=>[x-r+2*r*i/40,yy+r*.15*Math.sin(i/40*4*Math.PI)]),col,r*.16)}
 else if(em==="eye"){const cut=(h,a,b)=>C(h,a,b,r*.4);cut.after=(h,a,b)=>C(h,a,b,r*.2);cutout(g,x,y,r,col,(h,a,b)=>{for(let i=0;i<=30;i++)h.lineTo(a-r+2*r*i/30,b-r*.55*Math.sin(Math.PI*i/30));for(let i=0;i<=30;i++)h.lineTo(a+r-2*r*i/30,b+r*.55*Math.sin(Math.PI*i/30));h.closePath()},cut)}
}

