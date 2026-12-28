"""Small synthesised instruments and effects shared by sound.py and sound_real.py."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly

SR = 48000
rng = np.random.default_rng(7)

def filt(x, kind, f, order=2):
    return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x)
def noise(sec): return rng.standard_normal(int(sec * SR))
def tt(sec): return np.arange(int(sec * SR)) / SR
def fade(x, a=0.3, b=0.3):
    x = x.copy(); a, b = int(a * SR), int(b * SR)
    if a: x[:a] *= np.linspace(0, 1, a) ** 2
    if b: x[-b:] *= np.linspace(1, 0, b) ** 2
    return x
def norm(x, peak=1.0): return x / (np.abs(x).max() + 1e-9) * peak

def clink(f=2100, d=0.7, ratios=(1, 1.51, 2.32, 3.13, 4.2)):
    t = tt(d); return norm(sum(np.sin(2 * np.pi * f * r * t + k) * np.exp(-t * (7 + 4 * k)) / (k + 1) for k, r in enumerate(ratios)))
def piano(f, d=5.0):
    t = tt(d); x = sum(np.sin(2 * np.pi * f * k * np.sqrt(1 + 0.0004 * k * k) * t) * np.exp(-t * (0.7 + 0.45 * k)) / k ** 1.5 for k in range(1, 9))
    x *= 1 - np.exp(-t * 90); return norm(filt(x, 'low', 1900))
def pluck(f, d=5.5):
    # tanpura string: bright partials bloom one after another (jivari)
    t = tt(d); x = np.zeros_like(t)
    for k in range(1, 26):
        if f * k > 9000: break
        bloom = np.exp(-((t - 0.05 * k) ** 2) / (2 * (0.25 + 0.03 * k) ** 2)) * 0.9 + np.exp(-t * (0.5 + 0.10 * k)) * 0.5
        x += np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6)) * bloom / k ** 0.8 * (1 - np.exp(-t * 60))
    return norm(fade(x, 0.004, 0.8))
def bell(f, d=4.5):
    t = tt(d); return norm(sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * q) for r, a, q in [(0.5, .5, .5), (1, 1, .8), (1.19, .5, 1.1), (1.5, .35, 1.4), (2, .6, 1.6), (2.66, .3, 2.4), (3.4, .2, 3.5)]) * (1 - np.exp(-t * 400)))
def chirp(f0, f1, d): t = tt(d); return np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, len(t))) / SR) * np.sin(np.pi * t / d) ** 2
def drum(d=1.6): t = tt(d); return norm(np.sin(2 * np.pi * (48 * t + 26 * (1 - np.exp(-t * 18)) / 18 * 3)) * np.exp(-t * 3.2) + 0.2 * filt(noise(d), 'low', 300) * np.exp(-t * 18))
def hall(x, sec=2.4, wet=0.3):
    t = tt(sec); ir = filt(noise(sec), 'low', 4200) * np.exp(-t * 6.9 / sec); ir /= np.sqrt((ir ** 2).sum())
    return x + wet * fftconvolve(x, ir)[:len(x)]
