"""The voices of tower, crew and other pilots.  python3 voice.py say | pack | check [key ...] | js | warn
say:   speaks every line that is not there yet (Kokoro, some of the voices blended from two)
pack:  radio sound, one mp3 for everybody, one for each tower, with a .json that tells where a clip begins
check: listens to every packed clip with speech recognition and prints what does not match
js:    writes game/lines.js, the captions
warn:  the extra words of the warning computer, vox2.mp3
KOKORO, WHISPER: folders of the models, WORK: where the raw recordings are kept"""
import hashlib, json, os, re, subprocess, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(HERE, '../../game')
KOKORO = os.environ.get('KOKORO', '/home/claude/tk/tts/kokoro-en-v0_19/')
WHISPER = os.environ.get('WHISPER', '/home/claude/tk/atc/sherpa-onnx-whisper-base.en/')
WORK = os.environ.get('WORK', '/home/claude/tk/talk/'); RAW = WORK + 'raw/'
SR = 16000; CALL = 'Sahkura seven four seven'
# who: set of voices, number, speed. Set 1 are blends: see BLEND
VOX = dict(TH=(0, 9, 1.22), TL=(1, 0, 1.24), TY=(1, 1, 1.2), D=(0, 7, 1.2), C=(0, 6, 1.2), F=(0, 3, 1.2), N=(0, 1, 1.18), E=(0, 8, 1.22), G=(1, 2, 1.22),
           A=(1, 3, 1.22), P=(0, 10, 1.1), Q=(0, 4, 1.2), H=(0, 5, 1.2), U=(1, 4, 1.28), V=(1, 5, 1.2), W=(1, 6, 1.16),
           M=(1, 7, 1.2), B=(1, 8, 1.24), X=(1, 9, 1.24),
           I=(0, 5, 1.16), O=(0, 2, 1.12), Z=(1, 5, 1.2))
# af bella nicole sarah sky / adam michael / emma isabella / george lewis = 0..10
BLEND = [{5: .65, 6: .35}, {0: .55, 8: .45}, {9: .5, 5: .5}, {10: .55, 6: .45}, {10: .5, 5: .5}, {7: .5, 4: .5}, {9: .6, 6: .4}, {6: .7, 9: .3}, {10: .5, 9: .5}, {6: .45, 8: .55}]
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()

def num(s):
    if ',' in s:
        a, b = s.split(','); return num(a) + ' thousand' + ('' if b == '000' else ' ' + ONES[int(b[0])] + ' hundred')
    if '.' in s: return ' point '.join(' '.join(ONES[int(c)] for c in p) for p in s.split('.'))
    n = int(s)
    if len(s) > 2 or s[0] == '0' and len(s) > 1: return ' '.join(ONES[int(c)] for c in s)
    if n < 20: return ONES[n]
    return TENS[n // 10] if n % 10 == 0 else ONES[n // 10] + ' ' + ONES[n % 10]

def spoken(en, sp):
    s = sp or en + ('' if en[-1] in '.!?,' else '.')
    s = s.replace('$', CALL).replace('Sakura 747', CALL).replace('take-off', 'takeoff')
    return re.sub(r'\d[\d,.]*\d|\d', lambda m: num(m[0]), s)

def read(fn):
    o = []
    for l in open(os.path.join(HERE, fn), encoding='utf8'):
        l = l.rstrip('\n')
        if not l or l[0] == '#': continue
        f = (l.split('|') + [''] * 6)[:6]; q = f[4]
        o.append(dict(k=f[0], w=f[1], en=f[2], zh=f[3], hot='!' in q, slow='~' in q, part='p' in q, ap=''.join(c for c in q if c in 'HLY'), sp=spoken(f[2], f[5])))
    return o

def clips():
    """every recording that is needed: (pack, voice, line)"""
    o = []
    for x in read('lines.txt'):
        if x['w'] == 'T': o += [('tw' + a, 'T' + a, x) for a in 'HLY' if a in (x['ap'] or 'HLY')]
        else: o.append(('talk', x['w'], x))
    for x in read('first.txt'): o += [('tw' + a, 'T' + a, x) for a in 'LY' if a in (x['ap'] or 'HLY')]
    return o

def path(v, x):
    s, i, sp = VOX[v]; sp *= 1.07 if x['hot'] else .86 if x['slow'] else 1
    return RAW + hashlib.md5(f"{v}{s}.{i}{BLEND[i] if s else ''}|{x['sp']}|{sp:.3f}".encode()).hexdigest()[:14] + '.wav', s, i, sp

def say():
    import sherpa_onnx as so, time
    os.makedirs(RAW, exist_ok=True); b = np.fromfile(KOKORO + 'voices.bin', np.float32).reshape(11, -1); m = b.copy()
    for i, r in enumerate(BLEND): m[i] = sum(b[k] * w for k, w in r.items())
    m.tofile(WORK + 'blend.bin'); C = clips(); only = sys.argv[2:]
    for st in (0, 1):
        J = [(v, x) + path(v, x) for _, v, x in C if VOX[v][0] == st and (not only or v in only or x['k'] in only)]; J = [j for j in J if not os.path.exists(j[2])]
        if not J: continue
        t = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=2, kokoro=so.OfflineTtsKokoroModelConfig(
            model=KOKORO + 'model.onnx', voices=WORK + 'blend.bin' if st else KOKORO + 'voices.bin', tokens=KOKORO + 'tokens.txt', data_dir=KOKORO + 'espeak-ng-data'))))
        a = time.time()
        for n, (v, x, p, _, i, sp) in enumerate(J):
            g = t.generate(x['sp'], sid=i, speed=sp); sf.write(p, np.array(g.samples), 24000)
            if n % 25 == 0: print(st, n, '/', len(J), v, x['k'], round(time.time() - a), 's', flush=True)
        del t
    print('all said')

# ---------------- how a radio sounds ----------------
from scipy.signal import butter, sosfilt, resample_poly
R = np.random.RandomState(7)
bp = lambda x, a, b, n=3: sosfilt(butter(n, [a, b], 'band', fs=SR, output='sos'), x)
# band, drive, noise, presence
SND = dict(TH=(300, 3200, 1.5, .012, 3), TL=(290, 3300, 1.4, .009, 2.5), TY=(320, 3400, 1.45, .013, 2.5), G=(290, 3200, 1.5, .009, 2.5), D=(300, 3500, 1.35, .009, 2.5), A=(320, 3100, 1.6, .012, 3),
           C=(240, 3600, 1.35, .008, 2.5), F=(240, 3700, 1.3, .008, 2), E=(280, 3500, 1.5, .006, 2), P=(330, 3200, 1.7, .016, 3.5), Q=(370, 3100, 1.8, .02, 3.5), H=(360, 3000, 1.9, .022, 3.5),
           U=(350, 3100, 1.7, .018, 3.5), V=(360, 3200, 1.7, .017, 3.5), W=(340, 3000, 1.8, .02, 3.5), M=(330, 3400, 1.6, .017, 3), B=(360, 3100, 1.7, .018, 3.2), X=(350, 3300, 1.7, .019, 3.2),
           I=(230, 3700, 1.4, .012, 2.4), O=(300, 3900, 1.25, .003, 2), Z=(370, 3000, 1.9, .022, 3.4))
def peak(x, f, g, q=1.1):
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); c = np.cos(w)
    b = np.array([1 + al * A, -2 * c, 1 - al * A]); a = np.array([1 + al / A, -2 * c, 1 - al / A]); return sosfilt(np.r_[b / a[0], a / a[0]][None], x)
def trim(x, sr):
    n = sr // 100; e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same')); i = np.flatnonzero(e > .018 * e.max()); return x[max(0, i[0] - n):i[-1] + int(.05 * sr)]
def env(x, r=.13):
    n = 64; m = -(-len(x) // n); b = np.abs(np.pad(x, (0, m * n - len(x)))).reshape(m, n).max(1); k = np.exp(-n / (SR * r)); e = 0.; y = np.zeros(m)
    for i, v in enumerate(b): e = v if v > e else v + (e - v) * k; y[i] = e
    return np.interp(np.arange(len(x)), np.arange(m) * n + n / 2, y)
def comp(x, thr, ratio):
    x = x / np.abs(x).max(); e = env(x) + 1e-6; return x * np.where(e > thr, (e / thr) ** (1 / ratio - 1), 1.), e
hiss = lambda n, a, b: bp(R.randn(n + 400), a, b)[400:]
def tail():
    n = int(SR * R.uniform(.09, .13)); y = bp(R.randn(n + 300), 300, 5200, 2)[300:]; y /= np.abs(y).max(); return y * np.interp(np.arange(n) / n, [0, .06, .8, 1], [0, .42, .3, 0])
def click():
    n = int(SR * .022); return bp(R.randn(n) * np.exp(-np.arange(n) / (SR * .0035)), 300, 3000, 2) * .35
def level(y, v):
    m = v > .12 * v.max(); y = y * (.135 / np.sqrt((y[:len(v)][m] ** 2).mean())); p = np.abs(y).max(); return np.tanh(y / p * 1.25) / np.tanh(1.25) * .9 if p > .9 else y
def pops(v):
    a, b, _, nz, _ = SND[v]; c = hiss(int(SR * R.uniform(.05, .08)), a, b) * nz * 8; k = click(); c[:len(k)] += k; return c, hiss(int(SR * R.uniform(.05, .09)), a, b) * nz * 8
def phone(x):
    """the interphone from the cabin: a handset, no radio"""
    y, e = comp(bp(x, 300, 3600, 2), .1, 4); y = level(np.tanh(peak(y, 1500, 3) * 1.4), e); return np.r_[click()[:200] * .5, y, np.zeros(160)]
def make(v, x):
    w, sr = sf.read(path(v, x)[0]); w = trim(w.astype(float), sr); w = resample_poly(w, *((640, 990) if x['hot'] else (2, 3)))
    if v == 'N': return phone(w)
    a, b, dr, nz, pk = SND[v]
    if x['hot']: dr *= 1.2
    y, e = comp(bp(w, a, b), .08, 6); y = peak(y, 1750, pk); y = bp(np.tanh(y / np.abs(y).max() * dr), a, b, 2); y = level(y, e); n = len(y); t = np.arange(n) / SR
    fade = 1 + (.05 if v[0] in 'TDCEGAFO' else .13) * np.sin(2 * np.pi * R.uniform(.6, 1.4) * t + R.rand() * 6) * np.sin(2 * np.pi * R.uniform(2.5, 4.5) * t + R.rand() * 6)
    q = np.convolve(e, np.ones(400) / 400, 'same'); y = y * fade + hiss(n, a, b) * nz * (1 + 1.7 * np.clip(1 - q / (q.max() * .35), 0, 1)) * 3
    if x['part']: k = int(SR * .006); y[:k] *= np.linspace(0, 1, k); y[-k:] *= np.linspace(1, 0, k); return y
    c0, c1 = pops(v); return np.r_[c0, y, c1, tail(), np.zeros(200)]

RATE = '28k'
def enc(y):
    sf.write(WORK + 'a.wav', np.clip(y, -1, 1), SR)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', WORK + 'a.wav', '-ar', str(SR), '-ac', '1', '-c:a', 'libmp3lame', '-abr', '1', '-b:a', RATE, '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', WORK + 'a.mp3'], check=True)
    return open(WORK + 'a.mp3', 'rb').read()

def pack():
    P = {}
    for p, v, x in clips():
        if not os.path.exists(path(v, x)[0]): print('missing', v, x['k']); continue
        P.setdefault(p, []).append((x['k'], make(v, x)))
    tot = 0
    for p, L in sorted(P.items()):
        buf = b''; ix = {}
        if p[:2] == 'tw':
            c0, c1 = pops('T' + p[2]); L = [('_on', c0), ('_off', np.r_[c1, tail(), np.zeros(200)])] + L
        for k, y in L:
            m = np.abs(y).max(); y = np.tanh(y / m * 1.15) / np.tanh(1.15) * .93 if m > .95 else y; d = enc(y); ix[k] = [len(buf), len(d), round(len(y) / SR, 2)]; buf += d
        open(f'{GAME}/{p.lower()}.mp3', 'wb').write(buf); json.dump(ix, open(f'{GAME}/{p.lower()}.json', 'w'), separators=(',', ':')); tot += len(buf)
        print(p, len(ix), 'clips', round(sum(i[2] for i in ix.values())), 's', len(buf) // 1024, 'KB')
    print('together', round(tot / 1048576, 2), 'MB')

def words(s):
    s = s.lower().replace('sahkura', 'sakura').replace('-', ' ').replace("o'clock", 'oclock')
    s = re.sub(r'(\d),(\d{3})', r'\1\2', s); s = re.sub(r'(\d)(st|nd|rd|th|s)\b', r'\1', s)
    s = re.sub(r'\d+', lambda m: ' ' + (num(m[0]) if len(m[0]) < 4 else num(m[0][:-3] + ',' + m[0][-3:])) + ' ', s)
    for a, b in (('okay', 'ok'), ('all right', 'alright'), ('off ramp', 'offramp'), ('niner', 'nine')): s = s.replace(a, b)
    return re.sub('[^a-z ]', ' ', s.replace("'", '')).split()

def cut(w, first):
    """without the call sign, a name the recogniser hears in ten ways. first: the line begins with it"""
    for i in range(len(w) - 2):
        if w[i] == 'seven' and w[i + 1] == 'four' and w[i + 2] in ('seven', 'sevens'): return (w[i + 3:] if i < 6 else w) if first else w[:max(0, i - 1)] + w[i + 3:]
    return w

def check():
    import sherpa_onnx as so, difflib
    D = WHISPER; r = so.OfflineRecognizer.from_whisper(encoder=D + 'base.en-encoder.int8.onnx', decoder=D + 'base.en-decoder.int8.onnx', tokens=D + 'base.en-tokens.txt', num_threads=2, language='en', task='transcribe')
    T = {(p, x['k']): x for p, v, x in clips()}; only = sys.argv[2:]; n = 0; bad = []
    for p in ('talk', 'twH', 'twL', 'twY'):
        ix = json.load(open(f'{GAME}/{p.lower()}.json')); raw = open(f'{GAME}/{p.lower()}.mp3', 'rb').read()
        for k, (a, l, s) in ix.items():
            if k[0] == '_' or only and k not in only and p not in only: continue
            open(WORK + 'c.mp3', 'wb').write(raw[a:a + l]); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', WORK + 'c.mp3', '-ar', '16000', '-ac', '1', WORK + 'c.wav'], check=True)
            y, _ = sf.read(WORK + 'c.wav'); st = r.create_stream(); st.accept_waveform(16000, np.r_[np.zeros(4000), y, np.zeros(8000)].astype(np.float32)); r.decode_stream(st); h = st.result.text.strip()
            x = T[p, k]; a, b = words(x['sp']), words(h); c = a[0] == 'sakura'; a, b = cut(a, c), cut(b, c); q = difflib.SequenceMatcher(None, ' '.join(a), ' '.join(b)).ratio(); w = len(a) / s; n += 1
            if q < .93 or len(a) > 3 and not 1.2 < w < 5.4: bad.append(k); print(f'{p} {k:5} {q:.2f} {s:.1f}s {w:.1f}w/s | {x["sp"]} | {h}', flush=True)
    print('listened to', n, 'doubtful', len(bad))

def warn():
    """more words of the warning computer: game/vox2.mp3 (the first ones are in vox.mp3, same voice)"""
    import sherpa_onnx as so
    H = 24000; t = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=2, kokoro=so.OfflineTtsKokoroModelConfig(model=KOKORO + 'model.onnx', voices=KOKORO + 'voices.bin', tokens=KOKORO + 'tokens.txt', data_dir=KOKORO + 'espeak-ng-data'))))
    def one(s, sp=1.02):
        x = np.array(t.generate(s, sid=5, speed=sp).samples, float); e = np.sqrt(np.convolve(x ** 2, np.ones(240) / 240, 'same')); e /= e.max(); j = np.flatnonzero(e > .3)[-1]; x[j:] *= np.exp(-np.arange(len(x) - j) / (H * .05))
        i = np.flatnonzero(e > .045); y = x[max(0, i[0] - 300):min(i[-1], j + 3600) + 200]; y = sosfilt(butter(2, [220, 5200], 'band', fs=H, output='sos'), y); y = np.tanh(y / np.abs(y).max() * 3.4)
        y *= .33 / np.sqrt((y[np.abs(y) > .08] ** 2).mean()); p = np.abs(y).max(); y = np.tanh(y / p * 1.2) / np.tanh(1.2) * .93 if p > .95 else y; y[:60] *= np.linspace(0, 1, 60); y[-240:] *= np.linspace(1, 0, 240); return y
    gap = lambda s: np.zeros(int(H * s)); W = {}
    for k, s, n in (('climb', 'Climb.', 2), ('desc', 'Descend.', 2), ('incclimb', 'Increase climb.', 2), ('incdesc', 'Increase descent.', 2), ('leveloff', 'Level off.', 2), ('cobst', 'Caution, obstacle.', 1), ('engfail', 'Engine fail.', 1), ('msl', 'Missile.', 2), ('locked', 'Radar lock.', 1), ('shoot', 'Target locked.', 1), ('brk', 'Flares, flares.', 1), ('bingo', 'Missiles out.', 1)):
        y = one(s); W[k] = np.concatenate([y] + [np.r_[gap(.13), y]] * (n - 1))
    b = [gap(.1)]; pos = .1; ix = {}
    for k, y in W.items(): ix[k] = [round(pos, 3), round(len(y) / H, 3)]; b += [y, gap(.12)]; pos += (len(y) + len(gap(.12))) / H
    sf.write(WORK + 'v.wav', np.clip(np.concatenate(b), -1, 1), H); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', WORK + 'v.wav', '-b:a', '64k', '-ac', '1', GAME + '/vox2.mp3'], check=True); json.dump(ix, open(GAME + '/vox2.json', 'w'), separators=(',', ':'))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', GAME + '/vox2.mp3', '-ar', '16000', '-ac', '1', WORK + 'v2.wav'], check=True); z, _ = sf.read(WORK + 'v2.wav')
    D = WHISPER; r = so.OfflineRecognizer.from_whisper(encoder=D + 'base.en-encoder.int8.onnx', decoder=D + 'base.en-decoder.int8.onnx', tokens=D + 'base.en-tokens.txt', num_threads=2, language='en', task='transcribe')
    for k, (a, l) in ix.items():
        st = r.create_stream(); st.accept_waveform(16000, np.r_[np.zeros(4000), z[int(a * 16000):int((a + l) * 16000)], np.zeros(8000)].astype(np.float32)); r.decode_stream(st); print(k, l, st.result.text)

def js():
    q = lambda s: "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"; id_ = lambda k: k if re.match(r'^[A-Za-z_]\w*$', k) else q(k)
    rows = '\n'.join(f"  {id_(x['k'])}: [{q(x['w'])}, {q(x['en'])}, {q(x['zh'])}]," for x in read('lines.txt'))
    open(GAME + '/lines.js', 'w', encoding='utf8').write('/* Written by tools/voice/voice.py from lines.txt: what tower, crew and the others say. key: [who, English, Chinese] */\nObject.assign(Atc.T, {\n' + rows + '\n});\n')

if __name__ == '__main__': {'say': say, 'pack': pack, 'check': check, 'js': js, 'warn': warn}[sys.argv[1]]()
