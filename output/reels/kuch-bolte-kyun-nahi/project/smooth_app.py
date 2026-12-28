"""Turns the raw screen recording of the real Guidance answer into two smooth clips.
Every pixel comes from the recording: we measure how far each frame is scrolled, then replay the
frames along an eased scroll. The red recording dot is painted out. Writes public/clips/app_answer.mp4
and app_source.mp4. Usage: python3 smooth_app.py <recording.mp4>"""
import os, subprocess, sys
import numpy as np
SRC, W, H, FPS = sys.argv[1], 1180, 2556, 24
TOP, BOTTOM = 215, 2030  # scrolling area between the status bar and the question box
here = os.path.dirname(os.path.abspath(__file__))

def offsets(start, dur):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(dur), '-i', SRC, '-vf', 'fps=60,crop=1000:1600:90:420,scale=12:1600:flags=area,format=gray', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, 'u1').reshape(-1, 1600, 12).astype('f4')
    c = np.cumsum(np.pad(a, ((0, 0), (20, 20), (0, 0)), mode='edge'), 1); a = a[:, :] - (c[:, 40:] - np.pad(c, ((0, 0), (1, 0), (0, 0)))[:, :-41]) / 41
    off = [0]
    for p, q in zip(a, a[1:]):
        if np.abs(p - q).mean() < .15: off.append(off[-1]); continue
        err = lambda d: np.abs(q[:1600 - d] - p[d:] if d >= 0 else q[-d:] - p[:1600 + d]).mean()
        off.append(off[-1] + min((err(d), abs(d), d) for d in range(-160, 161))[2])
    return np.array(off)

def grab(start, idx):
    want, out = set(idx), {}
    rd = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', str(start), '-i', SRC, '-vf', 'fps=60', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    for i in range(max(want) + 1):
        b = rd.stdout.read(W * H * 3)
        if i in want: out[i] = np.frombuffer(b, 'u1').reshape(H, W, 3)
    rd.kill(); return out

ease = lambda x: x * x * x * (x * (6 * x - 15) + 10)
def scroll(keys, n):  # keys: (time, offset), held flat or eased between
    t = np.arange(n) / FPS; y = np.full(n, float(keys[0][1]))
    for (t0, y0), (t1, y1) in zip(keys, keys[1:]): y = np.where(t >= t0, y0 + (y1 - y0) * ease(np.clip((t - t0) / (t1 - t0), 0, 1)), y)
    return y

def clip(name, start, off, path, lead=None):
    idx = [int(np.abs(off - y).argmin()) for y in path]; fr = grab(start, idx); still = fr[idx[-1]]
    wr = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '13', '-g', '12', '-pix_fmt', 'yuv420p', f'{here}/public/clips/{name}.mp4'], stdin=subprocess.PIPE)
    def dot(f): f[62:112, 345:412] = 0; return f
    for k, (i, y) in enumerate(zip(idx, path)):
        d = int(round(y - off[i])); f = still.copy(); f[:TOP] = fr[i][:TOP]; f[TOP:BOTTOM] = fr[i][TOP + d:BOTTOM + d]
        f[BOTTOM:BOTTOM + 12] = fr[i][BOTTOM:BOTTOM + 12]
        if lead is not None:
            a = ease(np.clip((k - lead[0]) / 8, 0, 1)); g = lead[1][min(k, len(lead[1]) - 1)]
            if a < 1: f = (g * (1 - a) + f * a).astype('u1')
        wr.stdin.write(dot(f).tobytes())
    wr.stdin.close(); wr.wait(); print(name, len(path) / FPS, 's, largest nudge', max(abs(y - off[i]) for i, y in zip(idx, path)))

# 1: "Tracing the texts", then question and answer, then down to the practice
off = offsets(9, 9); q = off[0]; end = off[int(8.5 * 60)]
w = grab(1, range(0, 60, 1)); wait = [w[int(k * 2.5)] for k in range(24)]
clip('app_answer', 9, off, scroll([(0, q), (3.9, q), (5.5, end)], int(7.6 * FPS)), (20, wait))
# 2: the Gita 13.9 source he opens further down
off = offsets(33.2, 1.6)
clip('app_source', 33.2, off, scroll([(0, off[0]), (.15, off[0]), (1.5, off[0] + 140)], int(3.4 * FPS)))
