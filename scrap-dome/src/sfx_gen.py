# Renders the Scrap Dome sound set: punchy, mid-heavy (phone speakers lose everything under ~400 Hz), no ringing "pings"
import numpy as np, json, subprocess, wave
from scipy.signal import butter, sosfilt
SR = 32000; rng = np.random.default_rng(7)
def n(d): return int(SR * d)
def t(d): return np.arange(n(d)) / SR
def noise(d): return rng.uniform(-1, 1, n(d))
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'highpass', fs=SR, output='sos'), x)
def ex(d, tau, a=.002): tt = t(d); return np.minimum(1, tt / a) * np.exp(-tt / tau)
def sw(d, f0, f1, shape='sine', curve=1.0):
    tt = t(d) / d; f = f0 + (f1 - f0) * tt ** curve; ph = 2 * np.pi * np.cumsum(f) / SR
    if shape == 'sine': return np.sin(ph)
    if shape == 'saw': return 2 * ((ph / (2 * np.pi)) % 1) - 1
    if shape == 'sq': return np.sign(np.sin(ph))
def sat(x, g=2): return np.tanh(x * g)
def mix(*parts):
    L = max(len(p[1]) + n(p[0]) for p in parts); out = np.zeros(L)
    for off, x in parts: out[n(off):n(off) + len(x)] += x
    return out
def crackle(d, rate, tau=.004):
    x = np.zeros(n(d)); k = int(d * rate)
    for i in rng.integers(0, len(x) - n(.02), k): m = n(.02); x[i:i + m] += rng.uniform(.3, 1) * noise(.02) * ex(.02, tau)
    return x
def lfo(d, f, depth=1): return 1 - depth * (.5 + .5 * np.sin(2 * np.pi * f * t(d)))
S = {}
# --- Gatling rounds: a hard crack with a chesty body, three flavours
# a real gunshot has no pitch: a supersonic crack, the muzzle blast (a wide band of noise), a short low thump, the bolt clack, and a slap of echo off the buildings
for i, (lo, th, ec) in enumerate([(700, 95, .05), (620, 85, .062), (800, 105, .045)]):
    crack = hp(noise(.02), 2500) * ex(.02, .0025, .0002) * 1.6
    blast = lp(bp(noise(.16), lo, 7000), 5200) * ex(.16, .022, .0004) * 1.25
    body = bp(noise(.12), 180, 900) * ex(.12, .03, .001) * 1.1
    thump = np.sin(2 * np.pi * th * t(.09)) * ex(.09, .025, .001) * .9
    clack = bp(noise(.012), 2500, 6500) * ex(.012, .0025) * .5
    slap = bp(noise(.35), 500, 3000) * ex(.35, .07, .02) * .28
    S['gat%d' % (i + 1)] = sat(mix((0, crack), (0, blast), (0, body), (0, thump), (.028, clack), (ec, slap)), 2.6)
# --- bullets chewing into car bodies: dull thwacks, not pings
for i, f in enumerate([1800, 1500, 2200]):
    S['hit%d' % (i + 1)] = sat(mix((0, bp(noise(.08), 700, 5000) * ex(.08, .01, .0003) * 1.3), (0, bp(noise(.06), 250, 900) * ex(.06, .018) * .8), (.002, bp(crackle(.06, 500, .002), f, f * 2.5) * ex(.06, .015) * .7)), 2.2)
# --- car crashes, small to huge: thump + tearing crunch + bits falling
def crunch(d, body, tear, bits, glass=0):
    p = [(0, sw(.25, 240, 70) * ex(.25, .07) * 1.1), (0, sw(.18, body, body * .45) * ex(.18, .05) * .9),
         (0, bp(noise(d), 350, 3200) * ex(d, d * .28) * (.6 + .4 * crackle(d, 500)) * tear), (.03, bp(crackle(d, bits * 40, .006), 800, 5000) * ex(d, d * .5) * .8)]
    if glass: p.append((.05, hp(crackle(.5, 220, .003), 3500) * ex(.5, .2) * .5))
    return sat(mix(*p), 2.2)
S['crash1'] = crunch(.28, 520, .8, 2); S['crash2'] = crunch(.42, 460, 1.0, 4); S['crash3'] = crunch(.6, 400, 1.2, 6, 1); S['crash4'] = crunch(.85, 360, 1.3, 9, 1)
S['wall'] = sat(mix((0, sw(.22, 200, 70) * ex(.22, .06)), (0, sw(.16, 480, 260) * ex(.16, .04) * .8), (0, bp(noise(.3), 250, 1800) * ex(.3, .07) * .9), (.04, bp(crackle(.3, 120, .006), 600, 3000) * ex(.3, .12) * .5)), 2)
S['thud'] = sat(mix((0, sw(.14, 950, 420) * ex(.14, .035)), (0, bp(noise(.12), 600, 2600) * ex(.12, .03) * .7)), 1.8)
S['wheel'] = sat(mix((0, bp(noise(.1), 800, 5000) * ex(.1, .02)), (0, sw(.3, 900, 300) * ex(.3, .05) * .5), (.08, sw(.12, 500, 250) * ex(.12, .03) * .7), (.22, sw(.1, 420, 220) * ex(.1, .03) * .5)), 2)
# --- explosions
def boom(d, top):
    x = noise(d); k = np.linspace(0, 1, len(x)); a = lp(x, top) * (1 - k) ** .3 + lp(x, 900) * k
    return sat(mix((0, a * ex(d, d * .3) * 1.2), (0, sw(.5, 180, 45) * ex(.5, .16) * 1.2), (0, sw(.3, 700, 220) * ex(.3, .07) * .8), (.06, bp(crackle(d, 160, .008), 500, 4000) * ex(d, d * .4) * .7)), 2.4)
S['boom1'] = boom(1.1, 5000); S['boom2'] = boom(1.4, 3800); S['boom3'] = boom(.7, 6000)
# --- missiles and shells
S['missile'] = sat(mix((0, bp(noise(.7), 500, 4200) * np.minimum(1, t(.7) / .03) * np.exp(-t(.7) / .28) * (1 - .3 * np.sin(2 * np.pi * 55 * t(.7)))), (0, sw(.5, 300, 1500, curve=.6) * ex(.5, .2, .02) * .35), (0, bp(noise(.08), 1500, 6000) * ex(.08, .02) * .9)), 2)
S['salvo'] = sat(mix(*[(i * .07, bp(noise(.4), 600 + i * 90, 4500) * ex(.4, .12, .01) * .9) for i in range(6)], *[(i * .07, bp(noise(.05), 1500, 6000) * ex(.05, .012)) for i in range(6)]), 1.8)
S['toomp'] = sat(mix((0, sw(.2, 520, 130) * ex(.2, .045) * 1.2), (0, bp(noise(.18), 300, 2200) * ex(.18, .03)), (.03, hp(noise(.35), 2500) * ex(.35, .12, .05) * .25)), 2.2)
S['thunk'] = sat(mix((0, sw(.16, 700, 240) * ex(.16, .03) * 1.1), (0, bp(noise(.1), 800, 4000) * ex(.1, .014)), (.02, bp(noise(.4), 400, 2500) * ex(.4, .14, .05) * .4)), 2.2)
S['fwpop'] = sat(mix((0, bp(noise(.1), 700, 6000) * ex(.1, .02) * 1.2), (0, sw(.12, 900, 300) * ex(.12, .03) * .6), (.05, hp(crackle(.7, 260, .002), 2500) * ex(.7, .3) * .7)), 1.8)
# --- specials
z = noise(.6); S['zap'] = sat(mix((0, bp(z, 1200, 7000) * (np.sign(np.sin(2 * np.pi * 95 * t(.6) + 3 * np.sin(2 * np.pi * 13 * t(.6)))) * .5 + .5) * ex(.6, .25) * 1.3), (0, sw(.6, 180, 90, 'sq') * ex(.6, .2) * .25), (0, bp(noise(.05), 2000, 8000) * ex(.05, .01) * 1.2)), 2)
S['freeze'] = sat(mix((0, hp(noise(.9), 3000) * ex(.9, .35, .05) * .9), (0, bp(noise(.9), 900, 2500) * ex(.9, .3, .1) * .5), (.1, hp(crackle(.8, 200, .002), 4000) * ex(.8, .4) * .8), (0, sw(.9, 2600, 1300) * ex(.9, .25, .1) * .12)), 1.6)
h = t(1.0); horn = sum(sw(1.0, f, f, 'saw') for f in (233, 277, 349, 466)) / 4
S['horn'] = sat(lp(horn, 2600) * np.minimum(1, h / .03) * np.minimum(1, (1.0 - h) / .12) * (1 - .1 * np.sin(2 * np.pi * 6 * h)) * 1.6, 2.5)
S['pound'] = sat(mix((0, sw(.5, 300, 50) * ex(.5, .14) * 1.3), (0, sw(.25, 800, 240) * ex(.25, .05) * .9), (0, bp(noise(.5), 250, 2600) * ex(.5, .12) * 1.0), (.08, bp(crackle(.6, 150, .008), 500, 3500) * ex(.6, .25) * .7)), 2.4)
S['blink'] = sat(mix((0, bp(noise(.22), 800, 6000) * (t(.22) / .22) ** 2 * .9), (0, sw(.22, 500, 2400, curve=2) * (t(.22) / .22) ** 2 * .5), (.22, bp(noise(.12), 600, 5000) * ex(.12, .02) * 1.2), (.22, sw(.25, 1800, 500) * ex(.25, .06) * .5)), 1.8)
S['rail'] = sat(mix((0, sw(.16, 500, 3200, 'saw', 2) * (t(.16) / .16) ** 1.5 * .4), (.16, bp(noise(.12), 900, 8000) * ex(.12, .015) * 1.4), (.16, sw(.5, 2200, 500) * ex(.5, .14) * .5), (.16, bp(noise(.8), 600, 3000) * ex(.8, .3) * .5), (.16, sw(.3, 400, 120) * ex(.3, .08) * .8)), 2.2)
S['lock'] = mix(*[(i * .28, (sw(.1, 1250, 1250) * .6 + sw(.1, 2500, 2500) * .2) * np.minimum(1, t(.1) / .008) * np.minimum(1, (.1 - t(.1)) / .02)) for i in range(4)]) * .8
S['strike'] = sat(mix((0, sw(.35, 3500, 400, 'saw') * ex(.35, .1) * .4), (0, bp(noise(.3), 1500, 8000) * ex(.3, .06) * 1.2), (.05, boom(1.5, 5000))), 2)
d = 3.0; S['hole'] = sat(mix((0, lp(sw(d, 150, 75, 'saw') * lfo(d, 7, .5), 900) * np.minimum(1, t(d) / .3) * .9), (0, bp(noise(d), 400, 1800) * lfo(d, 3.5, .7) * np.minimum(1, t(d) / .4) * (.4 + .6 * t(d) / d) * .7), (0, sw(d, 500, 1500, curve=2.5) * (t(d) / d) ** 2 * .25)), 1.8)
S['implode'] = sat(mix((0, bp(noise(.2), 600, 5000) * (t(.2) / .2) ** 3), (.2, boom(1.0, 4500))), 2)
d = 1.1; S['flame'] = sat(mix((0, bp(noise(d), 300, 2600) * np.minimum(1, t(d) / .06) * np.minimum(1, (d - t(d)) / .25) * (.75 + .25 * crackle(d, 400)) * 1.2), (0, hp(noise(d), 3000) * np.minimum(1, t(d) / .06) * np.minimum(1, (d - t(d)) / .25) * .3)), 1.8)
S['tow'] = sat(mix((0, bp(noise(.3), 1500, 7000) * ex(.3, .1, .01) * .8), (0, sw(.3, 900, 2600, 'saw') * ex(.3, .1) * .2), (.22, sw(.09, 760, 380) * ex(.09, .02)), (.22, bp(noise(.08), 900, 5000) * ex(.08, .015)), (.3, bp(crackle(.3, 90, .004), 1500, 6000) * ex(.3, .15) * .7)), 2)
S['splat'] = sat(mix((0, lp(noise(.5), 1800) * ex(.5, .13, .02) * lfo(.5, 22, .6) * 1.2), (0, sw(.3, 420, 160) * ex(.3, .09) * .7), (.1, bp(crackle(.4, 120, .01), 400, 2000) * ex(.4, .2) * .8)), 2)
S['spit'] = sat(mix(*[(i * .14, mix((0, bp(noise(.16), 700, 3500) * ex(.16, .04, .01)), (0, sw(.16, 900, 300) * ex(.16, .04) * .6))) for i in range(3)]), 1.8)
d = 1.5; g = sw(d, 300, 620, 'saw', .5) * .5 + sw(d, 452, 930, 'saw', .5) * .5
S['ghost'] = sat((bp(g, 500, 1600) * 1.4 + bp(noise(d), 700, 2000) * .3) * np.minimum(1, t(d) / .25) * np.minimum(1, (d - t(d)) / .4) * lfo(d, 5.5, .35), 1.6)
S['wail'] = sat(mix((0, bp(sw(.9, 1400, 380, 'saw') + sw(.9, 2100, 560, 'saw'), 400, 3000) * ex(.9, .3, .02) * .9), (0, bp(noise(.6), 500, 4000) * ex(.6, .15)), (0, sw(.4, 260, 90) * ex(.4, .12) * .8)), 2)
d = 1.4; S['spin'] = sat(mix((0, bp(sw(d, 300, 1500, 'saw', .6), 300, 4000) * lfo(d, 26, .7) * np.minimum(1, t(d) / .1) * np.minimum(1, (d - t(d)) / .2) * .8), (0, hp(crackle(d, 180, .003), 2000) * .9)), 1.8)
d = 1.6; S['wind'] = sat(bp(noise(d), 350, 2400) * np.minimum(1, t(d) / .3) * np.minimum(1, (d - t(d)) / .6) * lfo(d, 2.2, .4) * 1.6 + hp(noise(d), 3500) * np.minimum(1, t(d) / .3) * np.minimum(1, (d - t(d)) / .6) * .25, 1.6)
d = 1.2; r = sw(d, 110, 240, 'saw', .5); S['roar'] = sat(mix((0, (lp(r, 2200) * 1.2 + bp(noise(d), 300, 1800) * .5) * np.minimum(1, t(d) / .05) * np.minimum(1, (d - t(d)) / .3) * lfo(d, 38, .35)), (0, bp(noise(.1), 500, 4000) * ex(.1, .02))), 3)
d = 2.0; S['jet'] = sat(mix((0, bp(noise(d), 300, 3500) * np.minimum(1, t(d) / .12) * np.minimum(1, (d - t(d)) / .6) * (.8 + .2 * crackle(d, 300)) * 1.3), (0, sw(d, 400, 1300, 'saw', .4) * np.minimum(1, t(d) / .12) * np.minimum(1, (d - t(d)) / .6) * .15), (0, bp(noise(.12), 500, 5000) * ex(.12, .025) * 1.2)), 2)
S['shield'] = sat(mix((0, sw(.5, 600, 1200) * ex(.5, .18, .03) * .5), (0, sw(.5, 900, 1800) * ex(.5, .18, .03) * .3), (0, hp(noise(.5), 3000) * ex(.5, .15, .05) * .3)), 1.5)
S['boost'] = sat(mix((0, bp(noise(.6), 400, 3000) * ex(.6, .2, .04) * 1.1), (0, sw(.5, 300, 1100, 'saw', .5) * ex(.5, .18, .03) * .25)), 1.8)
S['flip'] = sat(mix((0, bp(noise(.5), 600, 5000) * ex(.5, .16) * (.5 + .5 * crackle(.5, 600))), (0, sw(.2, 500, 200) * ex(.2, .05))), 2)
# --- recorded sounds (CC0, see CREDITS) replace the synthesized gunfire, hits, crashes and explosions
import os
REC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'rec')
def ld(name):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(REC, name), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True); x = np.frombuffer(r.stdout, np.float32).astype(float); return x / (np.max(np.abs(x)) + 1e-9)
def trim(x, d, a=0.0, fade=.03):
    x = x[n(a):n(a) + n(d)].copy(); f = min(len(x), n(fade)); x[-f:] *= np.linspace(1, 0, f) ** 2; return x
def lay(*parts):
    L = max(n(o) + len(p) for o, p in parts); y = np.zeros(L)
    for o, p in parts: y[n(o):n(o) + len(p)] += p
    return y
if os.path.isdir(REC):
    mg = ld('machinegun.opus'); env = np.convolve(np.abs(mg), np.ones(n(.004)) / n(.004), 'same'); th = env.max() * .35; ons = []; i = 0
    while i < len(env):
        if env[i] > th: ons.append(i); i += n(.045)
        else: i += 1
    # pick the three loudest clean rounds; each one is cut just before the next round fires, then given a short room tail
    cand = sorted(range(2, len(ons) - 2), key=lambda k: -np.max(np.abs(mg[ons[k]:ons[k + 1]])))[:3]
    for j, k in enumerate(cand):
        a0 = ons[k] - n(.003); shot = mg[a0:ons[k + 1] - n(.004)].copy(); shot *= np.linspace(1, .55, len(shot))
        tail = bp(noise(.16), 300, 2600) * ex(.16, .045, .001) * .22 + np.sin(2 * np.pi * 90 * t(.16)) * ex(.16, .02) * .35
        S['gat%d' % (j + 1)] = sat(lay((0, shot * 1.1), (len(shot) / SR - .004, tail)), 1.7)
    S['hit1'] = trim(ld('impact-1.opus'), .2); S['hit2'] = trim(ld('impact-2.opus'), .22); S['hit3'] = trim(ld('bfh1_metal_hit_01.opus'), .22)
    S['crash1'] = trim(ld('metal_02.opus'), .3); S['crash2'] = sat(lay((0, trim(ld('metal_03.opus'), .36)), (0, S['crash2'][:n(.36)] * .4)), 1.4)
    S['crash3'] = sat(lay((0, trim(ld('metal_04.opus'), .8)), (.03, trim(ld('bfh1_glass_breaking_02.opus'), .39) * .6)), 1.3)
    S['crash4'] = sat(lay((0, trim(ld('metal_05.opus'), .84)), (.02, trim(ld('bfh1_glass_breaking_01.opus'), .76) * .55), (0, S['crash4'][:n(.5)] * .35)), 1.3)
    S['boom1'] = sat(lay((0, trim(ld('explosion-w1.opus'), 1.3, fade=.3)), (0, S['boom1'] * .3)), 1.3)
    S['boom2'] = sat(lay((0, trim(ld('explosion-w2.opus'), 1.3, fade=.3)), (0, S['boom2'] * .3)), 1.3)
    S['boom3'] = trim(ld('explosion-t1.opus'), .6, fade=.15)
    S['wall'] = sat(lay((0, trim(ld('metal_06.opus'), .55)), (0, S['wall'] * .4)), 1.3)
    # weapons, specials and thumps: recorded launches, cannons and falling metal instead of synth
    S['missile'] = sat(lay((0, trim(ld('fw_01.opus'), .7, fade=.2)), (0, trim(ld('cannon_03.opus'), .3) * .5)), 1.3)
    S['salvo'] = sat(lay(*[(i * .09, trim(ld('fw_02.opus'), .5, fade=.2) * (.9 - i * .1)) for i in range(4)]), 1.3)
    S['toomp'] = trim(ld('cannon_03.opus'), .45, fade=.15)
    S['thunk'] = sat(lay((0, trim(ld('cannon_04.opus'), .45, fade=.15)), (0, trim(ld('metal_hit_02.opus'), .3) * .5)), 1.3)
    S['fwpop'] = sat(lay((0, trim(ld('fw_02.opus'), .75, fade=.25)), (.05, S['fwpop'] * .25)), 1.3)
    S['pound'] = sat(lay((0, trim(ld('cannon_02.opus'), .9, fade=.3)), (0, trim(ld('metal_06.opus'), .5) * .5)), 1.4)
    S['thud'] = trim(ld('metal_hit_04.opus'), .3, fade=.08)
    S['wheel'] = sat(lay((0, trim(ld('bfh1_metal_falling_03.opus'), .42, fade=.1)), (0, trim(ld('metal_hit_02.opus'), .2) * .6)), 1.3)
    S['flip'] = trim(ld('bfh1_metal_falling_01.opus'), .9, fade=.25)
    S['flame'] = trim(ld('flame-thrower.opus'), .8, fade=.2)
# --- a cartoon spring: a fast rising twang with a wobble
bo = t(.55); S['boing'] = sat(mix((0, np.sin(2 * np.pi * np.cumsum(260 + 520 * (1 - np.exp(-bo / .05)) + 90 * np.sin(2 * np.pi * 14 * bo) * np.exp(-bo / .2)) / SR) * ex(.55, .2, .004) * .9), (0, bp(noise(.05), 2000, 7000) * ex(.05, .008) * .5)), 1.6)
# --- pack: one sprite file with silent gaps, plus a JSON index
GAP = n(.15); idx = {}; out = [np.zeros(GAP)]; pos = GAP
for k, x in S.items():
    # phone EQ: anything that is mostly rumble gets its mids pushed up so it still hits on a small speaker
    F = np.abs(np.fft.rfft(x)) ** 2; fr = np.fft.rfftfreq(len(x), 1 / SR)
    if F[fr < 450].sum() / F.sum() > .4: x = sat(.3 * x / np.max(np.abs(x)) + 1.5 * hp(x, 500) / np.max(np.abs(x)), 1.6)
    x = x / (np.max(np.abs(x)) + 1e-9) * .92; f = n(.006); x[-f:] *= np.linspace(1, 0, f)
    idx[k] = [round(pos / SR, 4), round(len(x) / SR, 4)]; out += [x, np.zeros(GAP)]; pos += len(x) + GAP
pcm = (np.concatenate(out) * 32767).astype(np.int16)
w = wave.open('sfx.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'sfx.wav', '-ac', '1', '-ar', '32000', '-b:a', '80k', '../sfx2.mp3'], check=True)
json.dump(idx, open('sfx.json', 'w')); print(len(S), 'sounds', round(len(pcm) / SR, 1), 's')
