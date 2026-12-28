"""Soundtrack for the live-action version (public/mix-real.wav). Voices and room sound come from the
Gemini clips; piano, tanpura, typing and the end bell are synthesised. Usage: python3 sound_real.py <clips dir>"""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from synth import SR, bell, chirp, clink, drum, fade, filt, hall, noise, norm, piano, pluck, rng, tt

here = os.path.dirname(os.path.abspath(__file__)); clips = sys.argv[1]
shots = json.load(open(f'{here}/src/timing-real.json')); S, D, s = {}, {}, 0.0
for sh in shots: S[sh['id']] = s; D[sh['id']] = sh['dur']; s += sh['dur']
N = int(round(s * SR)); fx, mus, vox, amb = (np.zeros((N, 2)) for _ in range(4))
def put(bus, at, x, gain=1.0, pan=0.0):
    i = int(at * SR); x = x[:max(0, N - i)]
    bus[i:i + len(x), 0] += x * gain * np.cos((pan + 1) * np.pi / 4); bus[i:i + len(x), 1] += x * gain * np.sin((pan + 1) * np.pi / 4)
def clip(name, a, b, af='anull'):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), '-t', str(b - a), '-i', f'{clips}/{name}.mp4', '-af', af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, 'f4').astype(float)
env = np.zeros(N)
def say(name, a, b, at, pan=0.0, af='anull', wet=0.0):
    v = filt(clip(name, a, b, af), 'high', 80); loud = v[np.abs(v) > .1 * np.abs(v).max()]
    v = fade(np.tanh(v * .2 / np.sqrt((loud ** 2).mean())), .05, .12); i = int(at * SR); env[i:i + len(v)] = 1
    put(vox, at, hall(v, 1.4, wet) if wet else v, 1.0, pan)
def room(name, a, shot, d, gain, at=0.0): put(amb, S[shot] + at, fade(clip(name, a, a + d), .04, .04), gain)

# live-action sound: quiet stretches of each clip as room tone, spoken lines levelled on top
MAA = 'aresample=48000,asetrate=44160,aresample=48000,atempo=1.08696'  # her dinner line sits higher than in the kitchen
say('dinner', 1.45, 2.85, S['dinner'] + .2, -.25, MAA); say('dinner', 3.45, 5.0, S['dinner'] + 2.2, .3)
room('dinner', 5.1, 'dinner', 4.6, 1.0)
for a, b in [(1.7, 3.35), (4.1, 5.65), (6.85, 8.6)]: say('bedroom', a, b, S['bedroom'] + a - 1.6, -.2)
room('bedroom', 0, 'bedroom', 1.6, 1.0); room('bedroom', 3.4, 'bedroom', .7, 1.0, 1.75); room('bedroom', 5.7, 'bedroom', 1.1, 1.0, 4.1)
for a, b in [(1.58, 4.95), (5.3, 6.6)]: say('kitchen', a, b, S['kitchen'] + a - 1.4, -.3)
room('kitchen', 6.65, 'kitchen', 1.8, 1.0, 5.0)
room('terrace', 3.0, 'terrace', D['terrace'], 1.0)
say('arjuna', .95, 3.1, S['arjuna'] + .35, wet=.12); say('arjuna', 5.78, 7.4, S['arjuna'] + 2.8, wet=.12)
room('reading', 5.0, 'reading', 3.8, 1.0)
say('morning', 1.75, 2.5, S['morning'] + .25); say('morning', 4.5, 5.2, S['morning'] + 3.0); say('morning', 7.95, 9.3, S['morning'] + 4.05)
room('morning', 2.5, 'morning', 2.0, 1.0, 1.0)
for n, sec, g in [('dinner', D['dinner'], .012), ('bedroom', D['bedroom'], .010), ('kitchen', D['kitchen'], .012), ('morning', D['morning'], .010)]:
    put(amb, S[n], fade(norm(filt(noise(sec), 'low', 420)), .06, .06), g)
# phone and Mihira shots
p = S['terrace'] + 1.6
put(fx, p + .1, clink(5200, .05), .04); put(fx, p + 1.75, clink(5200, .05), .04); put(fx, p + 4.22, filt(clink(2400, .09), 'low', 3000), .12)
m = S['mihira']; at = .95
while at < 3.3: put(fx, m + at, filt(noise(.022) * np.exp(-tt(.022) * 220), 'band', [1800, 5200]), .035 * rng.uniform(.7, 1.1), .1); at += rng.uniform(.045, .085)
put(fx, m + 3.7, clink(880, 1.6, (1, 1.5, 2, 3)), .10)
r = tt(1.1); put(fx, m + D['mihira'] - 1.0, fade(norm(filt(noise(1.1), 'band', [300, 2600])) * (r / 1.1) ** 3, .05, .12), .07)
a = S['arjuna']
for x, g in [(0, .4), (2.55, .3)]: put(fx, a + x, drum(), g)
put(amb, a, fade(norm(filt(noise(D['arjuna']), 'band', [180, 700])), .5, .5), .03)
for x in (.9, 1.4, 1.52, 2.4, 2.52): put(fx, S['morning'] + x, chirp(rng.uniform(3300, 3900), rng.uniform(4300, 5200), .09), .016, .6)
# music
SA = 138.59
for sh, notes in [('dinner', [(3.75, .5)]), ('bedroom', [(.05, .5), (2.4, .594), (5.1, .445)]), ('kitchen', [(.05, .5), (3.75, .4)]), ('terrace', [(.1, .5), (1.6, .375), (3.3, .334)])]:
    for x, ratio in notes: put(mus, S[sh] + x, piano(SA * ratio * 2), .13, -.1); put(mus, S[sh] + x, piano(SA * ratio), .12, .1)
stop = S['end'] - .02; at, i = m + .1, 0; strings = [SA * .75, SA, SA, SA / 2]
while at < stop - .3:
    put(mus, at, pluck(strings[i % 4]), np.interp(at, [m, a, S['reading'], S['morning'], S['end']], [.05, .15, .13, .08, .09]), [-.4, -.1, .15, .35][i % 4]); at += [.82, .62, .62, 1.05][i % 4]; i += 1
pad = tt(stop - a); f = lambda q: np.sin(2 * np.pi * SA * q * pad + .6 * np.sin(2 * np.pi * .23 * pad))
put(mus, a, fade(f(1) + .7 * f(1.5) + .4 * f(2) + .25 * f(2.5), 1.2, .05), .022)
wet = lambda b, sec, w: np.stack([hall(b[:, c], sec, w) for c in (0, 1)], 1)
bus = wet(mus, 2.8, .35) + wet(fx, 1.2, .12) + amb
bus[int(stop * SR):] *= np.linspace(1, 0, N - int(stop * SR))[:, None] ** 60
bl = np.zeros((N, 2)); put(bl, S['end'] + .25, bell(415), .3); bus += wet(bl, 3, .4)
env = filt(np.pad(env, (0, SR)), 'low', 3, 1)[:N]
mix = np.tanh((bus * (1 - .45 * np.clip(env, 0, 1))[:, None] + vox * .95) * 1.25) / 1.05
wavfile.write(f'{here}/public/mix-real.wav', SR, (np.clip(mix, -1, 1) * 32000).astype(np.int16))
print('mix', N / SR, 's, peak', round(np.abs(mix).max(), 3))
