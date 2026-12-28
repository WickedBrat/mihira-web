"""Keys the green phone screen out of the Gemini close-up and reframes it to 1080x1920 with alpha.
Usage: python3 key_phone.py <phone.mp4>. Writes public/clips/phone.webm."""
import subprocess, sys, os
import numpy as np
START, DUR, W, H = 1.25, 4.6, 720, 1280
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public/clips/phone.webm')
rd = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', str(START), '-t', str(DUR), '-i', sys.argv[1], '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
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
