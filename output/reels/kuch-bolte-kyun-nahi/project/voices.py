"""Records the spoken lines with Kokoro-82M (Apache 2.0) into voices/. Usage: voices.py <model dir> [take dir]
Lines are written in Devanagari so the Hindi pronunciation is right."""
import json, os, sys
import numpy as np, onnxruntime as ort, soundfile as sf
import espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
from misaki import espeak

EspeakWrapper.set_library(espeakng_loader.get_library_path())
EspeakWrapper.set_data_path(espeakng_loader.get_data_path())

md = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__))
outd = sys.argv[2] if len(sys.argv) > 2 else f'{here}/voices'; os.makedirs(outd, exist_ok=True)
vocab = json.load(open(f'{md}/tok.json'))['model']['vocab']
sess = ort.InferenceSession(f'{md}/model.onnx', providers=['CPUExecutionProvider'])
g2p = espeak.EspeakG2P(language='hi')
style = lambda v: np.fromfile(f'{md}/{v}.bin', dtype=np.float32).reshape(-1, 1, 256)
# id: (text, voice mix, speed, pitch) — pitch < 1 makes the voice deeper and older
MAA, MEERA, ROHAN = {'hf_beta': 1}, {'hf_alpha': 1}, {'hm_omega': .5, 'hm_psi': .5}
LINES = {
    'maa1': ('तू कुछ बोलता क्यों नहीं?', MAA, .98, .90), 'meera1': ('तुम कुछ बोलते क्यों नहीं?', MEERA, .98, 1.03),
    'meera2': ('दो दिन घर जाना था बस.', MEERA, .97, 1.03), 'meera3': ('मैंने कब कहा उनसे लड़ो?', MEERA, 1.0, 1.03), 'meera4': ('एक बार... मेरे लिए बोल देते.', MEERA, .92, 1.03),
    'maa2': ('सब कहते थे, शादी के बाद बेटा बदल जाता है.', MAA, .92, .90), 'maa3': ('मैंने नहीं माना था.', MAA, .82, .90),
    'rohan1': ('अर्जुन भी यहीं रुक गया था.', ROHAN, .88, .97), 'rohan2': ('दोनों तरफ़, अपने ही थे.', ROHAN, .84, .97),
    'ending': ('माँ, मीरा, मुझे कुछ कहना है.', ROHAN, .8, .97),
}
for k, (text, mix, speed, pitch) in LINES.items():
    ph = g2p(text); ph = ph[0] if isinstance(ph, tuple) else ph
    ids = [vocab[c] for c in ph if c in vocab]; miss = [c for c in ph if c not in vocab]
    st = sum(style(v)[len(ids)] * w for v, w in mix.items())
    a = sess.run(None, {'input_ids': np.array([[0, *ids, 0]], np.int64), 'style': st, 'speed': np.array([speed / pitch], np.float32)})[0].reshape(-1)
    n = int(len(a) / pitch); a = np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a)
    loud = np.where(np.abs(a) > .012)[0]; a = a[max(0, loud[0] - 600):loud[-1] + 2400]
    sf.write(f'{outd}/{k}.wav', a.astype(np.float32), 24000, subtype='PCM_16')
    print(k, ph, 'missing' if miss else '', miss, round(len(a) / 24000, 2))

# The last line is one take, cut at its pauses so he can look at each of them.
a, sr = sf.read(f'{outd}/ending.wav'); os.remove(f'{outd}/ending.wav')
def cut(t0, t1):
    x = a[int(t0 * sr):int(t1 * sr)].copy(); n = int(.02 * sr); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); return x
names = np.zeros(int(1.4 * sr)); m, r = cut(0, .47), cut(.47, 1.05); names[:len(m)] += m; names[int(.75 * sr):int(.75 * sr) + len(r)] += r
sf.write(f'{outd}/rohan3.wav', names, sr, subtype='PCM_16'); sf.write(f'{outd}/rohan4.wav', cut(1.3, len(a) / sr), sr, subtype='PCM_16')
