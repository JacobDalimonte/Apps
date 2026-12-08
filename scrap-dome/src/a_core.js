import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import './w3.js';
const W3 = window.W3; window.__sdOK = 1;
const $ = i => document.getElementById(i), M = Math, TAU = M.PI * 2, GRAV = 9.81;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = (a = 1, b) => b === undefined ? M.random() * a : a + M.random() * (b - a), pick = a => a[M.random() * a.length | 0];
const fmt = n => (n < 0 ? '-$' : '$') + M.round(M.abs(n)).toLocaleString('en-CA');
const angN = a => { while (a > M.PI) a -= TAU; while (a < -M.PI) a += TAU; return a };
const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

// ================= DATA (the Wreck Rally roster, now in full 3D) =================
const CARS = [
 {name:'Rustbucket',price:0,spd:330,acc:260,grip:7,hp:100,col:'#d42a1e',stripe:0,blurb:'It runs. Mostly.'},
 {name:'Gnat',price:2000,spd:350,acc:330,grip:8.4,hp:80,col:'#e3261b',stripe:0,blurb:'Tiny, twitchy and made of tin.'},
 {name:'Scoop',price:3500,spd:350,acc:280,grip:7.1,hp:195,col:'#f4c6d8',stripe:0,blurb:'Plays one song. It does not know any other songs.'},
 {name:'Stinger',price:4000,spd:375,acc:300,grip:7.6,hp:125,col:'#e3261b',stripe:'#fff',blurb:'Quick, light and angry.'},
 {name:'Soccer Mom',price:5000,spd:365,acc:285,grip:7.2,hp:205,col:'#7aa0c8',stripe:0,blurb:'Nine cup holders. She does not trust any of the brakes.'},
 {name:'Cabbie',price:6500,spd:385,acc:310,grip:7.8,hp:150,col:'#ffd23f',stripe:'#16181b',blurb:'The meter is running. The meter is always running.'},
 {name:'Brick',price:7000,spd:360,acc:280,grip:7,hp:230,col:'#c41c12',stripe:0,blurb:'A delivery van with a grudge.'},
 {name:'Mule',price:9000,spd:385,acc:305,grip:7.3,hp:215,col:'#c48a2a',stripe:0,blurb:'Hauls hay. Hauls cars. Mostly hauls.'},
 {name:'Hook',off:1,price:11000,spd:395,acc:315,grip:7.4,hp:225,col:'#ffb020',stripe:'#16181b',blurb:'Tows anything. Has towed itself twice.'},
 {name:'Bulldog',price:12000,spd:405,acc:330,grip:7.4,hp:185,col:'#c41c12',stripe:0,blurb:'A truck that hits like a wall.'},
 {name:'Dune Bug',price:14000,spd:420,acc:400,grip:8.2,hp:130,col:'#ff7a1a',stripe:'#fff',blurb:'Mostly roll cage. Some car.'},
 {name:'Switchblade',price:16000,spd:425,acc:375,grip:8.4,hp:140,col:'#e8e8e8',stripe:'#111',blurb:'Folds into corners like it owes them money.'},
 {name:'Rattler',price:20000,spd:440,acc:400,grip:7.6,hp:165,col:'#d42a1e',stripe:'#fff',blurb:'All engine, no manners.'},
 {name:'Hearse',price:25000,spd:430,acc:345,grip:7.9,hp:235,col:'#1a1a1e',stripe:0,blurb:'There is somebody in the back. Do not look in the back.'},
 {name:'Fang',price:30000,spd:455,acc:385,grip:8.6,hp:155,col:'#f0301f',stripe:'#111',blurb:'Low, sharp and very fast.'},
 {name:'Whiplash',off:1,price:38000,spd:455,acc:370,grip:8.6,hp:190,col:'#f2f2f2',stripe:'#e3261b',blurb:'A rally coupe with a wing the size of a door. Corners sideways, on purpose.'},
 {name:'Deuce',off:1,price:45000,spd:470,acc:395,grip:8,hp:260,col:'#7a1424',stripe:0,blurb:'A 1930s hot rod with the engine on the outside. Loud, heavy and very proud of itself.'},
 {name:'Garbage King',price:52000,spd:425,acc:330,grip:7.6,hp:390,col:'#3f7a4a',stripe:0,blurb:'Tuesday is his day. Every day is Tuesday.'},
 {name:'Blackjack',off:1,price:60000,spd:500,acc:430,grip:9,hp:210,col:'#16181b',stripe:'#e3261b',blurb:'A black race roadster. Low, mean and always one car length ahead.'},
 {name:'Hellfire',price:70000,spd:510,acc:435,grip:9.2,hp:200,col:'#b3120a',stripe:'#ffb020',blurb:'The fastest thing on four wheels.'},
 {name:'Voidrunner',price:120000,spd:560,acc:470,grip:9.7,hp:225,col:'#5b2bd8',stripe:'#2fe0ff',blurb:'Nobody built it. It was just in the garage one day.'},
 {name:'Comet',price:160000,spd:585,acc:485,grip:9.9,hp:235,col:'#f2f2f2',stripe:'#2f7ff0',blurb:'It has been to space. It will not talk about it.'},
 {name:'Warhorse',price:185000,spd:520,acc:430,grip:8.6,hp:440,col:'#4a5a3a',stripe:0,blurb:'A tank that took a driving course and failed it on purpose.'},
 {name:'Rocket Sled',price:220000,spd:630,acc:500,grip:9.4,hp:210,col:'#e3261b',stripe:'#ffd23f',blurb:'Steering was added later. Reluctantly.'},
 {name:'Phantom',price:260000,spd:610,acc:520,grip:10.2,hp:260,col:'#19c7d4',stripe:'#16181b',blurb:'Nobody has seen it park. Nobody has seen it leave.'},
 {name:"Pipsqueak",price:1500,spd:340,acc:345,grip:8.6,hp:70,col:'#2f7ff0',stripe:"#ffffff",blurb:"Small enough to park in a shopping cart."},
 {name:"Hatchet",price:3000,spd:360,acc:320,grip:8.2,hp:110,col:'#1fae5b',stripe:0,blurb:"A school-run hatchback with a hidden mean streak."},
 {name:"Landlord",price:5500,spd:370,acc:280,grip:7.2,hp:210,col:'#6b4a2e',stripe:0,blurb:"Raises the rent every lap."},
 {name:"Carpool",price:6000,spd:370,acc:290,grip:7.4,hp:190,col:'#b8bec6',stripe:0,blurb:"Seven seats, seven opinions, one driver."},
 {name:"Goat",price:8000,spd:375,acc:290,grip:7.6,hp:220,col:'#9aa06a',stripe:0,blurb:"Climbs anything. Eats anything."},
 {name:"Nomad",price:10000,spd:380,acc:285,grip:7.1,hp:250,col:'#e8dcc0',stripe:"#e3261b",blurb:"Lives in the arena now. Has a little stove."},
 {name:"Mullet",price:11000,spd:400,acc:320,grip:7.5,hp:230,col:'#7a1424',stripe:"#ffd23f",blurb:"Business in the front. Party in the back."},
 {name:"Boulder",price:13000,spd:390,acc:300,grip:7.8,hp:260,col:'#d98a2b',stripe:0,blurb:"Goes anywhere, slowly. Then through it."},
 {name:"Neon",price:15000,spd:430,acc:370,grip:8.3,hp:140,col:'#ffe600',stripe:"#16181b",blurb:"More underglow than engine."},
 {name:"Popup",price:16000,spd:430,acc:380,grip:8.8,hp:120,col:'#e3261b',stripe:0,blurb:"Blinks its headlights at you. Then wrecks you."},
 {name:"Boss",price:18000,spd:425,acc:340,grip:7.9,hp:200,col:'#141418',stripe:0,blurb:"Never drives. Always arrives."},
 {name:"Zipper",price:21000,spd:445,acc:400,grip:9.0,hp:125,col:'#ff7a1a',stripe:"#16181b",blurb:"Top down, foot down."},
 {name:"Wedge",price:22000,spd:445,acc:380,grip:8.5,hp:150,col:'#c8102e',stripe:0,blurb:"Shaped like the thing you hold a door open with."},
 {name:"Stallion",price:24000,spd:450,acc:370,grip:7.9,hp:190,col:'#1e4fa0',stripe:"#ffffff",blurb:"Big V8, no brakes worth mentioning."},
 {name:"Pest Control",price:28000,spd:455,acc:380,grip:8.2,hp:180,col:'#2b2b2b',stripe:0,blurb:"Your car has bugs. It is here to help."},
 {name:"Jukebox",price:32000,spd:455,acc:360,grip:8.4,hp:175,col:'#5ec9c0',stripe:"#ffffff",blurb:"Plays the oldies. Loudly."},
 {name:"Rooster",price:35000,spd:470,acc:410,grip:8.9,hp:170,col:'#f4f4f4',stripe:"#e3261b",blurb:"Twin turbos. Crows at sunrise."},
 {name:"Juggernaut",price:45000,spd:430,acc:330,grip:7.6,hp:300,col:'#b3120a',stripe:0,blurb:"Lifted, loud and a little too tall."},
 {name:"Deadlift",price:48000,spd:420,acc:320,grip:7.2,hp:380,col:'#2f5aa8',stripe:0,blurb:"Hauls steel. Now it throws it."},
 {name:"Wrecker",price:55000,spd:425,acc:325,grip:7.3,hp:400,col:'#ffb020',stripe:"#16181b",blurb:"Your car is being repossessed. Right now."},
 {name:"Scalpel",price:65000,spd:500,acc:440,grip:9.3,hp:180,col:'#ffd23f',stripe:"#16181b",blurb:"Light, precise and cuts clean through traffic."},
 {name:"Guillotine",price:80000,spd:515,acc:445,grip:9.2,hp:190,col:'#e8e8e8',stripe:"#e3261b",blurb:"A seventies wedge with an edge."},
 {name:"Stopwatch",price:140000,spd:575,acc:480,grip:10.0,hp:200,col:'#16181b',stripe:0,blurb:"Built for twenty-four hours. Needs about twenty-four seconds."},
 {name:"Vault",price:200000,spd:500,acc:400,grip:8.4,hp:480,col:'#56664a',stripe:"#ffd23f",blurb:"Armoured cash truck. The cash is gone. The armour is not."}];
// cars that are retired keep their slot so saves line up, but never show up anywhere
const IDS = CARS.map((_, i) => i).filter(i => !CARS[i].off).sort((a, b) => CARS[a].price - CARS[b].price);   // garage order: cheapest first
const CM = CARS.map(c => M.max(1, M.sqrt(c.price / 2000) * .9));
const CLASS = i => { const p = CARS[i].price; return p < 5000 ? 'D' : p < 15000 ? 'C' : p < 40000 ? 'B' : p < 100000 ? 'A' : 'S' };
// one gun for everyone: twin Gatlings on the hood. Bright, loud, never overheats
const GUNS = [{k:'gat',n:'Twin Gatling',d:'Two spinning Gatlings on the hood.',p:0,rate:.065,dmg:.62,sp:150,spread:.022,col:'#ffd040',spin:1}];
// every car has its own secondary fire: [mechanic, name, what it does, recharge seconds, colour, short label]
const SPC = {
 Rustbucket:['oil','Slick Trick','Dumps a wide oil slick. Anyone behind you spins out.',9,'#c9a27a','Slick'],
 Gnat:['blink','Blink','Teleports 18 metres ahead, wrecking anything in between.',8,'#ff4a3a','Blink'],
 Scoop:['freeze','Brain Freeze','Sprays a freezing cone. Frozen cars crawl and slide.',10,'#9fe8ff','Freeze'],
 Stinger:['hornet','Hornet Nest','Six straight rockets in a wide fan.',9,'#ff7a1a','Hornets'],
 'Soccer Mom':['cluster','Snack Attack','Lobs a snack bag that bursts into six bomblets.',11,'#ffd23f','Snacks'],
 Cabbie:['sticky','Meter Bomb','Sticks a bomb on the car ahead. The meter runs out fast.',10,'#ffd23f','Meter'],
 Brick:['crate','Special Delivery','Fires a steel crate that flattens whatever it hits.',9,'#e0a050','Delivery'],
 Mule:['buck','Buck Kick','A rear blast that throws anything behind you.',8,'#ffb020','Kick'],
 Hook:['tow','Tow Line','Harpoons the car ahead and yanks it into your bumper.',9,'#e8eef4','Tow'],
 Bulldog:['ram','Battering Ram','Four seconds of armour and boost. Rams hit three times harder.',12,'#ff4a3a','Ram'],
 'Dune Bug':['sand','Sand Storm','A dust storm: nobody can lock on, and you get a full boost.',12,'#e0b070','Storm'],
 Switchblade:['spin','Blade Spin','Spins on the spot with blades out. Shreds anything close.',9,'#f2f2f2','Spin'],
 Rattler:['venom','Venom Spit','Three acid globs that leave burning green pools.',10,'#7dff3a','Venom'],
 Hearse:['ghost','Last Rites','Turns into a ghost for three seconds, then lets out a wailing blast.',13,'#b08cff','Ghost'],
 Fang:['rail','Rail Spike','One huge bolt through every car in a line.',10,'#9fe8ff','Rail'],
 Whiplash:['fireworks','Afterparty','Eight homing fireworks in every colour.',12,'#ff5ad0','Fireworks'],
 Deuce:['shock','Ground Pound','Revs the big engine and slams the ground. Everything close gets thrown.',10,'#ffd23f','Pound'],
 'Garbage King':['trash','Trash Day','Dumps five trash bombs behind you.',11,'#9ac84a','Trash'],
 Blackjack:['honk','Blackout','A sonic blast that blows cars out of your way.',9,'#ff3b4a','Sonic'],
 Hellfire:['hellmouth','Hellmouth','Three seconds of roaring flamethrower.',11,'#ff6a1a','Flames'],
 Voidrunner:['tesla','Chain Lightning','Lightning that jumps between up to four cars.',10,'#8a7aff','Zap'],
 Comet:['orbital','Orbital Strike','Marks a target. A beam from space lands a second later.',13,'#2fd0ff','Orbital'],
 Warhorse:['artillery','Artillery','Four mortar shells on whoever you are locked onto.',12,'#e0c060','Artillery'],
 'Rocket Sled':['burner','Afterburner','A monster boost that leaves a river of fire.',11,'#ff8a2a','Burner'],
 Phantom:['hole','Event Horizon','Drops a black hole that drags cars in, then implodes.',14,'#c04bff','Void'],
 "Pipsqueak":["blink", "Hop It", "Hops 18 metres ahead, wrecking anything in between.", 8, "#6ab4ff", "Hop"],
 "Hatchet":["hornet", "Pocket Rockets", "Six straight rockets in a wide fan.", 9, "#7dff3a", "Rockets"],
 "Landlord":["sticky", "Eviction Notice", "Sticks a bomb on the car ahead. You have ten seconds to leave.", 10, "#ffd23f", "Evict"],
 "Carpool":["cluster", "Juice Box Barrage", "Lobs a cooler that bursts into six bomblets.", 11, "#ff9a3a", "Juice"],
 "Goat":["ram", "Headbutt", "Four seconds of armour and boost. Rams hit three times harder.", 12, "#e0d080", "Butt"],
 "Nomad":["trash", "Yard Sale", "Dumps five boxes of junk behind you. They explode.", 11, "#e0a050", "Yard Sale"],
 "Mullet":["buck", "Party in the Back", "A rear blast that throws anything behind you.", 8, "#ff5ad0", "Party"],
 "Boulder":["shock", "Rockslide", "Slams the ground. Everything close gets thrown.", 10, "#c89a5a", "Slide"],
 "Neon":["fireworks", "Light Show", "Eight homing fireworks in every colour.", 12, "#ff5ad0", "Lights"],
 "Popup":["oil", "Peekaboo", "Dumps a wide oil slick. Anyone behind you spins out.", 9, "#ffb020", "Slick"],
 "Boss":["honk", "Hostile Takeover", "A sonic blast that blows cars out of your way.", 9, "#c9a44a", "Takeover"],
 "Zipper":["tesla", "Zap Strap", "Lightning that jumps between up to four cars.", 10, "#8ad0ff", "Zap"],
 "Wedge":["rail", "Doorstop", "One huge bolt through every car in a line.", 10, "#9fe8ff", "Rail"],
 "Stallion":["burner", "Stampede", "A monster boost that leaves a river of fire.", 11, "#ff8a2a", "Stampede"],
 "Pest Control":["venom", "Bug Spray", "Three toxic globs that leave burning green pools.", 10, "#7dff3a", "Spray"],
 "Jukebox":["freeze", "Cool Cat", "Sprays a freezing cone. Frozen cars crawl and slide.", 10, "#9fe8ff", "Freeze"],
 "Rooster":["hellmouth", "Wake-Up Call", "Three seconds of roaring flamethrower.", 11, "#ff6a1a", "Flames"],
 "Juggernaut":["shock", "Monster Stomp", "Bounces on the big tires and slams down. Everything close gets thrown.", 10, "#ffb020", "Stomp"],
 "Deadlift":["crate", "Drop Shipment", "Fires a steel crate that flattens whatever it hits.", 9, "#e0a050", "Drop"],
 "Wrecker":["tow", "Repo Man", "Harpoons the car ahead and yanks it into your bumper.", 9, "#e8eef4", "Repo"],
 "Scalpel":["orbital", "Precision Strike", "Marks a target. A beam from space lands a second later.", 13, "#2fd0ff", "Strike"],
 "Guillotine":["spin", "Chop Shop", "Spins on the spot with blades out. Shreds anything close.", 9, "#f2f2f2", "Chop"],
 "Stopwatch":["artillery", "Pit Stop", "Four mortar shells on whoever you are locked onto.", 12, "#ffd23f", "Shells"],
 "Vault":["hole", "Bank Run", "Drops a money pit that drags cars in, then implodes.", 14, "#ffd23f", "Pit"]};
const spOf = i => SPC[CARS[i].name];
const gunOf = () => GUNS[0];
const UPG = [
 {k:'engine',n:'Engine',d:'More top speed and pull. Hood scoop, ram-air, then a supercharger.',max:4,base:700},
 {k:'armor',n:'Armour',d:'Take more punishment. Side plates, window cage, bush guard, roof plate.',max:4,base:600},
 {k:'tires',n:'Tires',d:'More grip and sharper turns. Bigger, wider wheels every level.',max:4,base:500},
 {k:'spikes',n:'Ram Spikes',d:'Your rams hurt them more and you less. Steel teeth on the front bumper, more and bigger each level.',max:3,base:1200},
 {k:'exhaust',n:'Exhaust',d:'Quicker off the line. Tail pipes, side pipes, afterburner tips.',max:3,base:600},
 {k:'susp',n:'Suspension',d:'Lands jumps cleanly and grips on the banks. Visible coilovers.',max:3,base:550},
 {k:'guns',n:'Weapon Damage',d:'30% more damage per level for every weapon on this car.',max:5,base:900,w:1},
 {k:'rockets',n:'Missile Racks',d:'Every missile crate you grab gives one more homing missile per level. Roof pods you can see.',max:3,base:2500,w:1},
 {k:'special',n:'Special Recharge',d:'Your car\'s special comes back 12% faster per level.',max:4,base:1100,w:1},
 {k:'turbo',n:'Turbo',d:'A bigger boost tank that refills faster. Nitro bottles.',max:4,base:700,w:1}];
const up0 = () => ({engine:0,armor:0,tires:0,spikes:0,exhaust:0,susp:0,guns:0,rockets:0,special:0,turbo:0});
const price = (u, lv, ci) => M.round(u.base * M.pow(2, lv) * (u.w ? 1 : CM[ci]) / 50) * 50;
const PAINT = ['#e3261b','#b3120a','#ff7a1a','#ffd23f','#3fae4a','#19c7d4','#2f7ff0','#8e44d9','#e85fa8','#f2f2f2','#7a8088','#2a2d33','#16181b'];
const GLOW = ['','#ff2a2a','#2f9bff','#3dff7a','#c04bff','#ffd23f','rainbow'];
const RIM = [['','Chrome'],['#f2f2f2','White'],['#e3261b','Red'],['#16181b','Black'],['neon','Neon']];
const FINS = [['','Gloss'],['metal','Metal'],['pearl','Pearl'],['matte','Matte'],['chrome','Chrome']];
const STRIPES = ['None','Centre','Twin','Sides','Neon'];
const ROOF = [['','None'],['wing','Wing'],['bar','Lights'],['rack','Rack'],['scoop','Scoop'],['jet','Jet Wing']];
const FRONT = [['','None'],['bull','Bull Bar'],['plow','Ram Plate']];
const DECAL = [['','None'],['num','Number'],['flames','Flames'],['check','Checker'],['bolt','Lightning']];
const cos0 = i => ({paint:CARS[i].col,fin:'',stripe:CARS[i].stripe ? 1 : 0,glow:'',rim:'',roof:'',front:'',decal:'',flame:'',kit:''});
function look(cs) { const h = cs.paint, l = parseInt(h.slice(1, 3), 16) * .3 + parseInt(h.slice(3, 5), 16) * .6 + parseInt(h.slice(5, 7), 16) * .1; return {col:h,cos:{stripe:cs.stripe,sc:l > 150 ? '#16181b' : '#f4f4f4',glow:cs.glow,rim:cs.rim,fin:cs.fin || '',roof:cs.roof || '',front:cs.front || '',decal:cs.decal || '',flame:cs.flame || '',kit:cs.kit || ''}} }
// physics from the Wreck Rally numbers: speed, pull, grip and health become metres, seconds and kilograms
// salvage: four permanent tracks per car (0-100). A new part bolts on at 50 and at 100; all four at 100 unlocks the Final Form
const SVK = [['Speed', '#ff5a3a', 'Top speed'], ['Armour', '#4a9fff', 'Health'], ['Accel', '#ffd23f', 'Pull'], ['Dodge', '#5fe08a', 'Grip, and less gun damage taken']];
const SVPART = [['Hood scoop', 'Supercharger'], ['Side plates', 'Full armour'], ['Tail pipes', 'Afterburners'], ['Wide tires', 'Race suspension']];
const sv0 = () => [0, 0, 0, 0], svLv = v => v >= 100 ? 2 : v >= 50 ? 1 : 0;
// what the car shows: the better of what was bought and what was salvaged. The Final Form absorbs the bolt-ons
// part looks: after an upgrade you can keep showing an older part on the car; the stats stay at the level you bought
const LOOKK = ['engine', 'tires', 'armor', 'exhaust', 'susp', 'turbo', 'spikes'];
function lookCap(i, o) { const L = S.uLook && S.uLook[i]; if (!L) return o; const r = Object.assign({}, o); for (const k of LOOKK) if (L[k] != null && r[k] != null) r[k] = M.min(r[k], L[k]); return r }
function visUp(u, sv, ff) { if (ff) return {engine: 0, tires: 4, armor: 0, exhaust: 3, guns: u.guns, susp: 3};
 const l = sv.map(svLv); return {engine: M.max(u.engine, [0, 1, 3][l[0]]), armor: M.max(u.armor, [0, 2, 4][l[1]]), exhaust: M.max(u.exhaust, [0, 2, 3][l[2]]), tires: M.max(u.tires, [0, 2, 4][l[3]]), susp: M.max(u.susp, [0, 1, 3][l[3]]), guns: u.guns} }
function ffLook(i) { const col = spOf(i)[4]; return {col: '#0d1017', cos: {stripe: 4, sc: col, glow: col, rim: 'neon', fin: 'pearl', roof: 'jet', front: '', decal: '', flame: '', kit: ''}} }
function phys(i, u, sv) {
 const c = CARS[i]; u = u || up0(); sv = sv || sv0(); const k = sv.map(v => v / 100), p = physB(c, u);
 p.vmax *= (1 + .1 * k[0]) * .88; p.hp *= 1 + .25 * k[1]; p.acc *= 1 + .15 * k[2]; p.grip *= 1 + .08 * k[3]; p.dodge = 1 - .15 * k[3]; return p }
function physB(c, u) {
 return {mass:900 + c.hp * 7,vmax:(16.5 + (c.spd - 330) * .062) * (1 + .045 * u.engine),acc:(6.2 + (c.acc - 260) * .028) * (1 + .07 * u.engine) * (1 + .06 * u.exhaust),
  grip:(.95 + (c.grip - 7) * .085) * (1 + .06 * u.tires + .025 * u.susp),hp:c.hp * (1 + .22 * u.armor) * 1.1,ram:1 + .25 * u.spikes,ramT:1 - .1 * u.spikes,gun:1 + .3 * u.guns,
  rk:0,rkP:3 + u.rockets,mn:0,sp:1 - .12 * (u.special || 0),tank:3 + .9 * u.turbo,refill:.14 + .03 * u.turbo,land:1 - .25 * u.susp}}
const DRV = [['Greasy Pete','#7a8b3c'],['Skid Vicious','#8e5bd0'],['Mad Mabel','#e08a1e'],['Scrap Jack','#4d8fd6'],['Nitro Nina','#e85fa8'],['Diesel Dee','#3fae9a'],['Iron Ivan','#9aa3ad'],['Lady Havoc','#c9b037'],['Crusher Kowalski','#5b6ee0'],['Baron Blitz','#2fb84f'],['Hot Rod Hank','#f2f2f2'],['Vera Venom','#19c7d4'],['Tiny Tina Tanker','#ff7a1a'],['Dr. Dent','#c04bff']];
const STYLES = ['ram','gun','tank','mine','speed'];
// AI strength by tier: which cars they bring, how upgraded, how sharp
const AIT = [{cars:[0,1,2,3,4,5],up:0,skill:.45,aggr:.55},{cars:[3,5,6,7,9,10],up:1,skill:.62,aggr:.7},{cars:[9,10,11,12,13,14,15,16],up:2,skill:.78,aggr:.82},{cars:[14,16,17,18,19,20,21,22],up:3,skill:.9,aggr:.92}];

// ================= ARENAS =================
// shape: circle (R) or rounded rectangle (hx,hz,r). bank: width of the raised edge; bh: its height
const ARENAS = [
 {id:'junk',name:'Junk Bowl',blurb:'A dirt bowl ringed with tire walls and the cars that lost last week.',shape:'circle',R:52,bank:13,bh:6.5,grip:1,tex:'dry_ground_01',tint:'#d9b48a',rep:9,
  sky:['#5e8fc4','#cfe0ec','#f2d8b0'],fog:'#d8c9b0',sun:[1,1.6,.7],sunC:'#fff1d6',sunI:2.6,hemi:['#cfe0ff','#6a5236',1.1],night:0,wall:'#c45a1a',wall2:'#e9e2d2',
  ramps:[[-14,0,0,6,9,1.6],[14,0,M.PI,6,9,1.6]],obs:[],hulks:0,props:{barrel:6,tires:10,crate:6,cone:0},lava:[]},
 {id:'lot',name:'Night Lot',blurb:'An empty mall car park after closing. Concrete pillars, no witnesses.',shape:'rect',hx:60,hz:42,r:12,bank:8,bh:3.8,grip:1.02,tex:'asphalt_02',tint:'#8b8f96',rep:12,lines:1,
  sky:['#05070d','#121a2c','#2a2438'],fog:'#121620',sun:[.4,1.8,.9],sunC:'#9fb4ff',sunI:.9,hemi:['#5a6a9a','#202020',.75],night:1,wall:'#f2c230',wall2:'#2b2e32',
  ramps:[[0,-20,M.PI/2,6,8,1.5],[0,20,-M.PI/2,6,8,1.5]],obs:[],hulks:0,props:{barrel:6,tires:4,crate:4,cone:16},lava:[]},
 {id:'ice',name:'Frozen Lake',blurb:'Glare ice and snowbanks. Brakes are more of a suggestion here.',shape:'circle',R:56,bank:13,bh:5.5,grip:.62,tex:'concrete_floor_02',tint:'#dfefff',rep:7,ice:1,
  sky:['#3a5a8a','#a9c4e0','#f4d4c0'],fog:'#c4d6e6',sun:[-1,1,.6],sunC:'#ffe0c8',sunI:2.2,hemi:['#d8ecff','#8aa4c0',1.2],night:0,wall:'#2f7ff0',wall2:'#ffffff',
  ramps:[[0,-16,M.PI/2,6,9,1.4]],obs:[],hulks:0,props:{barrel:4,tires:6,crate:4,cone:8},lava:[]},
 {id:'lava',name:'Fire Pit',blurb:'Volcanic rock, pools of lava and barrels that really want to explode.',shape:'circle',R:51,bank:12,bh:6,grip:.98,tex:'rock_ground',tint:'#6a4a40',rep:8,
  sky:['#1a0806','#5a1a0e','#d0501a'],fog:'#3a1a10',sun:[.6,1.1,-.8],sunC:'#ffb080',sunI:1.6,hemi:['#ff9a6a','#2a0a06',.9],night:.6,wall:'#ffb020',wall2:'#3b1a13',
  ramps:[[-16,-10,.6,6,9,1.6],[16,10,M.PI+.6,6,9,1.6]],obs:[],hulks:0,props:{barrel:14,tires:4,crate:2,cone:0},lava:[[0,0,7.5],[-26,-4,4],[24,6,4.2]]},
 {id:'neon',name:'Neon Dome',blurb:'A glowing grid under a black dome. Four ramps, one way out.',shape:'rect',hx:52,hz:52,r:18,bank:10,bh:5,grip:1.05,tex:'',tint:'#10141f',rep:1,grid:1,
  sky:['#02030a','#090c20','#1a0a2a'],fog:'#0a0c1a',sun:[.3,2,.4],sunC:'#b8c8ff',sunI:.7,hemi:['#5a6aff','#1a0a2a',.7],night:1,wall:'#2fd0ff',wall2:'#ff2fd0',
  ramps:[[-14,0,0,6,8,1.7],[14,0,M.PI,6,8,1.7],[0,-14,M.PI/2,6,8,1.7],[0,14,-M.PI/2,6,8,1.7]],obs:[],hulks:0,props:{barrel:6,tires:0,crate:6,cone:0},lava:[]}];
// bigger stages with real ramp edges: every arena is a fifth larger and the bowl rim is a taller, wider ramp you can ride up
for (const A of ARENAS) { if (A.shape === 'circle') A.R *= 1.2; else if (A.shape === 'rect') { A.hx *= 1.2; A.hz *= 1.2; A.r = (A.r || 0) * 1.2 } if (A.bank) { A.bank *= 1.3; A.bh *= 1.55 } }
const MODES = {brawl:{n:'Brawl',d:'Gatlings, specials, missiles and rams. Last car running wins.',guns:1},derby:{n:'Derby',d:'No weapons. Pure demolition derby. Ram them till they stop.',guns:0},survival:{n:'Survival',d:'Endless waves of cars, all after you. How long can you last?',guns:1}};
const TIERS = [{n:'Backyard Brawl',tag:'Easy',prize:[1500,700,300]},{n:'Street Wars',tag:'Medium',prize:[4000,2000,900]},{n:'Death Circuit',tag:'Hard',prize:[11000,5500,2500]},{n:'Legend Circuit',tag:'Legend',prize:[24000,12000,5500]}];
// story: every circuit is four rounds and a boss. Win a round to open the next; beat the boss to open the next circuit.
// a boss is a big truck, scaled up, armoured like a tank and angry: [name, mode, arena, escorts, truck, title]
const EVENTS = [
 [['First Blood','brawl','junk',3],['Dirt Nap','derby','junk',4],['Lot Lizards','brawl','lot',4],['Ice Breaker','derby','ice',3],['Big Bertha','brawl','junk',2,'Mule','The Junkyard Hauler']],
 [['Mall Brawl','brawl','lot',5],['Black Ice','brawl','ice',5],['Bump And Grind','derby','lot',5],['Hot Rocks','brawl','lava',4],['The Compactor','brawl','lot',2,'Garbage King','King Of The Curb']],
 [['Grid Lock','brawl','neon',6],['Meltdown','derby','lava',6],['Whiteout','brawl','ice',6],['Scrap Heap','derby','junk',7],['Iron Curtain','brawl','neon',3,'Brick','The Armoured Brick']],
 [['Neon Nights','brawl','neon',7],['Volcano Derby','derby','lava',7],['Junkyard Kings','brawl','junk',7],['Glacier Grudge','derby','ice',7],['The Warlord','brawl','lava',3,'Warhorse','Lord Of The Pit']]];
const evWon = (t, i) => (S.ev[evKey(t, EVENTS[t][i][4] ? 'boss' : i)] === 1);

// ================= SAVE =================
const KEY = 'scrapdome1';
// retired cars: refund their price once and move the driver to a car that is still in the game
function retire() { for (const i of CARS.keys()) if (CARS[i].off) { if (S.owned[i] && i) { S.owned[i] = 0; S.money += CARS[i].price } if (S.car === i) S.car = 0; if (S.arcSel === i) S.arcSel = 0 } }
const def0 = () => ({money:2500,car:0,owned:CARS.map((_, i) => i ? 0 : 1),up:CARS.map(up0),cos:CARS.map((_, i) => cos0(i)),gun:'mg',gunOwn:['mg'],wOwn:[],wLv:{},uLook:{},wLook:{},lo:{},tier:0,ev:{},best:{},
 st:{matches:0,wins:0,wrecks:0,dmg:0,wave:0},q:{mode:'brawl',arena:0,n:5,diff:1},
 set:{sound:1,music:1,voice:1,cam:1,shake:1,q:0,aim:1,fps:0,swap:0,phys:0,camv:1,auto:0,afH:1,afR:1,afB:1,camZ:1,camH:0,steer:1,bsz:1},arc:{},aq:{mode:'brawl',arena:0,n:5,diff:1},sv:CARS.map(sv0),ff:CARS.map(() => 0)});
let S = def0();
function load() {
 try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.owned) { const d = def0(); S = Object.assign(d, j); if (j.set && !j.set.camv) { j.set.cam = j.set.cam === 2 ? 4 : j.set.cam === 0 ? 0 : 2; j.set.camv = 1 } for (const k of ['st','q','set','aq']) S[k] = Object.assign(def0()[k], j[k] || {});
  for (let i = 0; i < CARS.length; i++) { if (S.owned[i] === undefined) S.owned[i] = 0; S.up[i] = Object.assign(up0(), S.up[i] || {}); S.cos[i] = Object.assign(cos0(i), S.cos[i] || {}); if (!Array.isArray(S.sv[i])) S.sv[i] = sv0(); if (S.ff[i] === undefined) S.ff[i] = 0 } retire(); return } } catch (e) {}
 // first run: bring the Wreck Rally garage over (same site, same browser), cars and paint jobs, not the money
 try { const w = JSON.parse(localStorage.getItem('wreckrally1')); if (w && w.owned) { let n = 0; CARS.forEach((c, i) => { const wi = WR_IDX[c.name]; if (wi !== undefined && w.owned[wi] && i) { S.owned[i] = 1; n++ } if (wi !== undefined && w.cos && w.cos[wi]) S.cos[i] = Object.assign(cos0(i), w.cos[wi]) });
  if (n) S.imported = n } } catch (e) {}
 retire()
}
const WR_ORDER = ['Rustbucket','Stinger','Bulldog','Fang','Hellfire','Gnat','Brick','Rattler','Juggernaut','Soccer Mom','Mule','Switchblade','Hearse','Thunder Bus','Voidrunner','Scoop','Hook','Cabbie','Stretch','Dune Bug','Garbage King','Comet','Warhorse','Rocket Sled','Phantom'];
const WR_IDX = {}; WR_ORDER.forEach((n, i) => WR_IDX[n] = i);
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) {} }
load();

// ================= SOUND =================
let ac = null, mg = null, sfxG = null, nb = null, eng = null;
try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) {}
const SB = {}, ST = {};
function audio() {
 if (!S.set.sound) return;
 try {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); mg = ac.createGain(); mg.gain.value = .5; const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 6; mg.connect(cp); cp.connect(ac.destination);
   sfxG = ac.createGain(); sfxG.connect(mg);
   nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = M.random() * 2 - 1;
   try { navigator.audioSession && (navigator.audioSession.type = 'playback') } catch (e) {}
   const sil = ac.createBufferSource(); sil.buffer = ac.createBuffer(1, 1, 22050); sil.connect(ac.destination); sil.start(0);
   loadSnd() }
  if (ac.state !== 'running') { ac.resume().catch(() => {}); try { const s2 = ac.createBufferSource(); s2.buffer = ac.createBuffer(1, 1, 22050); s2.connect(ac.destination); s2.start(0) } catch (e) {} }
 } catch (e) {}
}
function b64buf(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer }
const FXI = /*FXI*/{}; let FXB = null;
function loadSnd() {
 if (window.SND) for (const k in SND) { try { ac.decodeAudioData(b64buf(SND[k]), b => SB[k] = b, () => {}) } catch (e) {} }
 // the Scrap Dome sound set: one file, every gun, hit, crash and special in it
 engLoad();
 fetch('sfx2.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ac.decodeAudioData(b, x => FXB = x, () => {})).catch(() => {});
 fetch('assets/vox.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ac.decodeAudioData(b, x => voxB = x, () => {})).catch(() => {});
}
function fx(n, v = 1, rate = 1, gap = .05) {
 const q = FXI[n]; if (!q || !FXB || !ac || !S.set.sound || v <= .01) return false; const t = ac.currentTime; if (t - (ST['fx' + n] || -9) < gap) return true; ST['fx' + n] = t;
 try { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = FXB; s.playbackRate.value = rate; g.gain.value = M.min(1.4, v); s.connect(g); g.connect(sfxG); s.start(t, M.max(0, q[0] - .02), q[1] + .05) } catch (e) { return false } return true }
// how loud something at (x, z) should be from where the camera is
const dv = (x, z, far = 75) => clamp(1.15 - M.sqrt(camDist2(x, z)) / far, 0, 1);
function smp(n, v = 1, rate = 1, gap = .06) {
 const b = SB[n]; if (!b || !ac || !S.set.sound) return false; const t = ac.currentTime; if (t - (ST[n] || -9) < gap) return true; ST[n] = t;
 try { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(sfxG); s.start(t) } catch (e) { return false } return true }
function tone(f, d, ty = 'sine', v = .08, sl = 0, dl = 0) { if (!ac || !S.set.sound) return; try { const t = ac.currentTime + dl, o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (sl) o.frequency.linearRampToValueAtTime(M.max(20, f + sl), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + M.max(.03, d)); o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + d + .02) } catch (e) {} }
function noise(d, v, f, ty = 'lowpass', f2 = 0) { if (!ac || !S.set.sound) return; try { const t = ac.currentTime, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; fl.type = ty; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + M.max(.03, d)); s.connect(fl); fl.connect(g); g.connect(sfxG); s.start(t, rnd(.5)); s.stop(t + d + .02) } catch (e) {} }
const sfx = {
 gun: v => fx('gat' + (1 + (M.random() * 3 | 0)), .55 * v, rnd(.93, 1.08), .042),
 hit: v => fx('hit' + (1 + (M.random() * 3 | 0)), .6 * v, rnd(.85, 1.2), .05),
 boom: v => { if (!fx(v > .75 ? (M.random() < .5 ? 'boom1' : 'boom2') : 'boom3', M.min(1.2, v * 1.1), rnd(.9, 1.1), .08)) smp('boom', M.min(1, v * .9), rnd(.85, 1.1), .08) },
 crash: v => { if (!fx(v > .85 ? 'crash4' : v > .6 ? 'crash3' : v > .35 ? 'crash2' : 'crash1', M.min(1.2, .45 + v * .75), rnd(.9, 1.1), .07)) smp('hit2', .5 * v, rnd(.82, 1.05), .1) },
 wall: v => fx('wall', M.min(1.1, .35 + v * .7), rnd(.9, 1.1), .1),
 thud: v => fx('thud', .7 * v, rnd(.85, 1.15), .06),
 pick: () => { if (!smp('pick', .6)) { tone(660, .08, 'sine', .07); tone(990, .14, 'sine', .06, 0, .07) } },
 cash: () => { if (!smp('cash', .55)) tone(1200, .1, 'square', .04) },
 click: () => { if (!smp('click', .6, 1, .03)) tone(520, .05, 'sine', .04) },
 drop: () => fx('thunk', .5),
 turbo: () => fx('boost', .6, 1, .3),
 rocket: () => fx('missile', .75, rnd(.95, 1.1), .1),
 rank: () => { if (!smp('rank', .7)) [659, 784, 988, 1319].forEach((f, i) => tone(f, .25, 'square', .04, 0, i * .12)) },
 beep: (hi) => tone(hi ? 880 : 440, hi ? .45 : .18, 'square', .06)};
// engine: three recorded-style V8 loops (idle, mid, high revs) rendered from firing pulses; crossfaded and pitched with revs
const ENGI = {lo:[0, 28800, 1100], mid:[28800, 28800, 2600], hi:[57600, 28800, 5200]}, ENGSR = 24000; let ENGB = null;
function engLoad() { fetch('eng.wav').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ac.decodeAudioData(b, x => ENGB = x, () => {})).catch(() => {}) }
function engSet(v, thr, on, boost) {
 if (!ac || !ENGB) return;
 try {
  if (!eng) { const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 6000; g.gain.value = 0; f.connect(g); g.connect(mg); eng = {g, f, gear:0, L:{}};
   for (const k in ENGI) { const q = ENGI[k], s = ac.createBufferSource(), gg = ac.createGain(); s.buffer = ENGB; s.loop = true; s.loopStart = q[0] / ENGSR; s.loopEnd = (q[0] + q[1]) / ENGSR; gg.gain.value = 0; s.connect(gg); gg.connect(f); s.start(0, q[0] / ENGSR + M.random() * .5); eng.L[k] = {s, g:gg, rpm:q[2]} } }
  const t = ac.currentTime, G = [0, 9, 17, 26, 36, 1e9]; let gi = 0; while (v > G[gi + 1]) gi++; const lo = G[gi], hi = gi < 4 ? G[gi + 1] : lo + 20, r = clamp((v - lo) / (hi - lo), 0, 1), rr = gi === 0 ? .12 + .85 * r : .4 + .6 * r;
  if (gi !== eng.gear) { eng.gear = gi; eng.g.gain.setValueAtTime(eng.g.gain.value * .45, t) }
  const rpm = 900 + rr * 5000 + (boost ? 500 : 0) + (thr ? 150 : 0);
  // weights: idle loop below 1800, mid around 2600-3800, high above 4500
  const wl = clamp((2600 - rpm) / 1500, 0, 1), wh = clamp((rpm - 3600) / 1600, 0, 1), wm = M.max(0, 1 - wl - wh);
  for (const [k, w] of [['lo', wl], ['mid', wm], ['hi', wh]]) { const L = eng.L[k]; L.s.playbackRate.setTargetAtTime(clamp(rpm / L.rpm, .5, 1.9), t, .05); L.g.gain.setTargetAtTime(M.sqrt(w), t, .07) }
  eng.f.frequency.setTargetAtTime(thr ? 7000 : 2200 + rpm * .4, t, .08);
  eng.g.gain.setTargetAtTime(on && S.set.sound ? (thr ? .08 : .05) : 0, t, .09);
 } catch (e) {}
}
// announcer: the Wreck Rally voice lines
const VOXI = /*VOXI*/{};
let voxB = null, voxSrc = null, annT = 0; const ANNL = {}, ANNCD = {'ouch':5000,'big air':6000,'demolition':7000,'they are mad':25000,'close one':15000,'smashing':9000,'chain reaction':10000,'inferno':15000};
function announce(t) {
 if (!S.set.voice || !S.set.sound || !voxB || !ac) return; const now = performance.now(), k = ('' + t).toLowerCase(), cd = /^[123]$|^go$/.test(k);
 if (now - annT < (cd ? 700 : 1000)) return; if (!cd && now - (ANNL[k] || -1e9) < (ANNCD[k] || 2500)) return; annT = now; ANNL[k] = now;
 const vs = [k]; for (let n = 2; VOXI[k + '#' + n]; n++) vs.push(k + '#' + n); const v = VOXI[pick(vs)]; if (!v) return;
 try { if (voxSrc) try { voxSrc.stop() } catch (e) {} const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = voxB; g.gain.value = 1.1; s.connect(g); g.connect(ac.destination); s.start(0, v[0], v[1]); voxSrc = s;
  if (musEl) { musEl.volume = .12 * mVol(); setTimeout(() => { if (musEl) musEl.volume = .4 * mVol() }, v[1] * 1000 + 200) } } catch (e) {}
}
// music: Kevin MacLeod tracks shared with Crumple Zone (CC BY 4.0)
const TRACKS = ['hitman','volatile-reaction','cut-and-run','iron-horse','movement-proposition','shiny-tech','cipher','enter-the-party','monkeys-spinning-monkeys'];
let musEl = null, musK = '';
const mVol = () => S.set.music ? 1 : 0;
function music(k) {
 if (!S.set.music || !S.set.sound) { if (musEl) musEl.pause(); return }
 if (k === musK && musEl && !musEl.paused) return; musK = k;
 const tr = k === 'menu' ? 'enter-the-party' : pick(TRACKS.slice(0, 7));
 try { if (!musEl) { musEl = new Audio(); musEl.loop = false; musEl.addEventListener('ended', () => { musK = ''; music(G && !G.demo ? 'race' : 'menu') }) }
  musEl.src = 'assets/music/' + tr + '.mp3'; musEl.volume = .4 * mVol(); musEl.play().catch(() => {}) } catch (e) {}
}
