// ================= faction reputation (from Freelancer) =================
// Every kill, mission, raid and rescue moves your standing. Standing decides prices (Trade Guild),
// docking and top contracts (Coalition Navy) and whether pirates shoot on sight.
const REP_F = {
  coal: { n: 'Coalition Navy', d: 'Docking at Coalition stations and fleet contracts' },
  trd: { n: 'Trade Guild', d: 'Market prices' },
  pir: { n: 'Pirate Clans', d: 'Friendly pirates leave you alone' },
  dom: { n: 'Dominion', d: 'Sworn enemy of the Coalition' },
};
const REP0 = { coal: 15, trd: 10, pir: -50, dom: -70 };
const REP_T = [[-40, 'Hostile', '#ff5a4a'], [-10, 'Unfriendly', '#ff9a5a'], [25, 'Neutral', '#c8d2de'], [60, 'Friendly', '#7fe08a'], [999, 'Allied', '#47d7ff']];
function repOf(f) { SAVE.rep = SAVE.rep || Object.assign({}, REP0); return SAVE.rep[f] ?? REP0[f] }
function repTier(v) { for (const t of REP_T) if (v <= t[0] || t[0] === 999) return t; return REP_T[2] }
function repTierAt(v) { return v <= -40 ? REP_T[0] : v <= -10 ? REP_T[1] : v < 25 ? REP_T[2] : v < 60 ? REP_T[3] : REP_T[4] }
let repAcc = {}, repT = 0;
function repAdd(ch) {
  if (GAME.mode !== 'camp') return; SAVE.rep = SAVE.rep || Object.assign({}, REP0);
  for (const f in ch) {
    const before = repTierAt(repOf(f))[1];
    SAVE.rep[f] = clamp(repOf(f) + ch[f], -100, 100); repAcc[f] = (repAcc[f] || 0) + ch[f];
    const after = repTierAt(SAVE.rep[f])[1];
    if (after !== before) setTimeout(() => banner(`${REP_F[f].n}: ${after}`, ch[f] > 0 ? 'Your standing went up' : 'Your standing went down'), 900);
  }
  repT = .9;
}
function updRep(dt) { // gather changes for a moment, then show one line per faction in the kill feed
  if (repT <= 0) return; repT -= dt; if (repT > 0) return;
  for (const f in repAcc) { const v = M.round(repAcc[f]); if (v) feed(`<span style="color:${v > 0 ? '#7fe08a' : '#ff8a6a'}">${REP_F[f].n} ${v > 0 ? '+' : ''}${v}</span>`) }
  repAcc = {};
}
function repKill(s) {
  if (s.fac === 'pir') repAdd({ pir: -2, coal: 1, trd: .5 });
  else if (s.fac === 'dom') repAdd({ dom: -2, coal: 2 });
  else if (s.fac === 'trd') repAdd({ trd: -15, coal: -10, pir: 6 });
}
function repPrice(stationSells) { // Trade Guild standing moves every price at the market
  const v = repOf('trd'), t = v <= -40 ? .15 : v <= -10 ? .07 : v < 25 ? 0 : v < 60 ? -.05 : -.1;
  return stationSells ? 1 + t : 1 - t;
}
function repNeeds(m) { return m.kind === 'assault' ? ['coal', 25] : m.risk === 'High' && m.kind === 'bounty' ? ['coal', 0] : null }
function repOk(m) { const r = repNeeds(m); return !r || repOf(r[0]) >= r[1] }
function repDockBlocked(st) { return GAME.mode === 'camp' && repOf('coal') <= -40 && st.st.id !== 'freeport' }
function pirFriendly() { return GAME.mode === 'camp' && repOf('pir') >= 25 }
function repHTML() {
  return `<p class="mut" style="margin:0 0 10px;font-size:13.5px">Every kill, contract and rescue changes how the factions see you. Help the law and pirates hunt you. Raid traders and the Navy turns on you.</p>
  <div class="grid2">${Object.keys(REP_F).map(f => { const v = M.round(repOf(f)), t = repTierAt(v);
    return `<div class="mis"><h3>${REP_F[f].n} <span style="color:${t[2]};font-family:'Exo 2';font-size:13px">${t[1]}</span></h3>
    <div class="repbar"><i style="left:${(v + 100) / 2}%;background:${t[2]}"></i></div>
    <p style="margin-top:8px">${REP_F[f].d}${f === 'trd' ? ` · Prices ${repPrice(true) > 1 ? '+' : ''}${M.round((repPrice(true) - 1) * 100)}%` : f === 'coal' ? (v <= -40 ? ' · Docking refused' : v >= 25 ? ' · Fleet Assault open' : ' · Fleet Assault needs Friendly') : f === 'pir' ? (v >= 25 ? ' · Pirates hold fire' : ' · Pirates attack on sight') : ''}</p></div>` }).join('')}</div>`;
}

// ================= hero ship call-in (from Battlefront II) =================
// In a fleet battle, kills and objectives earn Battle Points. At HERO_COST you can call in the
// Vanguard, a hero gunship with double hull, heavier guns and more missiles, until it's destroyed.
const HERO_COST = 1500, HERO_T = 'insurgent';
function heroPts(n) { const B = GAME.battle; if (!B || B.won || (PLAYER && PLAYER.hero)) return; const was = (B.bp || 0) >= HERO_COST; B.bp = M.min(HERO_COST, (B.bp || 0) + n); if (!was && B.bp >= HERO_COST) { banner('Hero Ship Ready', IS_TOUCH ? 'Tap Hero to call in the Vanguard' : 'Press H to call in the Vanguard'); sfx('alert', .6) } }
function heroCall() {
  const B = GAME.battle; if (!B || B.won || !PLAYER || !PLAYER.alive || PLAYER.hero || (B.bp || 0) < HERO_COST || GAME.dock) return;
  B.bp = 0; const pos = PLAYER.pos.clone(), look = pos.clone().add(_v1.copy(FWD).applyQuaternion(PLAYER.q).multiplyScalar(1000)), spd = PLAYER.spd;
  const keep = SAVE.ship; SAVE.ship = HERO_T; spawnPlayer(pos, look, spd); SAVE.ship = keep;
  PLAYER.hero = true; PLAYER.hpMax = PLAYER.hp = PLAYER.hpMax * 2.2; PLAYER.shMax = PLAYER.sh = PLAYER.shMax * 2; PLAYER.misN = PLAYER.misMax = PLAYER.misMax + 3;
  $('shipNm').textContent = 'Vanguard · Hero';
  shockwave(pos.clone().addScaledVector(_v1.copy(FWD).applyQuaternion(PLAYER.q), 60), .5, [.5, .9, 1.4]); addTrauma(.35); sfx('bigboom', .5, 1.3); sfx('boost', .6);
  banner('Vanguard Inbound', 'Hero gunship online. Make it count.'); say('streak', true);
}
function heroHud() {
  const b = $('heroBtn'), B = GAME.battle; if (!b) return;
  const show = !!B && !B.won && !!PLAYER && PLAYER.alive && !PLAYER.hero && GAME.mode !== 'title';
  b.classList.toggle('hide', !show); if (!show) return;
  const p = M.min(1, (B.bp || 0) / HERO_COST); b.classList.toggle('ready', p >= 1);
  b.querySelector('i').style.width = (p * 100).toFixed(0) + '%'; b.querySelector('span').textContent = p >= 1 ? (IS_TOUCH ? 'Call Hero' : 'Call Hero (H)') : `Hero ${M.floor(p * 100)}%`;
}
