"""Keys the green phone screen out of the Gemini close-ups and reframes them to 1080x1920 with alpha.
Usage: python3 key_phone.py <in.mp4> <out name> <start:end[:speed]>... Writes public/clips/<out name>.webm."""
import os, subprocess, sys
import numpy as np
W, H = 720, 1280
src, name, parts = sys.argv[1], sys.argv[2], [[float(x) for x in p.split(':')] for p in sys.argv[3:]]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), f'public/clips/{name}.webm')
f = ';'.join(f'[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{(v or [1])[0]}[p{i}]' for i, (a, b, *v) in enumerate(parts))
f += ';' + ''.join(f'[p{i}]' for i in range(len(parts))) + f'concat=n={len(parts)},fps=24'
rd = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-filter_complex', f, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
# frame: scale 1.98 = 1.5 (720 to 1080) x 1.32, phone top near y 560
wr = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-vf', 'crop=546:970:87:62,scale=1080:1920:flags=lanczos',
    '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '16', '-deadline', 'realtime', '-cpu-used', '6', '-row-mt', '1', '-g', '12', '-auto-alt-ref', '0', out], stdin=subprocess.PIPE)
while len(b := rd.stdout.read(W * H * 3)) == W * H * 3:
    f = np.frombuffer(b, 'u1').reshape(H, W, 3).astype(np.int32); rgba = np.full((H, W, 4), 255, 'u1'); rgba[..., :3] = f
    box = (slice(330, 990), slice(195, 525)); g = f[box]; m = np.maximum(g[..., 0], g[..., 2]); d = g[..., 1] - m
    rgba[box][..., 3] = np.clip(255 - (d - 12) * 255 / 90, 0, 255)
    for reg in (box, (slice(150, 1100), slice(500, W))):  # take green spill off phone edges and the right hand
        p = f[reg]; rgba[reg][..., 1] = np.minimum(p[..., 1], (p[..., 0] + p[..., 2]) // 2)
    wr.stdin.write(rgba.tobytes())
wr.stdin.close(); wr.wait()
