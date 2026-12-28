"""Builds the soundtrack (public/mix.wav) from src/timing.json. Everything is synthesised here except
the voice lines, which are read from voices/<line id>.wav when present."""
import json, os
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from synth import SR, bell, chirp, clink, drum, fade, filt, hall, noise, norm, piano, pluck, rng, tt

here = os.path.dirname(os.path.abspath(__file__))
shots = json.load(open(f'{here}/src/timing.json'))
start, s = {}, 0.0
for sh in shots:
    start[sh['id']] = s
    s += sh['dur']
N = int(round(s * SR))
dur = {sh['id']: sh['dur'] for sh in shots}

amb, fx, mus, vox = (np.zeros((N, 2)) for _ in range(4))
def put(bus, at, x, gain=1.0, pan=0.0):
    i = int(at * SR); x = x[:max(0, N - i)]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    bus[i:i + len(x), 0] += x * gain * l; bus[i:i + len(x), 1] += x * gain * r


S = start
# dinner
put(amb, 0, fade(norm(filt(noise(dur['dinner']), 'low', 420)), .01, .1), .022)
for i in range(int(dur['dinner'])): put(fx, .55 + i, clink(3600, .06), .03, .5)
put(fx, .02, clink(1900), .13, .2); put(fx, dur['dinner'] - 1.35, clink(1500, .9), .1, .1)
# bedroom: ceiling fan and crickets
d = dur['bedroom']; t = tt(d)
put(amb, S['bedroom'], fade(norm(filt(noise(d), 'low', 260)) * (1 + .35 * np.sin(2 * np.pi * 2.3 * t)), .15, .15), .035)
put(amb, S['bedroom'], fade(np.sin(2 * np.pi * 4350 * t) * (np.sin(2 * np.pi * 21 * t) > 0) * (np.sin(2 * np.pi * .85 * t) > .25), .2, .2), .006, -.6)
# kitchen: tube hum, simmering cooker, vessels
d = dur['kitchen']; t = tt(d); k = S['kitchen']
put(amb, k, fade(np.sin(2 * np.pi * 100 * t) + .4 * np.sin(2 * np.pi * 200 * t), .05, .1), .008)
put(amb, k, fade(norm(filt(noise(d), 'band', [2500, 7000])) * (.7 + .3 * np.sin(2 * np.pi * .6 * t)), .2, .15), .018, -.4)
for a, f, g in [(.1, 1250, .10), (.32, 1700, .06), (2.05, 980, .07), (3.85, 1400, .11), (4.0, 2050, .05)]: put(fx, k + a, clink(f, .8), g, -.55)
# terrace: the city far below
d = dur['terrace'] + .4
put(amb, S['terrace'], fade(norm(filt(noise(d), 'low', 170)), .3, .5), .06); put(amb, S['terrace'], fade(norm(filt(noise(d), 'band', [500, 900])), .6, .6), .006)
put(fx, S['terrace'] + 1.75, clink(5200, .05), .04); put(fx, S['terrace'] + 2.75, clink(5200, .05), .04); put(fx, S['terrace'] + 4.0, filt(clink(2400, .09), 'low', 3000), .12)
# mihira: typing, send
m = S['mihira']; at = .95
while at < 3.3: put(fx, m + at, filt(noise(.022) * np.exp(-tt(.022) * 220), 'band', [1800, 5200]), .035 * rng.uniform(.7, 1.1), .1); at += rng.uniform(.045, .085)
put(fx, m + 3.7, clink(880, 1.6, (1, 1.5, 2, 3)), .10)
r = tt(1.1); put(fx, m + dur['mihira'] - 1.0, fade(norm(filt(noise(1.1), 'band', [300, 2600])) * (r / 1.1) ** 3, .05, .12), .07)
# arjuna: distant war drums, wind
a = S['arjuna']
for x, g in [(0, .42), (1.35, .2), (2.7, .36), (4.05, .2)]: put(fx, a + x, drum(), g)
put(amb, a, fade(norm(filt(noise(dur['arjuna']), 'band', [180, 700])), .5, .5), .03)
# morning birds
b = S['morning']
for x in (.1, .5, .62, 1.3, 1.42, 1.54, 2.75, 2.9): put(fx, b + x, chirp(rng.uniform(3300, 3900), rng.uniform(4300, 5200), .09), .022, rng.uniform(.2, .8))
put(amb, b, fade(norm(filt(noise(dur['morning']), 'low', 500)), .3, .02), .014); put(fx, b + 1.05, clink(1500, .7), .07, .1)

# music: a few low piano notes while he is stuck, tanpura from the moment he opens the app
SA = 138.59
for sh, notes in [('dinner', [(3.05, .5)]), ('bedroom', [(.1, .5), (2.6, .594), (4.8, .445)]), ('kitchen', [(.1, .5), (2.4, .594), (4.5, .4)]), ('terrace', [(.1, .5), (1.6, .375)])]:
    for x, ratio in notes: put(mus, S[sh] + x, piano(SA * ratio * 2), .13, -.1); put(mus, S[sh] + x, piano(SA * ratio), .12, .1)
stop = S['end'] - .02
at, i = S['mihira'] + .1, 0
strings = [SA * .75, SA, SA, SA / 2]
while at < stop - .3:
    level = np.interp(at, [S['mihira'], S['arjuna'], S['reading'], S['morning'], S['end']], [.05, .15, .13, .08, .09])
    put(mus, at, pluck(strings[i % 4]), level, [-.4, -.1, .15, .35][i % 4]); at += [.82, .62, .62, 1.05][i % 4]; i += 1
pad = tt(stop - a); f = lambda r: np.sin(2 * np.pi * SA * r * pad + .6 * np.sin(2 * np.pi * .23 * pad))
put(mus, a, fade(f(1) + .7 * f(1.5) + .4 * f(2) + .25 * f(2.5), 1.2, .05), .022)
bus = np.stack([hall(mus[:, c], 2.8, .35) for c in (0, 1)], 1) + np.stack([hall(fx[:, c], 1.2, .12) for c in (0, 1)], 1) + amb
bus[int(stop * SR):] *= np.linspace(1, 0, N - int(stop * SR))[:, None] ** 60   # hard cut to black
bl = np.zeros((N, 2)); put(bl, S['end'] + .25, bell(415), .3); bus += np.stack([hall(bl[:, c], 3, .4) for c in (0, 1)], 1)

# voices
PAN = {'maa': -.35, 'meera': .35, 'rohan': 0}
env = np.zeros(N); mouth = {}
for sh in shots:
    for ln in sh['lines']:
        p = f"{here}/voices/{ln['id']}.wav"
        if not os.path.exists(p): continue
        sr, v = wavfile.read(p); v = v.astype(float)
        if v.ndim > 1: v = v.mean(1)
        v = resample_poly(v, SR, sr) if sr != SR else v
        v = filt(v, 'high', 90); v = norm(v); rms = np.sqrt((v[np.abs(v) > .05] ** 2).mean()); v = np.tanh(v * (.2 / rms) * 1.3) / 1.3
        at = S[sh['id']] + ln['at']
        room = hall(v, .5, .10) if ln['who'] != 'rohan' or sh['id'] == 'morning' else hall(v, 1.6, .12)
        put(vox, at, room, 1.0, PAN.get(ln['who'], 0)); i = int(at * SR); env[i:i + len(v)] = 1
        if sh['id'] == 'morning':
            for f in range(int(len(v) / SR * 30) + 1):
                w = v[int(f * SR / 30):int((f + 1) * SR / 30)]
                if len(w): mouth[int(round(ln['at'] * 30)) + f] = round(float(min(1, np.sqrt((w ** 2).mean()) * 3.6)), 3)
env = filt(np.pad(env, (0, SR)), 'low', 3, 1)[:N]
mix = bus * (1 - .5 * np.clip(env, 0, 1))[:, None] + vox * .9
mix = np.tanh(mix * 1.25) / 1.05
wavfile.write(f'{here}/public/mix.wav', SR, (np.clip(mix, -1, 1) * 32000).astype(np.int16))
print('mix', N / SR, 's peak', np.abs(mix).max())
json.dump(mouth, open(f'{here}/src/mouth.json', 'w'))
