import numpy as np, subprocess, wave, sys
from scipy.signal import butter, sosfilt, lfilter
SR=24000; rng=np.random.default_rng(3)
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'bandpass',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,'lowpass',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'highpass',fs=SR,output='sos'),x)
def engine(rpm, load, cyl=8, cycles=None, dur=1.2):
    fire = rpm/60*cyl/2                       # firing pulses per second
    per = SR/fire; N = int(round(dur*fire)); L = int(round(N*per)); per = L/N
    x = np.zeros(L); # V8 cross-plane: uneven pulse strengths give the burble
    pat = np.array([1,.72,.9,.66,1.05,.7,.95,.62]) if cyl==8 else np.ones(cyl)
    k = np.arange(int(per*.9))
    for i in range(N):
        a = pat[i%len(pat)] * (1 + rng.normal(0,.08)); o = int(i*per + rng.normal(0, per*.015)) % L
        tau = per*(.18 + .12*load); pulse = (np.exp(-k/tau) * (1 - np.exp(-k/3))) * a
        pulse += rng.normal(0,1,len(k)) * np.exp(-k/(per*.06)) * .35 * a * (.5+load)
        idx = (o + k) % L; np.add.at(x, idx, pulse)
    # periodic filtering: run three copies through, keep the middle so the loop is seamless
    y = np.tile(x,3)
    pipe = int(SR/ (180+rpm*.04))             # exhaust pipe comb resonance
    y = y + .55*np.roll(y, pipe) - .25*np.roll(y, 2*pipe)
    body = lp(y, 900 + 1800*load + rpm*.25, 2) + .6*bp(y, 300, 1400 + rpm*.2, 2)
    rasp = hp(y, 1800) * (.08 + .25*load)
    intake = bp(rng.normal(0,1,len(y)), 600, 3000) * .02*(1+load) * (1+.6*np.tile(np.sin(np.linspace(0,2*np.pi*N,L,endpoint=False)),3))
    z = np.tanh((body + rasp + intake) * 1.5)[L:2*L]
    return z/np.max(np.abs(z))*.9
# three seamless loops (idle, mid, high revs) in one small WAV; WAV keeps the loop points sample-exact
if __name__ == '__main__':
    import json
    parts, idx, pos = [], {}, 0
    for name, rpm, ld in [('lo', 1100, .25), ('mid', 2600, .7), ('hi', 5200, 1)]:
        e = engine(rpm, ld); idx[name] = [pos, len(e), rpm]; parts.append(e); pos += len(e)
    a = (np.concatenate(parts) * 32767).astype(np.int16)
    w = wave.open('../eng.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(a.tobytes()); w.close()
    print(json.dumps(idx))
