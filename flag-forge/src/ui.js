// ---------- shared ----------
const esc=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const app=$("app"),hint=$("hint");
let mode="random";      // random | make
let shown=null;         // spec on screen
function setView(v){view=v;$("v3d").setAttribute("aria-pressed",v==="3d");$("vflat").setAttribute("aria-pressed",v==="flat");c3d.hidden=v!=="3d";flatCv.hidden=v!=="flat";updateHint();if(v==="3d")resize()}
function updateHint(){hint.hidden=false;hint.style.opacity=1;
 if(mode==="make"&&view==="flat"&&etab==="stickers"&&ed.emblem!=="none")hint.textContent="Drag the sticker to move it";
 else if(view==="3d")hint.textContent="Drag to look around";else hint.hidden=true}
$("v3d").onclick=()=>has3D&&setView("3d");$("vflat").onclick=()=>setView("flat");
if(!has3D){$("v3d").disabled=true;view="flat"}

// draws a spec (or a ready canvas) to the flat view and the 3D view
function present(spec,canvas){
 shown=spec;const flag=canvas||drawFlag(spec,1400);
 flatCv.width=flag.width;flatCv.height=flag.height;flatCv.getContext("2d").drawImage(flag,0,0);
 build3D(spec,flag);
 $("country").textContent=spec.country||"";$("motto").textContent=spec.motto?"“"+spec.motto+"”":"";}

// ---------- random mode ----------
const TABS={pattern:["layout","palette","colours","stripes","stripe_pattern","fimbriation","border","shape","ratio","mirror"],
 emblem:["emblem","arrangement","emblem_count","emblem_size","position","emblem_colour"],
 scene:["time","wind","fabric","pole","finial","camera","backdrop"]};
const ALL={...FLAGCATS,...SCENECATS},fixed={};let dtab="pattern";
function buildDials(){
 $("dialGrid").innerHTML=TABS[dtab].map(k=>{const opts=[...new Set(ALL[k].map(String))];
  return`<label class="cat${fixed[k]!==undefined?" set":""}" id="cat-${k}"><span class="lb"><span>${LABELS[k]}</span><span class="now" id="now-${k}"></span></span><select class="sel" data-k="${k}" aria-label="${LABELS[k]}"><option value="">Random</option>${opts.map(o=>`<option value="${o}"${fixed[k]!==undefined&&String(fixed[k])===o?" selected":""}>${nice(o)}</option>`).join("")}</select></label>`}).join("");
 $("dialGrid").querySelectorAll("select").forEach(sel=>sel.onchange=()=>{const k=sel.dataset.k,v=sel.value;if(v==="")delete fixed[k];else fixed[k]=["colours","stripes","emblem_count"].includes(k)?+v:k==="mirror"?v==="true":v;
  $("cat-"+k).classList.toggle("set",v!=="");saveLocks();showRandom(state&&!state.world?state.seed:newSeed(),true)});
 updateNow()}
function updateNow(){if(!state||state.world)return;TABS[dtab].forEach(k=>{const n=$("now-"+k);if(n)n.textContent=fixed[k]!==undefined?"set":nice(state[k])})}
$("dTabs").querySelectorAll("button").forEach(b=>b.onclick=()=>{dtab=b.dataset.t;$("dTabs").querySelectorAll("button").forEach(x=>x.setAttribute("aria-selected",x===b));buildDials()});
function saveLocks(){try{localStorage.setItem("ff-locks",JSON.stringify(fixed))}catch(e){}}
try{Object.assign(fixed,JSON.parse(localStorage.getItem("ff-locks")||"{}"))}catch(e){}
$("allRandom").onclick=()=>{for(const k in fixed)delete fixed[k];saveLocks();buildDials();showRandom(newSeed())};
const panel=$("panel");
function openDials(o){panel.hidden=!o;$("dialsBtn").setAttribute("aria-expanded",o)}
$("dialsBtn").onclick=()=>openDials(panel.hidden);$("closeDials").onclick=()=>openDials(false);

let hist=[],hi=0;
try{hist=JSON.parse(localStorage.getItem("ff-hist")||"[]")}catch(e){}
const newSeed=()=>Math.floor(Math.random()*900000)+100000;
function showRandom(seed,relock=false,fromHist=false){
 state=randSpec(seed,fixed);present(state);
 $("seedTxt").textContent="Flag #"+seed;$("editThis").disabled=false;updateNow();
 try{history.replaceState(null,"","#"+seed)}catch(e){}
 if(!fromHist){const item={seed,lock:{...fixed},th:drawFlag(state,120).toDataURL("image/png"),name:state.country};
  if(relock&&hist.length&&hist[0].seed===seed)hist[0]=item;else hist.unshift(item);hist=hist.slice(0,40);hi=0;
  try{localStorage.setItem("ff-hist",JSON.stringify(hist))}catch(e){}}
 renderHist()}
function renderHist(){const el=$("hist");el.innerHTML=hist.slice(0,8).map((h,i)=>`<button class="${i===hi&&!state.world?"on":""}" data-i="${i}" aria-label="Bring back ${esc(h.name)}"><img alt="" src="${h.th}"></button>`).join("");
 $("backBtn").disabled=hi>=hist.length-1;el.querySelectorAll("button").forEach(b=>b.onclick=()=>goHist(+b.dataset.i))}
function goHist(i){const h=hist[i];if(!h)return;hi=i;for(const k in fixed)delete fixed[k];Object.assign(fixed,h.lock||{});saveLocks();buildDials();showRandom(h.seed,false,true)}
$("newBtn").onclick=()=>showRandom(newSeed());
$("backBtn").onclick=()=>goHist(state&&state.world?hi:hi+1);
$("editThis").onclick=()=>{if(!state||state.world)return;const s=state;drawFlag(s,300);const u=s._used||{x:.5,y:.5,r:.15};
 const e={...blankFlag(),...pick(s,["layout","stripes","stripe_pattern","emblem","icon","arrangement","emblem_count","fimbriation","border","shape","ratio","mirror","country","motto",...Object.keys(SCENECATS)]),
  cols:s.cols.slice(),emblem_size:+u.r.toFixed(3),posXY:s.emblem!=="none"?[+u.x.toFixed(3),+u.y.toFixed(3)]:null,emblem_colour:u.col||"auto",seed:"c"+Date.now()};
 if(e.arrangement==="single")e.emblem_count=1;
 pushUndo();ed=fixRatio(e);setMode("make");etab="pattern";renderTab();edRender()};
const pick=(o,ks)=>Object.fromEntries(ks.filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));

// ---------- make my own ----------
const SWATCHES=["#C8102E","#8D153A","#FF8200","#FCD116","#FFE45C","#B6FF00","#52B788","#007A3D","#1B4332","#00B4D8","#75AADB","#0033A0","#012169","#6A0572","#A36BFF","#FF6FB5","#F7B7C8","#6B4226","#F5DEB3","#FFFFFF","#C0C0C0","#555555","#000000","#E8B923"];
const EMOJI_GROUPS={Animals:"🦁 🐯 🐻 🐼 🐨 🦊 🐺 🐶 🐱 🐰 🐸 🐵 🦍 🐘 🦒 🦓 🦏 🐴 🦄 🐮 🐷 🐔 🦅 🦉 🦜 🐧 🐢 🐍 🦎 🐊 🦖 🦕 🐉 🦈 🐬 🐳 🐙 🦀 🐝 🦋".split(" "),
 Nature:"🌳 🌲 🌴 🌵 🍁 🍀 🌸 🌻 🌹 🌷 🌺 🍄 🌾 🌿 🪨 🌋 🏔️ 🌊 💧 🔥 ❄️ ⚡ 🌈 ☁️".split(" "),
 Space:"☀️ 🌙 ⭐ 🌟 ✨ 💫 ☄️ 🪐 🌍 🌎 🌏 🚀 🛸 👽 🛰️ 🌌".split(" "),
 Food:"🍕 🍔 🌭 🍟 🌮 🍩 🍪 🍰 🧁 🍦 🍭 🍫 🍿 🍎 🍌 🍉 🍇 🍓 🍒 🍍 🥑 🥕 🌽 🧀".split(" "),
 Travel:"🚗 🏎️ 🚓 🚒 🚑 🚕 🚌 🚜 🏍️ 🚲 🛹 🚂 🚁 ✈️ 🚀 ⛵ 🚢 ⚓ 🏰 🗼 🗽 🏟️ ⛺ 🏠".split(" "),
 Sports:"⚽ 🏀 🏈 ⚾ 🎾 🏐 🏒 🏓 🥊 🏆 🥇 🎯 🎮 🕹️ 🎲 ♟️ 🎸 🥁 🎺 🎨 🎪 🎭 🎤 🎧".split(" "),
 Things:"👑 💎 🗡️ ⚔️ 🛡️ 🏹 🔱 🔑 🔒 💡 🔦 ⏰ 💰 🎁 🎈 🎉 📚 ✏️ 🧲 🧭 🔭 🔬 ⚙️ 🤖".split(" "),
 Faces:"😀 😎 🤩 😂 🥳 😺 🤠 🥸 🤓 😈 👻 💀 🎃 🤡 👾 🦸 🥷 🧙 🧛 🧜".split(" "),
 Symbols:"❤️ 🧡 💛 💚 💙 💜 🖤 🤍 ⭕ ✅ ❌ ❗ ❓ 💯 ♻️ ☮️ ☯️ ♾️ 🔰 🌀".split(" ")};
const EMOJI=Object.values(EMOJI_GROUPS).flat();
const CODE_SHAPES=FLAGCATS.emblem.filter(e=>e!=="none"&&e!=="icon").filter((e,i,a)=>a.indexOf(e)===i);
const SGROUPS=["Shapes",...Object.keys(ICON_GROUPS),"Emoji"];let sgroup=null,egroup="Animals";
const EMBLEMS=CODE_SHAPES;
const SHAPES=["rectangle","swallowtail","pennant","burgee","rounded","triangle_tail","split_tail","nepal","tongue","wave_edge","zigzag_edge","scallop","arrow","oval","shield","heart","star","diamond","hexagon"];
const STRIPEY=["vertical_waves","h_stripes","v_stripes","canton","diag_stripes","hoist_triangle","chevron","center_band","hoist_bar","waves","chevrons","rainbow","fly_triangle"];
const PGROUPS={Stripes:["solid","h_stripes","v_stripes","center_band","pale","thin_stripes","top_bottom_bands","double_band","diag_stripes","waves","vertical_waves","zigzag","pinstripes","barcode","tee","greek","canton","hoist_bar"],
 Crosses:["nordic_cross","cross","swiss","saltire","union","lorraine","framed_cross","saltire_frame","cross_ring","cross_quarters","quartered","four_triangles","pinwheel","pall"],
 Triangles:["diag_band","diag_split","hoist_triangle","fly_triangle","chevron","chevrons","arrowheads","corner_triangles","hourglass","bowtie","big_v","triangle_center","pyramid","serrated","spikes","lightning","steps","bunting","mountains"],
 Shapes:["center_disc","offset_disc","half_circle_hoist","three_discs","target","ring_field","eclipse","big_crescent","big_star","hexagon_center","flower","quarter_circle","rhombus","diamond_frame","nested","bordered","sunburst","rising_sun","rainbow"],
 Patterns:["checkered","harlequin","argyle","polka","star_field","hearts","confetti","honeycomb","scales","brick","gingham","tartan","chevron_rows"],
 Fades:["fade_h","fade_v","fade_diag","fade_radial","glow"]};
let pgroup=null;
function blankFlag(){return{custom:true,seed:"c"+Date.now(),layout:"h_stripes",stripes:3,stripe_pattern:"equal",cols:["#C8102E","#FFFFFF","#0033A0"],emblem:"star5",emoji:"⭐",icon:"lion",arrangement:"single",emblem_count:1,emblem_size:.16,posXY:null,emblem_colour:"auto",
 fimbriation:"none",border:"none",shape:"rectangle",ratio:"2:3",mirror:false,text:"",textPos:"bottom",textColour:"#FFFFFF",country:"My Flag",motto:"",time:"day",wind:"breeze",fabric:"cotton",pole:"steel",finial:"ball",camera:"eye_level",backdrop:"clouds"}}
const fixRatio=e=>{e.ratioV=RATIOS[e.ratio]||2/3;e.colours=e.cols.length;e.custom=true;return e};
let ed=null;try{ed=JSON.parse(localStorage.getItem("ff-make")||"null")}catch(e){}
if(!ed||!ed.cols)ed=blankFlag();fixRatio(ed);
let mine=[];try{mine=JSON.parse(localStorage.getItem("ff-mine")||"[]")}catch(e){}
let undo=[],etab="pattern",slot=0,raf=0;
function pushUndo(){undo.push(JSON.stringify(ed));if(undo.length>60)undo.shift();$("undoBtn").disabled=false}
function edRender(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;fixRatio(ed);present(ed);try{localStorage.setItem("ff-make",JSON.stringify(ed))}catch(e){}})}
function set(patch,{ui=true,undoable=true}={}){if(undoable)pushUndo();Object.assign(ed,patch);edRender();if(ui)renderTab()}
$("undoBtn").onclick=()=>{const u=undo.pop();if(!u)return;ed=JSON.parse(u);$("undoBtn").disabled=!undo.length;edRender();renderTab()};

const tileImg=(spec,w=96)=>drawFlag(fixRatio({...blankFlag(),...spec}),w).toDataURL("image/png");
const cssCol=v=>isMetal(v)?`linear-gradient(135deg,${(METALS[v.slice(6)]||METALS.gold).concat((METALS[v.slice(6)]||METALS.gold)).join(",")})`:v;
const pressed=b=>`aria-pressed="${!!b}"`;
const chipRow=(key,vals,cur,label=nice)=>`<div class="chips">${vals.map(v=>`<button data-set="${key}" data-v="${esc(v)}" ${pressed(String(v)===String(cur))}>${esc(label(v))}</button>`).join("")}</div>`;
const LAYOUT_NAMES={solid:"Plain",h_stripes:"Stripes Across",v_stripes:"Stripes Up and Down",nordic_cross:"Nordic Cross",cross:"Cross",saltire:"X Cross",union:"Union Cross",diag_band:"Diagonal Band",diag_split:"Diagonal Split",hoist_triangle:"Side Triangle",chevron:"Chevron",quartered:"Four Squares",canton:"Corner Box",pall:"Y Shape",serrated:"Zigzag Edge",checkered:"Checkers",sunburst:"Sunburst",hoist_bar:"Side Bar",rhombus:"Diamond Middle",diag_stripes:"Diagonal Stripes",pinwheel:"Pinwheel",nested:"Boxes in Boxes",center_band:"Wide Middle",bordered:"Frame",center_disc:"Big Circle",offset_disc:"Side Circle",target:"Target",ring_field:"Ring",pale:"Side Bands",zigzag:"Zigzag",waves:"Waves",rising_sun:"Rising Sun",four_triangles:"Four Triangles",polka:"Polka Dots",star_field:"Star Field",steps:"Steps",corner_triangles:"Corner Triangles",fly_triangle:"End Triangle",chevrons:"Many Chevrons",greek:"Stripes and Cross",tee:"T Split",harlequin:"Diamonds",lightning:"Lightning Split",rainbow:"Rainbow",mountains:"Mountains",bunting:"Party Flags",tartan:"Tartan",quarter_circle:"Corner Circle",eclipse:"Eclipse",framed_cross:"Framed Cross",thin_stripes:"Thin Stripes",top_bottom_bands:"Top and Bottom",double_band:"Two Bands",vertical_waves:"Up and Down Waves",pinstripes:"Pinstripes",barcode:"Barcode",lorraine:"Double Bar Cross",swiss:"Plus",cross_quarters:"Cross Quarters",saltire_frame:"Framed X",cross_ring:"Cross and Ring",hourglass:"Hourglass",bowtie:"Bow Tie",triangle_center:"Middle Triangle",pyramid:"Pyramid",arrowheads:"Arrows",spikes:"Spikes",big_v:"Big V",half_circle_hoist:"Half Circle",three_discs:"Three Circles",big_crescent:"Big Moon",big_star:"Big Star",hexagon_center:"Hexagon",diamond_frame:"Diamond Frame",flower:"Flower",honeycomb:"Honeycomb",scales:"Fish Scales",brick:"Bricks",gingham:"Gingham",confetti:"Confetti",hearts:"Hearts",chevron_rows:"Zigzag Rows",argyle:"Argyle",fade_h:"Fade Across",fade_v:"Fade Down",fade_diag:"Fade Corner",fade_radial:"Glow Middle",glow:"Glow Corner"};

function renderTab(){
 const b=$("edBody");$("eTabs").querySelectorAll("button").forEach(x=>x.setAttribute("aria-selected",x.dataset.t===etab));
 const c=ed.cols;let h="";
 if(etab==="pattern"){
  if(!pgroup||!PGROUPS[pgroup])pgroup=Object.keys(PGROUPS).find(k=>PGROUPS[k].includes(ed.layout))||"Stripes";
  h=`<div class="chips sc" role="group" aria-label="Pattern groups">${Object.keys(PGROUPS).map(k=>`<button data-pg="${k}" ${pressed(k===pgroup)}>${k}</button>`).join("")}</div><div class="tiles">${PGROUPS[pgroup].map(l=>`<button class="tile" data-set="layout" data-v="${l}" ${pressed(ed.layout===l)} aria-label="${LAYOUT_NAMES[l]}" title="${LAYOUT_NAMES[l]}"><img alt="" src="${tileImg({layout:l,cols:c,stripes:ed.stripes,emblem:"none",stripe_pattern:ed.stripe_pattern},150)}"></button>`).join("")}</div>`;
  if(STRIPEY.includes(ed.layout))h+=`<div class="crow"><span class="stp"><button data-step="stripes" data-d="-1" aria-label="Fewer stripes">−</button><b>${ed.stripes}</b><button data-step="stripes" data-d="1" aria-label="More stripes">+</button></span>${chipRow("stripe_pattern",FLAGCATS.stripe_pattern.filter(x=>x!=="graduated").concat("graduated"),ed.stripe_pattern,v=>({equal:"Even",wide_center:"Wide Middle",alternating:"Two-Colour",graduated:"Growing",thin_edges:"Thin Edges"}[v]))}</div>`;
 }
 else if(etab==="colours"){
  const sl=i=>i==="emb"?(ed.emblem_colour[0]==="#"||isMetal(ed.emblem_colour)?ed.emblem_colour:"auto"):i==="txt"?ed.textColour:c[i];
  const sw=(i,lab,txt)=>{const v=sl(i);return`<span class="slot2"><button class="sw" data-slot="${i}" ${pressed(slot===i)} style="background:${v==="auto"?"conic-gradient(#fff 0 25%,#E8B923 0 50%,#fff 0 75%,#E8B923 0)":cssCol(v)}" aria-label="${lab}">${txt}</button>${lab}</span>`};
  h=`<p class="lbl">1. Tap what to colour &nbsp; 2. Tap a colour</p><div class="slots">${c.map((_,i)=>sw(i,"Colour "+(i+1),i+1)).join("")}
   <span class="slot2"><span class="stp"><button data-cols="-1" aria-label="Fewer colours" ${c.length<=2?"disabled":""}>−</button><button data-cols="1" aria-label="More colours" ${c.length>=5?"disabled":""}>+</button></span>How many</span>
   ${sw("emb","Sticker","")}${sw("txt","Words","Aa")}<span class="slot2"><button class="mini" id="mixCols" style="min-height:42px" aria-label="Mix up the colour order">⇄ Mix</button>Order</span></div>
   <div class="pal">${slot==="emb"?`<button class="sw" data-col="auto" style="background:conic-gradient(#fff 0 25%,#E8B923 0 50%,#fff 0 75%,#E8B923 0);color:#111;text-shadow:none;font-size:11px" aria-label="Automatic">Auto</button>`:""}${SWATCHES.map(s=>`<button class="sw" data-col="${s}" style="background:${s}" aria-label="Colour ${s}"></button>`).join("")}<label class="sw" title="Any colour" aria-label="Pick any colour">+<input type="color" id="anyCol" value="${sl(slot)==="auto"||isMetal(sl(slot))?"#ffffff":sl(slot)}"></label>${Object.keys(METALS).map(m=>`<button class="sw" data-col="metal:${m}" style="background:${cssCol("metal:"+m)};font-size:clamp(9px,1vw,12px);font-weight:700;color:#111;text-shadow:0 1px 0 rgba(255,255,255,.6);line-height:1.05" aria-label="${nice(m)}">${nice(m).replace(" ","<br>")}</button>`).join("")}</div><p class="lbl" style="font-weight:400;margin-top:-4px">The last six are shiny metals: gold, silver, bronze, copper, chrome and rose gold.</p>`;
 }
 else if(etab==="stickers"){
  if(!sgroup)sgroup=ed.emblem==="icon"?(Object.keys(ICON_GROUPS).find(k=>ICON_GROUPS[k].includes(ed.icon))||"Animals"):ed.emblem==="emoji"?"Emoji":"Shapes";
  const sq='class="tile" style="aspect-ratio:1"';
  h=`<div class="chips sc" role="group" aria-label="Sticker groups"><button data-set="emblem" data-v="none" ${pressed(ed.emblem==="none")}>No Sticker</button>${SGROUPS.map(k=>`<button data-sg="${k}" ${pressed(k===sgroup)}>${k}</button>`).join("")}</div>`;
  if(sgroup==="Emoji")h+=`<div class="chips sc">${Object.keys(EMOJI_GROUPS).map(k=>`<button data-eg="${k}" ${pressed(k===egroup)} style="min-height:32px;font-size:13px">${k}</button>`).join("")}</div><div class="tiles">${EMOJI_GROUPS[egroup].map(e=>`<button ${sq} data-emoji="${e}" ${pressed(ed.emblem==="emoji"&&ed.emoji===e)} aria-label="Emoji ${e}"><span class="em">${e}</span></button>`).join("")}</div>`;
  else if(sgroup==="Shapes")h+=`<div class="tiles">${EMBLEMS.map(e=>`<button ${sq} data-set="emblem" data-v="${e}" ${pressed(ed.emblem===e)} aria-label="${nice(e)}" title="${nice(e)}"><img alt="" src="${tileImg({layout:"solid",cols:["#0B1228","#0B1228"],emblem:e,emblem_size:.46,emblem_colour:"#FFFFFF",ratio:"2:3"},110)}" style="height:100%"></button>`).join("")}</div>`;
  else h+=`<div class="tiles">${ICON_GROUPS[sgroup].map(n=>`<button ${sq} data-icon="${n}" ${pressed(ed.emblem==="icon"&&ed.icon===n)} aria-label="${nice(n.replace(/-/g,"_"))}" title="${nice(n.replace(/-/g,"_"))}"><svg viewBox="0 0 512 512" style="width:78%;height:78%"><path fill="#fff" d="${ICONS[n]}"/></svg></button>`).join("")}</div>`;
  if(ed.emblem!=="none")h+=`<div class="opts" style="gap:6px 10px"><label class="opt">Size<input type="range" id="emSize" min=".04" max=".45" step=".01" value="${ed.emblem_size}"></label>
   <span class="opt">How Many<span class="stp"><button data-step="emblem_count" data-d="-1" aria-label="Fewer">−</button><b>${ed.emblem_count}</b><button data-step="emblem_count" data-d="1" aria-label="More">+</button></span></span>
   <button class="mini" id="centerEm">Centre It</button></div>
   ${ed.emblem_count>1?chipRow("arrangement",["row","column","arc","ring","grid","scatter"],ed.arrangement,v=>({row:"In a Row",column:"Up and Down",arc:"Rainbow Arc",ring:"Circle",grid:"Grid",scatter:"Scattered"}[v])):""}
`;
 }
 else if(etab==="words"){
  h=`<label class="lbl" for="wName">Country name</label><div class="trow"><input class="txt" id="wName" maxlength="40" value="${esc(ed.country)}"><button class="mini" id="rName" aria-label="Random name">🎲</button></div>
   <label class="lbl" for="wMotto">Motto</label><div class="trow"><input class="txt" id="wMotto" maxlength="44" value="${esc(ed.motto)}" placeholder="Like: Courage Above All"><button class="mini" id="rMotto" aria-label="Random motto">🎲</button></div>
   <label class="lbl" for="wText">Words on the flag</label><input class="txt" id="wText" maxlength="24" value="${esc(ed.text)}" placeholder="Type to write on the flag">
   ${ed.text?chipRow("textPos",["top","middle","bottom"],ed.textPos):""}`;
 }
 else if(etab==="shape"){
  h=`<div class="tiles">${SHAPES.map(s=>`<button class="tile" data-set="shape" data-v="${s}" ${pressed(ed.shape===s)} aria-label="${nice(s)}" title="${nice(s)}"><img alt="" src="${tileImg({layout:"solid",cols:[c[0],c[0]],emblem:"none",shape:s,ratio:"2:3"},150)}"></button>`).join("")}</div>
   <div class="crow"><p class="lbl">Length</p>${chipRow("ratio",Object.keys(RATIOS),ed.ratio,v=>({"2:3":"Normal","5:8":"Long","3:5":"Longer","10:19":"Extra","1:2":"Super","2:5":"Mega"}[v]))}</div>
   <div class="crow"><p class="lbl">Outlines</p>${chipRow("fimbriation",["none","white","black","gold"],ed.fimbriation)}</div>
   <div class="crow"><p class="lbl">Border</p>${chipRow("border",["none","thin","thick","dashed"],ed.border)}</div>
   <div class="crow"><p class="lbl">Flip</p><div class="chips"><button id="flipBtn" ${pressed(ed.mirror)}>⇄ Flip Pattern</button></div></div>`;
 }
 else if(etab==="scene"){
  h=`<div class="grid">${TABS.scene.map(k=>`<label class="cat"><span class="lb"><span>${LABELS[k]}</span></span><select class="sel" data-sel="${k}">${SCENECATS[k].map(o=>`<option value="${o}"${ed[k]===o?" selected":""}>${nice(o)}</option>`).join("")}</select></label>`).join("")}</div>`;
 }
 else if(etab==="mine"){
  h=`<div class="opts"><button class="btn" id="keep2" style="min-height:44px">★ Keep This Flag</button><button class="btn" id="blankBtn" style="min-height:44px">New Blank Flag</button></div>
   ${mine.length?`<p class="lbl">Your kept flags — tap one to open it</p><div class="mine">${mine.map((m,i)=>`<div class="k"><button class="tile" data-mine="${i}" aria-label="Open ${esc(m.spec.country)}"><img alt="" src="${m.th}"></button><button class="del" data-del="${i}" aria-label="Remove ${esc(m.spec.country)}">✕</button></div>`).join("")}</div>`:`<p class="empty">Tap ★ Keep to save the flag you are making here, then start a new one.</p>`}`;
 }
 b.innerHTML=h;b.scrollTop=0;wireTab(b);fitEditor();updateHint()}
// make the main grid of the open tab as big as the free space allows
function fitEditor(){const b=$("edBody");if(!b||$("editor").hidden)return;const g=b.querySelector(".tiles,.pal,.mine");if(!g)return;
 const items=[...g.children],n=items.length;if(!n)return;g.style.gridTemplateColumns="";
 const gap=parseFloat(getComputedStyle(g).rowGap)||6,W=g.clientWidth,first=items[0].querySelector(".tile")||items[0];
 const aspect=g.classList.contains("pal")?1:(getComputedStyle(first).aspectRatio==="1 / 1"||first.style.aspectRatio==="1"?1:1.5);
 let others=0;[...b.children].forEach(c=>{if(c!==g)others+=c.offsetHeight});const avail=b.clientHeight-others-gap*(b.children.length-1)-2;
 const maxW=g.classList.contains("pal")?76:aspect===1?84:150;
 let start=0;for(let c=2;c<=16;c++){const w=(W-gap*(c-1))/c;if(w>maxW)continue;const h=w/aspect,rows=Math.ceil(n/c);if(rows*h+(rows-1)*gap<=avail){start=c;break}}
 if(!start)start=Math.max(2,Math.floor((W+gap)/(48+gap)));
 // check the real layout and add columns until nothing spills over
 for(let c=start;c<=18;c++){g.style.gridTemplateColumns=`repeat(${c},minmax(0,1fr))`;if(b.scrollHeight<=b.clientHeight+1)return}}
new ResizeObserver(()=>fitEditor()).observe($("edBody"));

function wireTab(b){
 b.querySelectorAll("[data-set]").forEach(x=>x.onclick=()=>{const k=x.dataset.set;let v=x.dataset.v;if(v==="true"||v==="false")v=v==="true";
  const p={[k]:v};if(k==="emblem"){if(v!=="none"&&ed.emblem==="none")p.posXY=null;if(v!=="none"&&view==="3d")setView("flat")}set(p)});
 b.querySelectorAll("[data-pg]").forEach(x=>x.onclick=()=>{pgroup=x.dataset.pg;renderTab()});
 b.querySelectorAll("[data-step]").forEach(x=>x.onclick=()=>{const k=x.dataset.step,d=+x.dataset.d,lim={stripes:[2,13],emblem_count:[1,13]}[k];const v=Math.max(lim[0],Math.min(lim[1],ed[k]+d));
  const p={[k]:v};if(k==="emblem_count")p.arrangement=v===1?"single":(ed.arrangement==="single"?"row":ed.arrangement);set(p)});
 b.querySelectorAll("[data-slot]").forEach(x=>x.onclick=()=>{const v=x.dataset.slot;slot=isNaN(v)?v:+v;renderTab()});
 b.querySelectorAll("[data-cols]").forEach(x=>x.onclick=()=>{const c=ed.cols.slice();if(+x.dataset.cols>0)c.push(SWATCHES.find(s=>!c.includes(s)));else c.pop();if(typeof slot==="number"&&slot>=c.length)slot=c.length-1;set({cols:c})});
 const setCol=v=>{if(slot==="emb")set({emblem_colour:v});else if(slot==="txt")set({textColour:v==="auto"?"#FFFFFF":v});else{const c=ed.cols.slice();c[slot]=v;set({cols:c})}};
 b.querySelectorAll("[data-col]").forEach(x=>x.onclick=()=>setCol(x.dataset.col));
 const any=b.querySelector("#anyCol");if(any){any.oninput=()=>{const v=any.value.toUpperCase();if(slot==="emb")ed.emblem_colour=v;else if(slot==="txt")ed.textColour=v;else ed.cols[slot]=v;edRender()};any.onchange=()=>{pushUndo();renderTab()}}
 const on=(id,f)=>{const e=b.querySelector("#"+id);if(e)e.onclick=f};
 on("mixCols",()=>{const c=ed.cols.slice();c.push(c.shift());set({cols:c})});
 b.querySelectorAll("[data-sg]").forEach(x=>x.onclick=()=>{sgroup=x.dataset.sg;renderTab()});
 b.querySelectorAll("[data-eg]").forEach(x=>x.onclick=()=>{egroup=x.dataset.eg;renderTab()});
 const pickSticker=p=>{if(ed.emblem==="none")p.posXY=null;if(view==="3d"&&has3D)setView("flat");set(p)};
 b.querySelectorAll("[data-icon]").forEach(x=>x.onclick=()=>pickSticker({emblem:"icon",icon:x.dataset.icon}));
 b.querySelectorAll("[data-emoji]").forEach(x=>x.onclick=()=>pickSticker({emblem:"emoji",emoji:x.dataset.emoji}));
 const sz=b.querySelector("#emSize");if(sz){sz.onpointerdown=()=>pushUndo();sz.oninput=()=>{ed.emblem_size=+sz.value;edRender()}}
 on("centerEm",()=>set({posXY:[.5,.5]}));
 on("flipBtn",()=>set({mirror:!ed.mirror}));
 const txt=(id,k)=>{const e=b.querySelector("#"+id);if(!e)return;e.onfocus=()=>pushUndo();e.oninput=()=>{ed[k]=e.value;edRender();if(k==="text"&&(!!e.value)!==(!!b.querySelector('[data-set="textPos"]'))){const pos=e.selectionStart;renderTab();const n=$("wText");n.focus();n.setSelectionRange(pos,pos)}}};
 txt("wName","country");txt("wMotto","motto");txt("wText","text");
 on("rName",()=>{const r=randSpec(newSeed());set({country:r.country})});on("rMotto",()=>{const r=randSpec(newSeed());set({motto:r.motto})});
 b.querySelectorAll("[data-sel]").forEach(x=>x.onchange=()=>set({[x.dataset.sel]:x.value}));
 on("keep2",keep);on("blankBtn",()=>{pushUndo();ed=fixRatio(blankFlag());slot=0;edRender();renderTab()});
 b.querySelectorAll("[data-mine]").forEach(x=>x.onclick=()=>{pushUndo();ed=fixRatio(JSON.parse(JSON.stringify(mine[+x.dataset.mine].spec)));edRender();etab="pattern";renderTab()});
 b.querySelectorAll("[data-del]").forEach(x=>{let armed=0;x.onclick=()=>{if(!armed){armed=1;x.textContent="?";x.setAttribute("aria-label","Tap again to remove");setTimeout(()=>{armed=0;x.textContent="✕"},2500);return}
  mine.splice(+x.dataset.del,1);saveMine();renderTab()}});
}
function saveMine(){try{localStorage.setItem("ff-mine",JSON.stringify(mine))}catch(e){}}
function keep(){const spec=JSON.parse(JSON.stringify(ed)),th=drawFlag(fixRatio({...ed}),140).toDataURL("image/png");const i=mine.findIndex(m=>m.spec.seed===ed.seed);
 if(i>=0)mine[i]={spec,th};else mine.unshift({spec,th});mine=mine.slice(0,40);saveMine();
 const k=$("keepBtn");k.textContent="★ Kept!";setTimeout(()=>k.textContent="★ Keep",1400);if(etab==="mine")renderTab()}
$("keepBtn").onclick=keep;
$("eTabs").querySelectorAll("button").forEach(x=>x.onclick=()=>{etab=x.dataset.t;sgroup=null;if(etab==="stickers"&&ed.emblem!=="none"&&has3D&&view==="3d")setView("flat");renderTab()});

// surprise: re-roll only what the open tab controls
$("surpriseBtn").onclick=()=>{const r=randSpec(newSeed()),R=x=>x[Math.floor(Math.random()*x.length)];
 const p={pattern:{layout:r.layout,stripes:r.stripes,stripe_pattern:r.stripe_pattern},
  colours:{cols:r.cols},
  stickers:{emblem:R(["emoji","icon","icon","icon",R(EMBLEMS)]),emoji:R(EMOJI),icon:R(ICON_NAMES),emblem_count:r.arrangement==="single"?1:r.emblem_count,arrangement:r.arrangement,emblem_size:+(Math.random()*.2+.1).toFixed(2),posXY:null},
  words:{country:r.country,motto:r.motto},
  shape:{shape:R(SHAPES),ratio:R(Object.keys(RATIOS)),fimbriation:r.fimbriation,border:r.border},
  scene:pick(r,Object.keys(SCENECATS))}[etab]||{...pick(r,["layout","stripes","stripe_pattern","emblem","arrangement","emblem_count","fimbriation","border","shape","ratio","country","motto"]),cols:r.cols,posXY:null,emblem_size:.16,seed:"c"+Date.now()};
 if(p.emblem_count===1)p.arrangement="single";set(p)};

// drag the sticker on the flat flag
function flagPoint(e){const r=flatCv.getBoundingClientRect(),cs=getComputedStyle(flatCv),pl=parseFloat(cs.paddingLeft),pt=parseFloat(cs.paddingTop);
 const cw=r.width-pl*2,ch=r.height-pt*2,sc=Math.min(cw/flatCv.width,ch/flatCv.height),dw=flatCv.width*sc,dh=flatCv.height*sc;
 return[(e.clientX-r.left-pl-(cw-dw)/2)/dw,(e.clientY-r.top-pt-(ch-dh)/2)/dh]}
let edDrag=false;
flatCv.addEventListener("pointerdown",e=>{if(mode!=="make"||ed.emblem==="none")return;e.preventDefault();pushUndo();edDrag=true;flatCv.setPointerCapture(e.pointerId);moveSticker(e);if(etab!=="stickers"){etab="stickers";renderTab()}});
flatCv.addEventListener("pointermove",e=>{if(edDrag)moveSticker(e)});
flatCv.addEventListener("pointerup",()=>{edDrag=false;try{localStorage.setItem("ff-make",JSON.stringify(ed))}catch(e){}});
function moveSticker(e){let [x,y]=flagPoint(e);x=Math.max(0,Math.min(1,x));y=Math.max(0,Math.min(1,y));if(Math.abs(x-.5)<.025)x=.5;if(Math.abs(y-.5)<.03)y=.5;ed.posXY=[+x.toFixed(3),+y.toFixed(3)];edRender()}

// ---------- modes ----------
function setMode(m){mode=m;app.classList.toggle("making",m==="make");$("mRandom").setAttribute("aria-selected",m==="random");$("mMake").setAttribute("aria-selected",m==="make");
 $("editor").hidden=m!=="make";$("actM").hidden=m!=="make";$("actR").hidden=m==="make";openDials(false);
 if(m==="make"){renderTab();edRender();$("seedTxt").textContent="Your Flag"}else{if(state)present(state,state.world?worldCanvas:undefined);$("seedTxt").textContent=state&&!state.world?"Flag #"+state.seed:""}
 resize();updateHint()}
$("mRandom").onclick=()=>setMode("random");$("mMake").onclick=()=>setMode("make");

// ---------- saving ----------
let lastUrl=null,shKind="flat";
function showBlob(blob,name){if(lastUrl)URL.revokeObjectURL(lastUrl);const url=lastUrl=URL.createObjectURL(blob);$("sheetImg").src=url;$("sheetDl").href=url;$("sheetDl").download=name}
const fname=x=>(shown&&shown.country||"Flag").replace(/[^A-Za-z0-9 ]/g,"").trim()+x;
function flatBlob(cb){if(shown.world){const im=worldImg;const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext("2d").drawImage(im,0,0);c.toBlob(cb,"image/png")}else drawFlag(shown,2400).toBlob(cb,"image/png")}
function shot3d(cb){if(!renderer)return;const pv=view;if(view!=="3d")setView("3d");const pr=renderer.getPixelRatio();renderer.setPixelRatio(Math.min(3,pr*1.6));renderer.setSize(stage.clientWidth,stage.clientHeight,false);
 animateCloth((performance.now()-t0)/1000*(reduce?.25:1));placeCam();renderer.render(scene,camera);c3d.toBlob(b=>{renderer.setPixelRatio(pr);resize();if(pv!==view)setView(pv);cb(b)},"image/png")}
function openSave(){$("sheetDl").style.cssText="";$("shTitle").textContent="Save Your Flag";$("shKind").hidden=false;$("sheetTip").hidden=false;$("flyBtn")&&$("flyBtn").remove();setKind(shKind);$("sheet").hidden=false;$("sheetClose").focus()}
function setKind(k){shKind=k;$("shKind").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.k===k));if(k==="3d"&&has3D)shot3d(b=>showBlob(b,fname(" 3D.png")));else flatBlob(b=>showBlob(b,fname(".png")))}
$("shKind").querySelectorAll("button").forEach(b=>b.onclick=()=>setKind(b.dataset.k));
if(!has3D)$("shKind").querySelector('[data-k="3d"]').hidden=true;
$("saveR").onclick=openSave;$("saveM").onclick=openSave;
$("sheetClose").onclick=()=>{$("sheet").hidden=true};$("sheet").onclick=e=>{if(e.target.id==="sheet")$("sheet").hidden=true};
addEventListener("keydown",e=>{if(e.key==="Escape"){if(!$("sheet").hidden)$("sheet").hidden=true;else $("gal").hidden=true}});

// ---------- galleries ----------
const REGIONS=["All","Africa","Americas","Asia","Europe","Oceania","Canada","USA"];
let worldCanvas=null,gtab="world",greg="All",gq="",gpage=0,perPage=12,worldImg=null;
$("gRegions").innerHTML=REGIONS.map(r=>`<button data-r="${r}" aria-pressed="${r==="All"}">${r==="Canada"?"Canada Provinces":r==="USA"?"US States":r}</button>`).join("");
$("gRegions").querySelectorAll("button").forEach(b=>b.onclick=()=>{greg=b.dataset.r;gpage=0;$("gRegions").querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderGal()});
$("gSearch").oninput=()=>{gq=$("gSearch").value.trim().toLowerCase();gpage=0;renderGal()};
$("gTabs").querySelectorAll("button").forEach(b=>b.onclick=()=>{gtab=b.dataset.t;$("gTabs").querySelectorAll("button").forEach(x=>x.setAttribute("aria-selected",x===b));renderGal()});
const worldList=()=>WORLD.filter(w=>(greg==="All"?!["Canada","USA"].includes(w.r)||gq:w.r===greg)&&(!gq||w.n.toLowerCase().includes(gq)||(w.cap||"").toLowerCase().includes(gq))).sort((a,b)=>a.n.localeCompare(b.n));
function renderGal(){
 const g=$("wGrid"),blender=gtab==="blender";$("gTools").hidden=blender;$("gPager").hidden=blender;$("gPager").nextElementSibling.hidden=blender;g.classList.toggle("bg",blender);g.style.cssText="";
 if(blender){g.innerHTML=[5000,5001,5002,5003,5004,5005,5006,5007,5008,5009].map(n=>`<button data-b="flag_${n}" aria-label="Open Blender render"><img loading="lazy" alt="Blender render of a random flag" src="gallery/flag_${n}.jpg"></button>`).join("");
  g.querySelectorAll("button").forEach(b=>b.onclick=async()=>{try{const r=await fetch("gallery/"+b.dataset.b+".jpg");$("shTitle").textContent="Blender Render";$("sheetDl").style.cssText="";$("shKind").hidden=true;$("sheetTip").hidden=false;$("flyBtn")&&$("flyBtn").remove();showBlob(await r.blob(),b.dataset.b+".jpg");$("sheet").hidden=false}catch(e){}});return}
 // fit as many cards as the space allows, no scrolling
 const W=g.clientWidth,H=g.clientHeight,cols=Math.max(2,Math.floor((W+8)/(W<500?110:140))),cardH=W<500?92:108,rows=Math.max(1,Math.floor((H+8)/(cardH+8)));
 perPage=cols*rows;g.style.gridTemplateColumns=`repeat(${cols},minmax(0,1fr))`;g.style.gridAutoRows=cardH+"px";g.style.setProperty("--fh",(cardH-34)+"px");
 const L=worldList(),pages=Math.max(1,Math.ceil(L.length/perPage));gpage=Math.min(gpage,pages-1);
 g.innerHTML=L.slice(gpage*perPage,(gpage+1)*perPage).map(w=>`<button data-w="${w.c}" aria-label="${esc(w.n)}"><img alt="" loading="lazy" src="world/${w.c}_t.webp"><span>${esc(w.n)}</span></button>`).join("")||`<p class="empty">No flags match “${esc(gq)}”.</p>`;
 $("gPage").textContent=`${gpage+1} of ${pages}`;$("gPrev").disabled=gpage===0;$("gNext").disabled=gpage>=pages-1;
 g.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>openWorld(b.dataset.w))}
$("gPrev").onclick=()=>{gpage--;renderGal()};$("gNext").onclick=()=>{gpage++;renderGal()};
new ResizeObserver(()=>{if(!$("gal").hidden&&gtab==="world")renderGal()}).observe($("wGrid"));
$("galBtn").onclick=()=>{$("gal").hidden=false;renderGal();$("galClose").focus()};$("galClose").onclick=()=>{$("gal").hidden=true};
function openWorld(code){const w=WORLD.find(x=>x.c===code);$("shTitle").textContent=w.n;$("shKind").hidden=true;$("sheetTip").hidden=true;
 const im=new Image();im.onload=()=>{const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext("2d").drawImage(im,0,0);c.toBlob(b=>showBlob(b,w.n.replace(/[^A-Za-z0-9 ]/g,"")+".png"),"image/png")};im.src="world/"+code+".webp";
 let fly=$("flyBtn");if(!fly){fly=document.createElement("button");fly.className="btn";fly.id="flyBtn";$("shRow").prepend(fly)}
 fly.textContent="Fly It in 3D";fly.style.cssText="background:var(--gold);color:#1a1300;border-color:var(--gold)";
 $("sheetDl").style.cssText="background:var(--panel);color:var(--ink);border-color:var(--line)";
 fly.onclick=()=>flyWorld(w);$("sheet").hidden=false;fly.focus()}
function flyWorld(w){const im=new Image();im.onload=()=>{worldImg=im;const c=worldCanvas=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext("2d").drawImage(im,0,0);
  const base=state&&!state.world?state:randSpec(newSeed(),fixed);
  state={world:w.c,seed:"w"+w.c,country:w.n,motto:w.cap?"Capital: "+w.cap:(w.r==="Canada"?"Canada":w.r==="USA"?"United States":w.r),ratioV:c.height/c.width,shape:"rectangle",...pick(base,Object.keys(SCENECATS))};
  $("sheet").hidden=true;$("gal").hidden=true;if(mode!=="random")setMode("random");present(state,c);$("seedTxt").textContent="";$("editThis").disabled=true;if(has3D)setView("3d");renderHist()};im.src="world/"+w.c+".webp"}

// ---------- start ----------
const hs=/^#(\d{3,9})$/.exec(location.hash);
setView(view);buildDials();
showRandom(hs?+hs[1]:newSeed());
window.__ff={randSpec,drawFlag,showRandom,get state(){return state},fixed,get dyn(){return dyn},fitCam,get ed(){return ed},setMode,set,get orbit(){return orbit}};
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(mode==="make")edRender();else if(state&&!state.world)present(state)});

addEventListener("scroll",()=>{if(scrollX||scrollY)scrollTo(0,0)});
