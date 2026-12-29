"""Bina kesan bunyi dan suasana game daripada rakaman CC0 (Kenney.nl dan Freesound CC0 sahaja).

Guna:  python tools/bunyi.py <folder-sumber>        (perlu ffmpeg, NumPy, SciPy)

Folder sumber (tidak disimpan dalam repo):
  <sumber>/kenney/<pek>/Audio/<fail>.ogg   pek Kenney asal: rpg-audio, impact-sounds, interface-sounds, ui-audio
  <sumber>/fs/<id>.ogg                     pratonton HQ Freesound (https://freesound.org/s/<id>/), lesen CC0 disahkan

Menulis:
  assets/audio/sfx/<bunyi>_<n>.ogg|mp3     kesan bunyi pendek, mono 44.1 kHz
  assets/audio/suasana/amb_<kawasan>_1.ogg|mp3   gelung suasana stereo yang bersambung tanpa jahitan
  assets/audio/CREDITS.md                   setiap fail, sumber, pengarang, lesen
  js/bunyi.js                               senarai bunyi untuk js/audio.js (bilangan varian, kekuatan, beza nada)
  assets/audio/calon/<nama>_1.ogg|mp3      calon bunyi untuk halaman semakan sahaja (tidak dimuat game)
  tools/dengar.html                         halaman semakan lama lawan baharu

Semua bunyi dipotong, dibersihkan (hilang dengung rendah), dinormalkan kepada kekuatan yang sama
(RMS bahagian aktif, puncak paling tinggi -1 dBFS) dan diberi pudar pendek. Imbangan dalam game ditetapkan oleh `v`.
"""
import json, os, re, subprocess, sys, html
import numpy as np
from scipy import signal

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('BUNYI_SUMBER', '')
OUT = os.path.join(ROOT, 'assets', 'audio')
rng = np.random.default_rng(7)
# Fail dinormalkan setara; kekuatan dalam game diturunkan 5 dB supaya seimbang dengan muzik seperti bunyi lama
# (diukur: kesan baharu kira-kira 6 dB lebih kuat daripada prosedur lama pada v yang sama). Dialog/klik dikecualikan.
TRIM = -5

# ---------- sumber dan kredit ----------
KENNEY = {
    'rpg-audio': 'https://kenney.nl/assets/rpg-audio', 'impact-sounds': 'https://kenney.nl/assets/impact-sounds',
    'interface-sounds': 'https://kenney.nl/assets/interface-sounds', 'ui-audio': 'https://kenney.nl/assets/ui-audio',
}
FS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bunyi_sumber.json'), encoding='utf8'))
dipakai = {}  # fail keluaran -> set sumber


def _load(path, ch):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    return x.reshape(-1, ch) if ch == 2 else x


_cache = {}
def src(key, a=0.0, b=None, ch=1):
    """key 'k:<pek>/<fail>' atau 'f:<id>'; potong dari a hingga b saat."""
    if (key, ch) not in _cache:
        if key.startswith('k:'):
            pek, f = key[2:].split('/')
            p = os.path.join(S, 'kenney', pek, 'Audio', f + '.ogg')
        else:
            p = os.path.join(S, 'fs', key[2:] + '.ogg')
        _cache[(key, ch)] = _load(p, ch)
    _cur.add(key)
    x = _cache[(key, ch)]
    return x[int(a * SR): None if b is None else int(b * SR)].copy()


_cur = set()
K = lambda f: src('k:' + f)
F = lambda i, a=0.0, b=None: src(f'f:{i}', a, b)


# ---------- alat olah ----------
def db(x): return 10 ** (x / 20)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'hp', fs=SR, output='sos'), x, axis=0)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'lp', fs=SR, output='sos'), x, axis=0)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a, b], 'bp', fs=SR, output='sos'), x, axis=0)


def rate(x, r):
    """ubah nada dan tempoh bersama (seperti pita diperlahan/dipercepat)"""
    n = int(len(x) / r)
    return np.interp(np.arange(n) * r, np.arange(len(x)), x)


def trim(x, th=-50, pad=0.004):
    e = np.abs(x) if x.ndim == 1 else np.abs(x).max(1)
    pk = e.max() + 1e-12
    on = np.where(e > pk * db(th))[0]
    if not len(on): return x
    a = max(0, on[0] - int(pad * SR)); b = min(len(x), on[-1] + int(0.02 * SR))
    return x[a:b]


def fade(x, i=0.002, o=0.03):
    x = x.copy(); n = len(x); fi = min(n, int(i * SR)); fo = min(n, int(o * SR))
    if fi: x[:fi] *= np.linspace(0, 1, fi) if x.ndim == 1 else np.linspace(0, 1, fi)[:, None]
    if fo: x[-fo:] *= (np.linspace(1, 0, fo) ** 2) if x.ndim == 1 else (np.linspace(1, 0, fo) ** 2)[:, None]
    return x


def cut(x, dur, o=0.05): return fade(x[: int(dur * SR)], 0.002, o)


def mix(*parts):
    """parts: (bunyi, mula_saat, gain_dB)"""
    n = max(int(t * SR) + len(x) for x, t, g in parts)
    y = np.zeros(n)
    for x, t, g in parts: s = int(t * SR); y[s:s + len(x)] += x * db(g)
    return y


def reverb(x, secs=0.9, wet=-14, tone=3500, seed=1):
    """ekor gema luar (bukan bilik): hingar menyusut eksponen, ditapis supaya lembut"""
    r = np.random.default_rng(seed); n = int(secs * SR)
    ir = r.standard_normal(n) * np.exp(-np.linspace(0, 7, n)); ir = lp(ir, tone); ir[: int(0.012 * SR)] = 0
    w = signal.fftconvolve(x, ir)[: len(x) + n]; w *= db(wet) * np.abs(x).max() / (np.abs(w).max() + 1e-12)
    y = np.zeros(len(w)); y[: len(x)] += x
    return y + w


def norm(x, rms=-20.0, peak=-1.0):
    """RMS bahagian aktif (lebih 1/10 puncak) ke sasaran; puncak dihadkan"""
    a = np.abs(x) if x.ndim == 1 else np.abs(x).max(1)
    act = x[a > a.max() * 0.1]
    r = np.sqrt(np.mean(act ** 2)) + 1e-12
    g = min(db(rms) / r, db(peak) / (a.max() + 1e-12))
    return x * g


def loop(x, xf=3.0):
    """gelung tanpa jahitan: ekor dipudar silang ke kepala (kuasa sama)"""
    n = int(xf * SR); body = x[:-n].copy(); tail = x[-n:]
    t = np.linspace(0, np.pi / 2, n)[:, None] if x.ndim == 2 else np.linspace(0, np.pi / 2, n)
    body[:n] = body[:n] * np.sin(t) + tail * np.cos(t)
    return body


def tulis(path, x, stereo=False):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    base = ['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2' if stereo else '1', '-i', '-']
    subprocess.run(base + ['-c:a', 'libvorbis', '-q:a', '1' if stereo else '3', path + '.ogg'], input=pcm, check=True)
    subprocess.run(base + ['-c:a', 'libmp3lame', '-b:a', '64k' if stereo else '56k', path + '.mp3'], input=pcm, check=True)


# ---------- senarai bunyi ----------
# Setiap bunyi: varian (fungsi tanpa argumen), v kekuatan dalam game (0-1), p beza nada rawak (semiton, +/-),
# vv beza kekuatan rawak (dB, ke bawah), gap jarak minimum antara dua main (s), max suara serentak, apa = keterangan
B = {}
def bunyi(name, apa, *varian, v=0.8, p=0.6, vv=3, gap=None, max=None, rms=-20, kumpulan='', lama=True):
    B[name] = dict(apa=apa, varian=varian, v=v, p=p, vv=vv, gap=gap, max=max, rms=rms, kumpulan=kumpulan, lama=lama)


# --- tempur ---
TEMPUR = 'Tempur'
bunyi('swing', 'Hayun keris/senjata (tiada kena)',
      lambda: cut(hp(trim(F(422513)), 350), 0.26), lambda: cut(hp(trim(F(389590)), 350), 0.26),
      lambda: cut(hp(trim(F(855844)), 300), 0.32), lambda: cut(hp(rate(trim(F(60013)), 1.1), 350), 0.3),
      v=0.5, p=1.2, kumpulan=TEMPUR)
bunyi('hit', 'Serangan kena musuh',
      *[(lambda i=i: cut(mix((hp(K(f'impact-sounds/impactPunch_medium_00{i}'), 90), 0, 0), (lp(cut(trim(F(411122)), 0.22), 6000), 0.005, -9),
                             (bp(trim(F([433839, 589835, 495117][i % 3])), 300, 5000), 0.0, -12)), 0.32)) for i in range(4)],
      v=0.7, p=1.0, kumpulan=TEMPUR)
bunyi('hitkuat', 'Serangan kritikal kena musuh',
      *[(lambda i=i: cut(mix((hp(K(f'impact-sounds/impactPunch_heavy_00{i}'), 60), 0, 0), (trim(F(411122)), 0.0, -5),
                             (lp(rate(K(f'impact-sounds/impactPunch_heavy_00{i + 1}'), 0.7), 900), 0.01, -6)), 0.55)) for i in range(3)],
      v=0.85, p=0.8, kumpulan=TEMPUR)
bunyi('hurt', 'Hero cedera',
      lambda: cut(mix((K('impact-sounds/impactSoft_heavy_000'), 0, 0), (trim(F(547209)), 0.03, -4)), 0.5),
      lambda: cut(mix((K('impact-sounds/impactSoft_heavy_001'), 0, 0), (trim(F(464486)), 0.03, -6)), 0.6),
      lambda: cut(mix((K('impact-sounds/impactSoft_heavy_002'), 0, 0), (lp(K('impact-sounds/impactPunch_heavy_002'), 2500), 0, -4)), 0.45),
      lambda: cut(mix((K('impact-sounds/impactSoft_heavy_003'), 0, 0), (trim(F(413186)), 0.02, -6)), 0.5),
      v=0.75, p=0.7, kumpulan=TEMPUR)
bunyi('kill', 'Musuh lendir/katak tumpas (pecah basah)',
      lambda: cut(mix((trim(F(495118)), 0, 0), (lp(K('impact-sounds/impactSoft_medium_000'), 1500), 0, -6)), 0.7),
      lambda: cut(mix((trim(F(447930)), 0, 0), (lp(K('impact-sounds/impactSoft_medium_001'), 1500), 0, -6)), 0.8),
      lambda: cut(mix((trim(F(515621)), 0, 0), (trim(F(683100)), 0.08, -10)), 0.8),
      v=0.75, p=1.0, kumpulan=TEMPUR)
bunyi('rebah', 'Haiwan liar tumpas (badan jatuh ke tanah)',
      lambda: cut(lp(F(504626, 0.34), 5000), 0.9, 0.3), lambda: cut(lp(F(346695, 0.6), 5000), 0.8, 0.3),
      v=0.8, p=0.8, kumpulan=TEMPUR)
bunyi('jerami', 'Sasaran jerami latihan tumbang',
      lambda: cut(mix((lp(K('impact-sounds/impactSoft_medium_002'), 3000), 0, 0), (trim(F(538152)), 0.02, -4)), 0.6),
      lambda: cut(mix((lp(K('impact-sounds/impactSoft_medium_003'), 3000), 0, 0), (trim(F(178615, 0, 0.6), -26), 0.02, 0)), 0.6),
      v=0.65, p=1.0, kumpulan=TEMPUR)
bunyi('dodge', 'Elak (kain berdesir + angin)',
      *[(lambda c=c: cut(mix((hp(trim(K(f'rpg-audio/cloth{c}')), 200), 0, 0), (hp(rate(trim(F(59988)), 0.8), 400), 0.02, -10)), 0.4)) for c in (1, 2, 3)],
      v=0.55, p=1.0, kumpulan=TEMPUR)
bunyi('charge', 'Bos bersedia menerkam/menghentak (amaran)',
      lambda: cut(reverb(lp(trim(F(734900, 0.5, 2.75)), 4000), 1.2, -16), 2.4, 0.4),
      lambda: cut(reverb(rate(lp(trim(F(825609)), 3500), 0.9), 1.2, -16), 2.4, 0.4),
      v=0.8, p=0.6, kumpulan=TEMPUR)
bunyi('slam', 'Bos menghentak tanah',
      lambda: cut(reverb(mix((K('impact-sounds/impactWood_heavy_000'), 0, -2), (lp(rate(trim(F(504626)), 0.7), 1200), 0, 0),
                             (lp(rate(K('impact-sounds/impactPunch_heavy_003'), 0.5), 400), 0, 0)), 1.4, -12), 1.6, 0.6),
      lambda: cut(reverb(mix((K('impact-sounds/impactWood_heavy_001'), 0, -2), (lp(rate(trim(F(346695)), 0.7), 1200), 0, 0),
                             (lp(rate(K('impact-sounds/impactPunch_heavy_004'), 0.5), 400), 0, 0)), 1.4, -12), 1.6, 0.6),
      v=0.9, p=0.5, kumpulan=TEMPUR)
bunyi('hentak', 'Beruang liar menghempas',
      lambda: cut(mix((K('impact-sounds/impactWood_heavy_002'), 0, -3), (lp(trim(F(504626)), 2500), 0, 0)), 0.9, 0.3),
      lambda: cut(mix((K('impact-sounds/impactWood_heavy_003'), 0, -3), (lp(trim(F(346695)), 2500), 0, 0)), 0.9, 0.3),
      v=0.8, p=0.6, kumpulan=TEMPUR)
bunyi('pening', 'Bos pening selepas terhantuk',
      lambda: cut(reverb(mix((lp(rate(K('impact-sounds/impactSoft_heavy_004'), 0.7), 1500), 0, 0), (K('impact-sounds/impactBell_heavy_001'), 0.03, -16)), 1.0, -16), 1.4, 0.5),
      v=0.8, p=0.5, kumpulan=TEMPUR)
bunyi('spit', 'Katak racun meludah',
      lambda: cut(mix((hp(trim(F(667113)), 500), 0, 0), (trim(F(841834)), 0.05, -8)), 0.5),
      lambda: cut(mix((hp(trim(F(477782)), 500), 0, 0), (trim(F(398039)), 0.04, -10)), 0.5),
      v=0.6, p=1.5, kumpulan=TEMPUR)
bunyi('raung', 'Raja Lendir mengamuk / tumpas',
      lambda: cut(reverb(lp(trim(F(734900, 0.5, 2.75)), 5000), 1.8, -12), 3.0, 0.8),
      lambda: cut(reverb(rate(lp(trim(F(734900, 0.5, 2.75)), 5000), 0.85), 1.8, -12), 3.2, 0.8),
      v=0.85, p=0.4, gap=0.5, kumpulan=TEMPUR)
bunyi('buaya', 'Buaya Putih mengamuk / tumpas',
      lambda: cut(reverb(trim(F(825609)), 2.0, -12), 3.6, 0.8),
      lambda: cut(reverb(rate(trim(F(825609)), 0.85), 2.0, -12), 3.8, 0.8),
      v=0.9, p=0.4, gap=0.5, kumpulan=TEMPUR)
bunyi('pengsan', 'Hero pengsan',
      lambda: cut(reverb(mix((trim(F(547209)), 0, -4), (lp(trim(F(504626)), 3000), 0.18, 0), (lp(rate(K('impact-sounds/impactBell_heavy_000'), 0.5), 900), 0.25, -14)), 2.5, -10), 3.0, 1.2),
      v=0.85, p=0, vv=0, kumpulan=TEMPUR)

# --- ilmu ---
ILMU = 'Ilmu'
bunyi('spin', 'Libasan Pusing',
      lambda: cut(mix((hp(trim(F(877976)), 250), 0, 0), (hp(trim(F(422513)), 300), 0.13, -2), (hp(rate(trim(F(855844)), 0.8), 250), 0.24, -6)), 0.7),
      v=0.65, p=0.8, kumpulan=ILMU)
bunyi('dash', 'Tikaman Angin (pecut)',
      lambda: cut(mix((hp(trim(F(877977)), 200), 0, 0), (hp(trim(K('rpg-audio/cloth1')), 200), 0, -6)), 0.8, 0.3),
      v=0.7, p=0.6, kumpulan=ILMU)
bunyi('wave', 'Semangat Keris (gelombang)',
      lambda: cut(reverb(mix((hp(trim(F(856169), -24), 200), 0, 0), (rate(trim(F(466768)), 2.0), 0.05, -12)), 1.5, -14), 2.2, 0.6),
      v=0.7, p=0.4, kumpulan=ILMU)
bunyi('serong', 'Langkah Serong',
      lambda: cut(mix((hp(trim(K('rpg-audio/cloth2')), 200), 0, 0), (hp(rate(trim(F(389590)), 0.85), 300), 0.03, -3)), 0.45),
      v=0.6, p=0.8, kumpulan=ILMU)
bunyi('patuk', 'Patuk Ular (dua tikam pantas)',
      lambda: cut(mix((hp(rate(trim(F(59988)), 1.25), 500), 0, 0), (hp(rate(trim(F(59988)), 1.4), 500), 0.09, -1)), 0.4),
      v=0.6, p=0.8, kumpulan=ILMU)
bunyi('tepis', 'Tepis (kuda-kuda bertahan)',
      lambda: cut(mix((hp(trim(K('rpg-audio/clothBelt2')), 200), 0, 0), (K('rpg-audio/metalClick'), 0.06, -8)), 0.6),
      v=0.6, p=0.6, kumpulan=ILMU)
bunyi('tangkis', 'Tepis berjaya menangkis serangan',
      *[(lambda i=i: cut(reverb(mix((K(f'impact-sounds/impactMetal_medium_00{i}'), 0, 0), (hp(trim(K('rpg-audio/drawKnife3')), 1500), 0.03, -6)), 0.8, -14), 0.9, 0.3)) for i in range(3)],
      v=0.75, p=0.6, kumpulan=ILMU)
bunyi('paut', 'Paut Akar (tarik)',
      lambda: cut(mix((trim(F(676987)), 0, 0), (trim(K('rpg-audio/creak1')), 0.1, -6)), 1.0, 0.3),
      v=0.65, p=0.6, kumpulan=ILMU)

# --- dunia dan barang ---
DUNIA = 'Barang dan dunia'
bunyi('pickup', 'Ambil barang (masuk uncang)',
      lambda: cut(trim(K('rpg-audio/handleSmallLeather'), -28), 0.35), lambda: cut(trim(K('rpg-audio/handleSmallLeather2'), -28), 0.35),
      lambda: cut(trim(K('rpg-audio/beltHandle1'), -28), 0.35), v=0.6, p=1.0, kumpulan=DUNIA)
bunyi('bahan', 'Dapat bahan haiwan (taring, bulu, kulit)',
      lambda: cut(mix((trim(F(538152)), 0, -2), (trim(K('rpg-audio/handleSmallLeather')), 0.12, 0)), 0.6),
      lambda: cut(mix((trim(F(178615, 0, 0.6), -26), 0, -4), (trim(K('rpg-audio/beltHandle2')), 0.1, 0)), 0.6),
      v=0.6, p=0.8, kumpulan=DUNIA)
bunyi('syiling', 'Syiling dikutip / jual',
      lambda: cut(trim(K('rpg-audio/handleCoins'), -30), 0.4), lambda: cut(trim(K('rpg-audio/handleCoins2'), -30), 0.35),
      lambda: cut(rate(trim(K('rpg-audio/handleCoins'), -30), 1.12), 0.4), v=0.55, p=1.2, gap=0.06, kumpulan=DUNIA)
bunyi('beli', 'Beli di kedai (syiling bertukar tangan)',
      lambda: cut(mix((trim(K('rpg-audio/handleCoins')), 0, 0), (trim(K('rpg-audio/handleSmallLeather')), 0.3, -3)), 0.8),
      v=0.6, p=0.5, kumpulan=DUNIA)
bunyi('teratai', 'Petik teratai dari air',
      lambda: cut(mix((trim(F(538152)), 0, -6), (trim(F(683102)), 0.08, 0), (trim(F(841834)), 0.02, -8)), 1.0, 0.3),
      v=0.65, p=0.6, kumpulan=DUNIA)
bunyi('heal', 'Pulih darah (ubat, rehat)',
      lambda: cut(reverb(hp(trim(F(876169)), 300), 1.0, -14), 2.0, 0.6), v=0.6, p=0.3, kumpulan=DUNIA)
bunyi('makan', 'Makan di gerai',
      lambda: cut(mix((trim(K('rpg-audio/handleSmallLeather2')), 0, -2), (hp(trim(F(876169)), 300), 0.15, -8)), 1.6, 0.5),
      v=0.55, p=0.3, kumpulan=DUNIA)
bunyi('peti', 'Peti lama dibuka',
      lambda: cut(reverb(mix((K('rpg-audio/metalLatch'), 0, 0), (trim(K('rpg-audio/creak2')), 0.15, -1), (lp(K('impact-sounds/impactWood_medium_000'), 3000), 0.75, -4)), 0.8, -16), 1.4, 0.3),
      v=0.75, p=0.3, kumpulan=DUNIA)
bunyi('kunci', 'Terkunci (peti atau jalan belum dibuka)',
      lambda: cut(mix((K('rpg-audio/metalLatch'), 0, 0), (K('rpg-audio/metalLatch'), 0.11, -3)), 0.4),
      lambda: cut(mix((K('rpg-audio/metalClick'), 0, 0), (K('rpg-audio/metalLatch'), 0.08, -4)), 0.5),
      v=0.6, p=0.6, kumpulan=DUNIA)
bunyi('pagar', 'Masuk kawasan lain (pagar kayu berkeriut)',
      lambda: cut(mix((trim(K('rpg-audio/doorOpen_1')), 0, 0), (trim(K('rpg-audio/creak3')), 0.05, -6)), 1.0, 0.3),
      lambda: cut(trim(K('rpg-audio/doorOpen_2')), 1.3, 0.4), v=0.6, p=0.6, kumpulan=DUNIA)
# --- Bab 3: Bendang dan Jelapang ---
BAB3 = 'Bab 3: Bendang dan Jelapang'
bunyi('pintu', 'Pintu limpah ditutup (papan berat jatuh, air tersekat)',
      lambda: cut(reverb(mix((lp(F(402465, 2.95, 3.9), 5000), 0, 0), (lp(F(443870, 5, 7.5), 2500), 0, -10), (lp(rate(K('impact-sounds/impactWood_heavy_004'), 0.7), 1500), 0.02, -4)), 1.2, -14), 1.8, 0.8),
      v=0.75, p=0.4, kumpulan=BAB3)
bunyi('cicit', 'Amaran tikus padi (cicit)',
      lambda: cut(hp(trim(F(536753)), 600), 0.6, 0.15), lambda: cut(hp(trim(F(288941, 0, 0.5)), 600), 0.45, 0.12),
      lambda: cut(hp(trim(F(288941, 0.74, 1.45)), 600), 0.6, 0.15), v=0.6, p=1.2, kumpulan=BAB3)
bunyi('tikus', 'Tikus padi tumpas',
      lambda: cut(mix((hp(trim(F(288941, 0.5, 0.7)), 600), 0, -4), (lp(K('impact-sounds/impactSoft_medium_004'), 2500), 0.04, 0)), 0.5),
      v=0.6, p=1.0, kumpulan=BAB3)
bunyi('desir', 'Penjaga Sekam: desir guni sebelum sapuan galah',
      lambda: cut(mix((hp(F(542690, 2.3, 3.4), 400), 0, 0), (hp(trim(K('rpg-audio/cloth1')), 200), 0.25, -4), (hp(rate(trim(F(877976)), 0.75), 250), 0.45, -4)), 1.0, 0.25),
      v=0.65, p=0.6, kumpulan=BAB3)
bunyi('beras', 'Penjaga Sekam: lingkar sekam (beras digoncang 1.6 s)',
      lambda: cut(fade(hp(F(609774, 0, 1.75), 300), 0.01, 0.3), 1.7, 0.3), v=0.6, p=0.5, kumpulan=BAB3)
bunyi('denyut', 'Penjaga Sekam: denyut cincin sekam',
      lambda: cut(reverb(mix((lp(rate(K('impact-sounds/impactPunch_heavy_001'), 0.5), 700), 0, 0), (lp(rate(trim(F(504626, 0.34)), 0.6), 900), 0, -4),
                             (hp(F(609774, 0.95, 1.4), 1500), 0.03, -10), (hp(trim(F(856169), -24), 300), 0.0, -12)), 1.8, -10), 2.2, 1.0),
      v=0.85, p=0.3, kumpulan=BAB3)
bunyi('sekam', 'Penjaga Sekam mengamuk / tumpas (kayu berkeriut, sekam bertabur)',
      lambda: cut(reverb(mix((lp(F(402465, 0.7, 3.0), 6000), 0, 0), (hp(F(609774, 0, 1.2), 500), 0.1, -8), (lp(rate(trim(F(734900, 0.5, 2.75)), 0.7), 1200), 0.05, -8)), 1.8, -12), 2.6, 0.8),
      v=0.85, p=0.3, gap=0.5, kumpulan=BAB3)
# --- Bab 4: Balai Lama ---
BAB4 = 'Bab 4: Balai Lama'
bunyi('selak', 'Selak kayu pintu pekerja diangkat',
      lambda: cut(mix((trim(F(757194)), 0, 0), (lp(K('impact-sounds/impactPlank_medium_000'), 3000), 0.05, -6)), 0.8, 0.25),
      v=0.65, p=0.5, kumpulan=BAB4, lama=False)
bunyi('pam', 'Pam tangan bilik acuan ditarik (dua tarikan, air menyembur)',
      lambda: cut(hp(F(361771, 0.05, 1.5), 80), 1.4, 0.3), v=0.7, p=0.4, kumpulan=BAB4)
bunyi('padam', 'Air mendesis di atas tikar terbakar',
      lambda: cut(fade(hp(F(879957, 0.3, 2.6), 200), 0.02, 0.8), 2.2, 0.8), v=0.6, p=0.4, kumpulan=BAB4, lama=False)
bunyi('retak', 'Amaran bara ukir (bara meretak sebelum meletup)',
      lambda: cut(fade(hp(F(422851, 0.45, 1.25), 300), 0.005, 0.15), 0.8, 0.15),
      lambda: cut(mix((hp(F(422851, 0.6, 1.1), 300), 0, 0), (hp(F(422851, 0.7, 1.0), 300), 0.35, -3)), 0.8, 0.15),
      v=0.6, p=1.0, kumpulan=BAB4)
bunyi('letup', 'Bara ukir meletup (api menyembur, kayu berderak)',
      lambda: cut(mix((trim(F(530355)), 0, 0), (lp(K('impact-sounds/impactSoft_heavy_001'), 1500), 0, -6), (hp(F(422851, 0.65, 0.95), 500), 0.08, -8)), 0.8, 0.3),
      lambda: cut(mix((rate(trim(F(530355)), 0.85), 0, 0), (lp(K('impact-sounds/impactSoft_heavy_003'), 1500), 0, -6)), 0.85, 0.3),
      v=0.75, p=0.6, kumpulan=BAB4)
bunyi('siul', 'Si Bertopeng mengunci kait (siulan pendek)',
      lambda: cut(trim(F(617012)), 0.45, 0.15), lambda: cut(trim(F(498167)), 0.5, 0.15), v=0.55, p=0.5, gap=0.3, kumpulan=BAB4)
bunyi('percik', 'Galah menepis parang (logam pada kayu keras, tiada kerosakan)',
      *[(lambda i=i: cut(mix((hp(K(f'impact-sounds/impactMetal_light_00{i}'), 400), 0, 0), (lp(K(f'impact-sounds/impactPlank_medium_00{i + 1}'), 4000), 0, -6)), 0.35)) for i in range(3)],
      v=0.6, p=1.0, kumpulan=BAB4)
bunyi('patah', 'Kait tersangkut pada palang, cincin sisik terbelah',
      lambda: cut(reverb(mix((lp(K('impact-sounds/impactWood_heavy_002'), 3000), 0, -2), (hp(K('impact-sounds/impactMetal_light_003'), 600), 0.04, 0),
                             (hp(K('impact-sounds/impactBell_heavy_002'), 900), 0.05, -12), (hp(K('impact-sounds/impactGlass_light_001'), 1500), 0.06, -10)), 1.0, -16), 1.4, 0.6),
      v=0.75, p=0.3, kumpulan=BAB4)
# --- Bab 5: Jeti Lama, gua pasang surut, kolam belut ---
BAB5 = 'Bab 5: Jeti Lama'
bunyi('putus', 'Tali tambatan menegang, putus, sampan terlepas ke air',
      lambda: cut(mix((hp(trim(K('rpg-audio/creak1')), 200), 0, -2), (hp(trim(K('rpg-audio/cloth4')), 500), 0.34, 0), (hp(trim(F(877976)), 600), 0.36, -6),
                      (lp(trim(F(841834)), 4000), 0.72, -6)), 1.3, 0.3), v=0.7, p=0.4, kumpulan=BAB5)
bunyi('tuil', 'Palang gua dinaikkan satu takuk (kayu berkeriut, takuk berdetak)',
      lambda: cut(mix((hp(trim(K('rpg-audio/creak2')), 250), 0, -4), (lp(K('impact-sounds/impactWood_light_002'), 5000), 0.12, 0)), 0.55, 0.15),
      lambda: cut(mix((hp(trim(K('rpg-audio/creak3')), 250), 0, -4), (lp(K('impact-sounds/impactWood_light_003'), 5000), 0.1, 0)), 0.55, 0.15),
      v=0.55, p=0.8, kumpulan=BAB5)
bunyi('palang', 'Palang gua terkunci pada takuk yang betul (kayu berat dan selak besi)',
      lambda: cut(reverb(mix((lp(K('impact-sounds/impactWood_heavy_001'), 3000), 0, 0), (hp(trim(K('rpg-audio/metalLatch')), 400), 0.05, -4)), 1.2, -14), 1.2, 0.5),
      v=0.7, p=0.3, kumpulan=BAB5)
bunyi('surut', 'Air pasang surut dari tangga gua (air mengalir keluar, berdeguk)',
      lambda: cut(fade(lp(hp(F(336370, 0.9, 4.2), 120), 3500), 0.1, 1.0), 3.2, 1.0), v=0.6, p=0.2, kumpulan=BAB5)
bunyi('sambar', 'Belut Gergasi menyambar dari air (air terbelah, desir)',
      lambda: cut(mix((hp(trim(F(469608)), 150), 0, 0), (hp(trim(F(877977)), 200), 0, -6)), 0.9, 0.3), v=0.7, p=0.5, kumpulan=BAB5)
bunyi('debur', 'Kepala belut terdampar di tepi pelantar (debur besar, hentaman lembap)',
      lambda: cut(mix((hp(F(442773, 0, 1.3), 100), 0, 0), (lp(K('impact-sounds/impactSoft_heavy_002'), 1200), 0, -3)), 1.3, 0.5), v=0.75, p=0.4, kumpulan=BAB5)
bunyi('selam', 'Belut menyelam semula (gelembung dan riak)',
      lambda: cut(mix((lp(trim(F(683100)), 5000), 0, 0), (lp(hp(F(620648, 44.3, 45.3), 200), 3000), 0.1, -4)), 1.1, 0.4), v=0.5, p=0.5, kumpulan=BAB5)
bunyi('sepit', 'Amaran ketam gua (sepit berdetak dua kali)',
      lambda: cut(mix((hp(K('impact-sounds/impactPlate_light_001'), 1500), 0, 0), (hp(trim(K('rpg-audio/metalClick')), 1200), 0.02, -4), (hp(K('impact-sounds/impactPlate_light_003'), 1500), 0.22, -2)), 0.5, 0.15),
      lambda: cut(mix((hp(K('impact-sounds/impactPlate_light_002'), 1500), 0, 0), (hp(K('impact-sounds/impactPlate_light_004'), 1500), 0.2, -2)), 0.5, 0.15),
      v=0.5, p=1.0, kumpulan=BAB5)
bunyi('loceng', 'Loceng jeti diuji selepas tali disambung',
      lambda: cut(reverb(trim(F(452379)), 1.6, -16), 2.2, 1.0), v=0.6, p=0.2, kumpulan=BAB5)
bunyi('lap', 'Lumpur dilap dari papan buritan (kain basah)',
      lambda: cut(mix((hp(trim(K('rpg-audio/cloth1')), 300), 0, 0), (hp(trim(K('rpg-audio/cloth3')), 300), 0.3, -2), (hp(F(488068, 0.15, 0.6), 150), 0.05, -10)), 0.9, 0.3),
      v=0.55, p=0.5, kumpulan=BAB5)
bunyi('jeriji', 'Jeriji salur terangkat selepas belut tumpas (besi bergeser, air mengalir)',
      lambda: cut(reverb(mix((lp(K('impact-sounds/impactMetal_heavy_001'), 4000), 0, 0), (lp(K('impact-sounds/impactMetal_medium_002'), 4000), 0.3, -4),
                             (lp(hp(F(336370, 1.0, 2.6), 150), 3000), 0.45, -8)), 1.4, -14), 2.2, 0.8), v=0.65, p=0.3, kumpulan=BAB5)
bunyi('cantum', 'Dua separuh cincin sisik bercantum (logam kecil berdetak)',
      lambda: cut(reverb(mix((hp(K('impact-sounds/impactMetal_light_002'), 800), 0, 0), (hp(trim(K('rpg-audio/metalClick')), 1200), 0.04, -3)), 0.8, -18), 0.9, 0.4),
      v=0.55, p=0.2, kumpulan=BAB5)
BAB6 = 'Bab 6: Perut Bukit dan dasar perigi'
bunyi('urai', 'Satu serat penahan terurai (tali bergeser, gesekan kain)',
      lambda: cut(mix((hp(F(444332, 0, 0.6), 300), 0, 0), (hp(trim(K('rpg-audio/cloth2')), 400), 0.08, -4)), 0.6, 0.2),
      lambda: cut(mix((hp(F(444332, 0.6, 1.2), 300), 0, 0), (hp(trim(K('rpg-audio/cloth4')), 400), 0.06, -4)), 0.6, 0.2),
      v=0.55, p=0.6, kumpulan=BAB6)
bunyi('gemuruh', 'Penunggu Batu mengangkat bahu (batu bergeser, gemuruh rendah)',
      lambda: cut(reverb(mix((lp(rate(K('impact-sounds/impactMining_001'), 0.6), 900), 0, 0), (lp(rate(trim(F(345736)), 1.3), 500), 0, -8)), 1.0, -14), 1.2, 0.4),
      lambda: cut(reverb(mix((lp(rate(K('impact-sounds/impactMining_003'), 0.6), 900), 0, 0), (lp(rate(trim(F(222523)), 1.2), 500), 0, -8)), 1.0, -14), 1.2, 0.4),
      v=0.6, p=0.5, kumpulan=BAB6)
bunyi('gemuruh_air', 'Air menolak pintu utara perut bukit (batu bergeser, air memancut)',
      lambda: cut(reverb(mix((lp(rate(K('impact-sounds/impactMining_002'), 0.5), 800), 0, 0), (lp(hp(F(443870, 2, 5.5), 100), 4000), 0.3, -2), (hp(F(442773, 0, 1.3), 100), 0.5, -8)), 1.6, -12), 3.2, 1.2),
      v=0.7, p=0.2, kumpulan=BAB6)
bunyi('logam', 'Cap emas diangkat (logam bergetar, gema perigi)',
      lambda: cut(reverb(mix((hp(K('impact-sounds/impactBell_heavy_003'), 500), 0, 0), (hp(K('impact-sounds/impactMetal_light_004'), 900), 0.05, -6)), 1.8, -12), 1.8, 0.9),
      v=0.55, p=0.3, kumpulan=BAB6)
bunyi('jatuh', 'Topeng ombak jatuh ke lantai batu (kayu ringan berdetak dua kali)',
      lambda: cut(reverb(mix((lp(K('impact-sounds/impactWood_light_001'), 6000), 0, 0), (lp(K('impact-sounds/impactWood_light_004'), 6000), 0.16, -6)), 1.2, -16), 1.0, 0.5),
      v=0.6, p=0.2, kumpulan=BAB6)
bunyi('tarik', 'Kait Waris Tambang menarik pemain (tali menyentap, desir)',
      lambda: cut(mix((hp(F(444332, 0.2, 0.9), 250), 0, 0), (hp(trim(F(877976)), 500), 0, -4)), 0.55, 0.2), v=0.6, p=0.6, kumpulan=BAB6)
bunyi('dentum', 'Galah dihentak ke lantai perigi (dentum berat bergema)',
      lambda: cut(reverb(mix((K('impact-sounds/impactWood_heavy_003'), 0, -2), (lp(rate(trim(F(504626)), 0.6), 900), 0, 0), (lp(rate(K('impact-sounds/impactPunch_heavy_004'), 0.5), 350), 0, -2)), 1.8, -10), 1.8, 0.7),
      v=0.8, p=0.4, kumpulan=BAB6)
bunyi('derap', 'Derap kaki sebelum terkam (tiga langkah pantas di batu)',
      lambda: cut(mix((K('impact-sounds/footstep_concrete_000'), 0, 0), (K('impact-sounds/footstep_concrete_001'), 0.1, 0), (K('impact-sounds/footstep_concrete_002'), 0.2, 2)), 0.45, 0.1),
      v=0.6, p=0.4, kumpulan=BAB6)
bunyi('terkam', 'Waris Tambang menerkam (desir galah, kain hujan)',
      lambda: cut(mix((hp(trim(F(855844)), 250), 0, 0), (hp(trim(K('rpg-audio/cloth1')), 400), 0, -6)), 0.5, 0.2), v=0.7, p=0.5, kumpulan=BAB6)
bunyi('runtuh', 'Tiang perigi patah menjadi tunggul (kayu berat terbelah, serpih)',
      lambda: cut(reverb(mix((K('impact-sounds/impactWood_heavy_004'), 0, 0), (lp(K('impact-sounds/impactPlank_medium_002'), 4000), 0.04, -2), (lp(rate(trim(F(346695)), 0.8), 1500), 0.1, -4)), 1.4, -12), 1.6, 0.6),
      v=0.75, p=0.3, kumpulan=BAB6)
bunyi('retak_logam', 'Tepi cap emas retak (logam nipis berdetik)',
      lambda: cut(reverb(mix((hp(K('impact-sounds/impactMetal_light_001'), 1200), 0, 0), (hp(K('impact-sounds/impactGlass_light_002'), 1800), 0.01, -6)), 0.8, -16), 0.7, 0.3),
      lambda: cut(reverb(mix((hp(K('impact-sounds/impactMetal_light_003'), 1200), 0, 0), (hp(K('impact-sounds/impactGlass_light_004'), 1800), 0.01, -6)), 0.8, -16), 0.7, 0.3),
      v=0.6, p=0.6, kumpulan=BAB6)
bunyi('pecah', 'Cap emas pecah (logam berkecai, gong kecil menjawab)',
      lambda: cut(reverb(mix((hp(K('impact-sounds/impactGlass_heavy_002'), 600), 0, 0), (hp(K('impact-sounds/impactMetal_heavy_003'), 400), 0, -4), (trim(F(375556)), 0.25, -8)), 2.0, -10), 2.6, 1.2),
      v=0.75, p=0.1, kumpulan=BAB6)
bunyi('naik', 'Air perigi naik setapak demi setapak (air mengalir dan berdeguk)',
      lambda: cut(fade(lp(hp(F(443870, 6, 10), 100), 3500), 0.4, 1.2), 4.0, 1.2), v=0.6, p=0.1, kumpulan=BAB6)
bunyi('dayung', 'Sampan berdayung pergi (dayung mencecah air dua kali)',
      lambda: cut(mix((hp(trim(F(841834)), 200), 0, 0), (hp(trim(F(398039)), 200), 0.9, -4), (lp(F(838025, 12, 14.5), 3000), 0, -10)), 2.4, 0.8), v=0.6, p=0.2, kumpulan=BAB6)

# Naik tahap: frasa demung gamelan yang naik (rakaman demung sebenar, nota ~318, 351, 398 Hz, kemudian oktaf 636 Hz).
# Calon lain hanya untuk halaman semakan (assets/audio/calon/), tidak dimuat game.
DEMUNG = (487737, 487739, 487740)  # Demung 2, 3, 4
def demung(i, r=1.0, dur=2.6): return fade(rate(trim(F(DEMUNG[i])), r)[: int(dur * SR)], 0.002, 0.8)
def level_a():  # A: empat pukulan naik ke oktaf, ekor bergema
    return cut(reverb(mix((demung(0, 1, 0.9), 0, -2), (demung(1, 1, 0.9), 0.14, -2), (demung(2, 1, 1.2), 0.28, -1),
                          (demung(0, 2.0, 2.6), 0.46, 0)), 1.8, -14), 3.2, 1.4)
def level_b():  # B: dua pukulan terang (nota 3 + oktaf) di atas gong kecil yang lembut
    return cut(reverb(mix((demung(2, 1, 1.2), 0, -1), (demung(0, 2.0, 2.6), 0.18, 0), (hp(F(735855, 0, 3.0), 60), 0.18, -14),
                          (trim(F(466768)), 0.18, -10)), 2.0, -14), 3.4, 1.6)
def level_c():  # C: pukulan serentak demung + saron (sp6) seperti loceng, satu nada naik
    return cut(reverb(mix((demung(1, 1, 1.5), 0, -3), (trim(F(148787)), 0, -6), (demung(2, 2.0, 2.4), 0.2, -1), (lp(trim(F(29664)), 9000), 0.2, -8)), 1.8, -14), 3.2, 1.4)
bunyi('level', 'Naik tahap: demung gamelan naik ke oktaf (calon A, dipilih)', level_a, v=0.75, p=0, vv=0, kumpulan=DUNIA)
CALON = {
    'level_b': (level_b, 'Calon B naik tahap: dua pukulan demung terang + gong kecil lembut'),
    'level_c': (level_c, 'Calon C naik tahap: demung + saron serentak seperti loceng, kemudian nada naik'),
}
bunyi('ilmu', 'Ilmu baharu dipelajari',
      lambda: cut(reverb(mix((trim(F(466768)), 0, 0), (rate(trim(F(466768)), 1.335), 0.2, -3), (hp(F(735855, 0, 3.0), 40), 0.2, -9)), 2.0, -14), 3.2, 1.3),
      v=0.75, p=0, vv=0, kumpulan=DUNIA)

# --- antara muka dan cerita ---
UI = 'Menu, dialog dan misi'
bunyi('talk', 'Dialog: baris seterusnya',
      lambda: cut(lp(trim(K('rpg-audio/bookFlip3')), 6000), 0.2), lambda: cut(lp(trim(K('rpg-audio/bookFlip2')), 6000), 0.25),
      v=0.5, p=1.0, gap=0.08, rms=-22, kumpulan=UI)
bunyi('klik', 'Klik butang menu, tetapan dan panel',
      lambda: cut(lp(trim(K('ui-audio/click3')), 7000), 0.08), lambda: cut(lp(trim(K('ui-audio/click1')), 7000), 0.08),
      v=0.45, p=0.8, gap=0.05, rms=-22, kumpulan=UI)
bunyi('no', 'Tak boleh (penat, ilmu terkunci, darah penuh)',
      lambda: cut(lp(K('impact-sounds/impactWood_light_000'), 2200), 0.2), lambda: cut(lp(K('impact-sounds/impactWood_light_002'), 2200), 0.2),
      v=0.5, p=0.6, gap=0.15, kumpulan=UI)
bunyi('quest', 'Misi dikemas kini / selesai',
      lambda: cut(reverb(mix((trim(K('rpg-audio/bookFlip1'), -40), 0, -2), (trim(F(466768)), 0.1, -3)), 1.4, -14), 2.2, 0.8),
      v=0.6, p=0, vv=1, kumpulan=UI)
bunyi('petunjuk', 'Petunjuk baharu dalam jurnal',
      lambda: cut(reverb(mix((trim(K('rpg-audio/bookFlip2')), 0, 0), (rate(trim(F(466768)), 2 ** (1 / 12)), 0.08, -8)), 1.2, -14), 1.8, 0.7),
      v=0.55, p=0, vv=1, kumpulan=UI)

# --- haiwan dan penduduk ---
HAIWAN = 'Haiwan dan penduduk'
bunyi('salak', 'Amaran anjing liar (salak)',
      lambda: cut(trim(F(277058)), 0.4), lambda: cut(trim(F(827323)), 0.3), lambda: cut(trim(F(625501, 0.6, 1.2)), 0.55),
      v=0.75, p=1.0, kumpulan=HAIWAN)
bunyi('geram', 'Amaran beruang liar (geram)',
      lambda: cut(lp(trim(F(763026, 2.2, 4.6)), 5000), 2.0, 0.4), lambda: cut(lp(trim(F(771873, 0, 0.9)), 5000), 0.9, 0.2),
      v=0.7, p=0.6, kumpulan=HAIWAN)
bunyi('desis', 'Amaran ular tedung (desis)',
      lambda: cut(hp(trim(F(553374, 0.3, 2.8), -26), 800), 1.2, 0.4), lambda: cut(hp(trim(F(241562), -26), 800), 0.9, 0.3),
      v=0.65, p=0.6, kumpulan=HAIWAN)
bunyi('periuk', 'Mak Dinan angkat penutup periuk',
      lambda: cut(lp(trim(K('rpg-audio/metalPot2')), 7000), 0.6, 0.3), lambda: cut(lp(trim(K('rpg-audio/metalPot3')), 7000), 0.6, 0.3),
      v=0.4, p=0.6, kumpulan=HAIWAN)
bunyi('gasing', 'Amat main gasing',
      lambda: cut(fade(F(634288, 2.0, 4.6), 0.01, 0.6), 2.4, 0.8), v=0.45, p=0.6, kumpulan=HAIWAN)
bunyi('ayam', 'Ayam berkokok kecil / berketak',
      lambda: cut(trim(F(668805)), 1.0, 0.2), lambda: cut(trim(F(424076, 0, 1.4)), 1.3, 0.3), v=0.45, p=1.0, kumpulan=HAIWAN)

# --- adegan Bab 1-2 dan pembukaan ---
ADEGAN = 'Adegan Bab 1-2 dan pembukaan'
bunyi('tali', 'Pembukaan: tali timba perigi menegang',
      lambda: cut(fade(lp(trim(F(862995, 1.45, 2.6)), 5000), 0.1, 0.3), 1.1, 0.3), v=0.6, p=0.5, kumpulan=ADEGAN)
bunyi('titis', 'Pembukaan: titis hitam jatuh ke peti',
      lambda: cut(reverb(mix((trim(F(683102)), 0, 0), (lp(K('impact-sounds/impactWood_medium_002'), 600), 0.12, -4)), 1.6, -10), 2.0, 0.8),
      v=0.7, p=0, vv=0, kumpulan=ADEGAN)
bunyi('riak', 'Pembukaan: riak air perigi',
      lambda: cut(fade(F(620648, 44.3, 47.0), 0.25, 0.8), 2.6, 0.8), v=0.6, p=0, vv=0, kumpulan=ADEGAN)
bunyi('ketuk', 'Adegan titi: cincin mengetuk kayu (0, 0.24 s) dan bergeser (0.52-1.05 s)',
      lambda: cut(reverb(mix((cut(trim(F(742356)), 0.15), 0, 0), (cut(trim(F(742356)), 0.15), 0.24, -1),
                             (fade(cut(bp(trim(F(168563)), 1800, 9000), 0.53, 0.15), 0.03, 0.15), 0.52, -6)), 0.7, -16), 1.4, 0.3),
      v=0.75, p=0, vv=0, kumpulan=ADEGAN)

# --- langkah kaki ---
KAKI = 'Langkah kaki'
bunyi('langkah_rumput', 'Langkah di rumput', *[(lambda i=i: cut(hp(trim(K(f'impact-sounds/footstep_grass_00{i}')), 120), 0.3)) for i in range(5)],
      v=0.22, p=1.2, vv=4, gap=0.12, max=2, kumpulan=KAKI, lama=False)
bunyi('langkah_tanah', 'Langkah di tanah dan pasir', *[(lambda i=i: cut(lp(hp(trim(K(f'rpg-audio/footstep0{i}')), 120), 5000), 0.25)) for i in range(5, 10)],
      v=0.18, p=1.2, vv=4, gap=0.12, max=2, kumpulan=KAKI, lama=False)
bunyi('langkah_batu', 'Langkah di batu', *[(lambda i=i: cut(lp(trim(K(f'impact-sounds/footstep_concrete_00{i}')), 5000), 0.2)) for i in range(5)],
      v=0.2, p=1.2, vv=4, gap=0.12, max=2, kumpulan=KAKI, lama=False)
bunyi('langkah_kayu', 'Langkah di titi dan papan kayu', *[(lambda i=i: cut(trim(K(f'impact-sounds/footstep_wood_00{i}')), 0.28)) for i in range(5)],
      v=0.24, p=1.0, vv=4, gap=0.12, max=2, kumpulan=KAKI, lama=False)
bunyi('langkah_lumpur', 'Langkah di lumpur paya dan sarang',
      *[(lambda i=i, a=a: cut(hp(trim(F(i, a, a + 0.6), -22), 120), 0.42)) for i, a in ((488068, 0.15), (488068, 3.18), (488068, 4.24), (488069, 1.0), (488069, 3.4))],
      v=0.22, p=1.0, vv=4, gap=0.12, max=2, kumpulan=KAKI, lama=False)
bunyi('langkah_air', 'Langkah dalam air cetek kolam belut',
      *[(lambda a=a: cut(hp(trim(F(861369, a, a + 0.55), -24), 150), 0.45)) for a in (0.7, 1.25, 2.3, 2.82, 3.48)],
      v=0.22, p=1.0, vv=4, gap=0.12, max=2, kumpulan=KAKI, lama=False)


# --- suasana (gelung) ---
def amb_kampung():
    a = hp(src('f:451945', 100, 148, ch=2), 150, 3)          # unggas tropika dan cengkerik di laman kampung
    t = hp(src('f:737614', 285, 333, ch=2), 300, 3)          # tekukur (merbuk) berkukur dari jauh
    b = hp(src('f:724054', 0, 40.6, ch=2), 300, 3)           # hutan di belakang kampung
    b = np.vstack([b, b[: len(a) - len(b)]]) if len(b) < len(a) else b[: len(a)]
    return loop(norm(a + t * db(-6) + b * db(-14), -26, -6), 4)


def amb_paya():
    a = hp(src('f:615001', 10, 62, ch=2), 150, 3)            # katak di hutan basah
    b = hp(src('f:516927', 0, 33.4, ch=2), 600, 3)           # cengkerik dan riang-riang senja
    b = np.vstack([b, b[: len(a) - len(b)]]) if len(b) < len(a) else b[: len(a)]
    return loop(norm(a + b * db(-6), -26, -6), 4)


def amb_sarang():
    a = src('f:577790', 4, 56, ch=2)                         # malam hutan yang gelap
    d = src('f:874894', 0, 48.4, ch=2)                       # dengung rendah sarang
    m = src('f:783118', 0, 14.2, ch=2)                       # lumpur menggelegak
    n = len(a); d = np.vstack([d, d])[:n]; m = np.vstack([m] * 4)[:n]
    w = src('f:607071', 0, 11.1, ch=2); w = np.vstack([w] * 5)[:n]  # titis air
    return loop(norm(lp(a, 6000) + lp(d, 900) * db(-8) + lp(m, 3000) * db(-14) + w * db(-12), -26, -6), 4)


def amb_bendang():
    a = hp(src('f:451945', 0, 48, ch=2), 150, 3)             # unggas di sawah terbuka
    w = lp(hp(src('f:443870', 0, 45, ch=2), 200, 2), 3000)   # air parit mengalir perlahan
    w = np.vstack([w, w[: len(a) - len(w)]])
    return loop(norm(a + w * db(-16), -26, -6), 4)


def amb_jelapang():
    a = src('f:577498', 40, 88, ch=2)                        # angin dalam bangsal kayu, keriut dan gegar papan
    d = src('f:874894', 0, 48.4, ch=2); d = np.vstack([d, d])[: len(a)]
    return loop(norm(hp(a, 80) + lp(d, 900) * db(-10), -26, -6), 4)


def amb_balai():
    a = src('f:577498', 0, 48, ch=2)                         # balai kayu lama: angin melalui papan, keriut
    b = hp(src('f:451945', 50, 98, ch=2), 600, 3)            # unggas jauh di luar dinding
    return loop(norm(hp(a, 80) + b * db(-18), -27, -6), 4)


def amb_balai_api():
    a = src('f:577498', 0, 48, ch=2)
    f = hp(src('f:182369', 0, 34.2, ch=2), 120, 2); f = np.vstack([f, f[: len(a) - len(f)]])  # tikar terbakar di bilik acuan
    return loop(norm(hp(a, 80) * db(-4) + f, -25, -6), 4)


def amb_jeti_tali():
    a = src('f:838025', 10, 58, ch=2)                        # air menampar tiang jeti
    t = hp(src('f:862995', 0, 48, ch=2), 150, 2)             # tali tambatan tegang berkeriut
    return loop(norm(lp(hp(a, 80), 6000) + t * db(-4), -26, -6), 4)


def amb_jeti():
    a = src('f:838025', 10, 58, ch=2)                        # air menampar tiang jeti
    d = src('f:607071', 0, 11.1, ch=2); d = np.vstack([d] * 5)[: len(a)]   # titisan dari bumbung pondok selepas hujan
    return loop(norm(lp(hp(a, 80), 6000) + hp(d, 300) * db(-20), -26, -6), 4)


def amb_bukit():
    a = src('f:553080', 0, 56, ch=2)                         # perut bukit: gua bergema, tiada pasang
    d = src('f:607071', 0, 11.1, ch=2); d = np.vstack([d] * 6)[: len(a)]   # titis air di setiap cabang
    return loop(norm(lp(hp(a, 50), 3000) + hp(d, 300) * db(-12), -27, -6), 4)


def amb_perigi():
    a = src('f:553080', 0, 56, ch=2)                         # dasar perigi: gema luas, air salur mengalir perlahan
    w = src('f:443870', 0, None, ch=2); w = np.vstack([w] * 2)[: len(a)]
    return loop(norm(hp(a, 60) * db(-3) + lp(hp(w, 120), 2500) * db(-14), -27, -6), 4)


def amb_gua():
    a = src('f:553080', 0, 56, ch=2)                         # gua bergema
    d = src('f:607071', 0, 11.1, ch=2); d = np.vstack([d] * 6)[: len(a)]   # titisan air pasang
    return loop(norm(hp(a, 60) + hp(d, 300) * db(-16), -26, -6), 4)


SUASANA_DEF = {
    'amb_kampung': (amb_kampung, 'Suasana Kampung siang (unggas, tekukur, cengkerik, hutan jauh)', None, 0.55),
    'amb_paya': (amb_paya, 'Suasana Paya senja (katak dan serangga)', 'paya', 0.6),
    'amb_sarang': (amb_sarang, 'Suasana Sarang Buaya (gelap, lumpur menggelegak, titis air)', 'paya', 0.7),
    'amb_bendang': (amb_bendang, 'Suasana Bendang siang (unggas sawah, air parit)', None, 0.55),
    'amb_jelapang': (amb_jelapang, 'Suasana Jelapang (angin dalam bangsal, papan berkeriut, dengung)', None, 0.65),
    'amb_balai': (amb_balai, 'Suasana Balai Lama (balai kayu, angin dan keriut, unggas jauh)', None, 0.55),
    'amb_balai_api': (amb_balai_api, 'Suasana Balai Lama semasa api (tikar terbakar di bilik acuan)', None, 0.6),
    'amb_jeti_tali': (amb_jeti_tali, 'Suasana Jeti Lama sebelum tambatan putus (air menampar tiang, tali tegang berkeriut)', None, 0.55),
    'amb_jeti': (amb_jeti, 'Suasana Jeti Lama selepas tambatan putus (air menampar tiang, titisan selepas hujan)', None, 0.55),
    'amb_gua': (amb_gua, 'Suasana gua pasang surut dan kolam belut (gema, titisan)', None, 0.6),
    'amb_bukit': (amb_bukit, 'Suasana Perut Bukit (gema batu, titis air di cabang penahan)', None, 0.6),
    'amb_perigi': (amb_perigi, 'Suasana dasar perigi (gema luas, air salur perlahan)', None, 0.6),
}


def main():
    if not S or not os.path.isdir(S): sys.exit(__doc__)
    bank, kredit, senarai = {}, [], []
    for name, d in B.items():
        if not d['varian']: continue
        for i, f in enumerate(d['varian']):
            _cur.clear()
            x = fade(norm(f(), d['rms']), 0.001, 0.01)
            rel = f'sfx/{name}_{i + 1}'
            tulis(os.path.join(OUT, rel), x)
            kredit.append((rel, sorted(_cur)))
        vv_ = d['v'] if name in ('talk', 'klik') else round(d['v'] * db(TRIM), 2)
        bank[name] = {k: v for k, v in (('n', len(d['varian'])), ('v', vv_), ('p', d['p']), ('vv', d['vv']), ('gap', d['gap']), ('max', d['max'])) if v is not None}
        senarai.append((d['kumpulan'], name, d['apa'], len(d['varian']), d['lama']))
    for name, (f, apa, sand, v) in SUASANA_DEF.items():
        _cur.clear()
        x = f(); rel = f'suasana/{name}_1'
        tulis(os.path.join(OUT, rel), x, stereo=True)
        kredit.append((rel, sorted(_cur)))
        bank[name] = {'n': 1, 'dir': 'suasana', 'loop': True, 'v': v, **({'sandaran': sand} if sand else {})}
        senarai.append(('Suasana kawasan', name, apa, 1, bool(sand)))
    for name, (f, apa) in CALON.items():  # calon untuk semakan telinga sahaja (tiada dalam js/bunyi.js)
        _cur.clear()
        x = fade(norm(f(), -20), 0.001, 0.01); rel = f'calon/{name}_1'
        tulis(os.path.join(OUT, rel), x)
        kredit.append((rel, sorted(_cur)))
        senarai.append(('Calon naik tahap (semakan sahaja)', name, apa, 1, False))
        bank[name] = {'n': 1, 'dir': 'calon', 'v': bank['level']['v']}
    tulis_js({k: v for k, v in bank.items() if k not in CALON}); tulis_kredit(kredit); tulis_dengar(senarai, bank)
    sz = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(OUT) for f in fs)
    print(f'{len(kredit)} fail x 2 format, {sz / 1024:.0f} KB')


def tulis_js(bank):
    rows = ',\n'.join(f'  {k}: {json.dumps(v, separators=(", ", ": "))}' for k, v in bank.items())
    open(os.path.join(ROOT, 'js', 'bunyi.js'), 'w', encoding='utf8', newline='\n').write(
        '// Dijana oleh tools/bunyi.py (jangan sunting dengan tangan). n varian, v kekuatan, p beza nada (semiton),\n'
        '// vv beza kekuatan (dB), gap jarak minimum (s), max suara serentak, dir folder, loop gelung suasana,\n'
        '// sandaran suasana prosedur bila fail gagal dimuat.\n'
        f'export const BANK = {{\n{rows},\n}};\n')


def sumber_baris(k):
    if k.startswith('k:'):
        pek, f = k[2:].split('/')
        return f'Kenney, *{pek}* `{f}.ogg`', KENNEY[pek], 'Kenney Vleugels (Kenney.nl)'
    m = FS[k[2:]]
    return f'Freesound #{k[2:]} "{m["title"]}"', m['url'], m['author']


def tulis_kredit(kredit):
    L = ['# Kredit bunyi', '', 'Semua kesan bunyi dan suasana dalam folder ini dibina oleh `tools/bunyi.py` daripada rakaman yang',
         'berlesen **CC0 1.0 (domain awam)**: https://creativecommons.org/publicdomain/zero/1.0/ . Atribusi tidak diwajibkan',
         'oleh lesen; senarai ini disimpan sebagai rekod dan penghargaan. Fail Freesound diambil daripada pratonton HQ rasmi',
         'setiap bunyi, dan lesen CC0 disahkan pada halaman bunyi itu semasa dimuat turun (Disember 2026).',
         '', 'Setiap fail ada dua format: `.ogg` (utama) dan `.mp3` (sandaran untuk browser tanpa Ogg Vorbis).',
         '', '## Sumber', '', '| Sumber | URL | Pengarang | Lesen |', '| --- | --- | --- | --- |']
    semua = sorted({s for _, ss in kredit for s in ss})
    for k in semua:
        a, u, p = sumber_baris(k); L.append(f'| {a} | {u} | {p} | CC0 1.0 |')
    L += ['', '## Fail', '', '| Fail | Dibina daripada |', '| --- | --- |']
    for rel, ss in kredit:
        L.append(f'| `{rel}.ogg`, `{rel}.mp3` | ' + '; '.join(f'{sumber_baris(s)[0]} ({sumber_baris(s)[2]})' for s in ss) + ' |')
    p = os.path.join(OUT, 'CREDITS.md'); lama = open(p, encoding='utf8').read() if os.path.exists(p) else ''
    m = re.search(r'<!-- muzik:mula -->.*?<!-- muzik:tamat -->', lama, re.S)  # bahagian muzik ditulis oleh tools/muzik.py
    open(p, 'w', encoding='utf8', newline='\n').write('\n'.join(L) + '\n' + ('\n' + m.group(0) + '\n' if m else ''))


def tulis_dengar(senarai, bank):
    keep = ('dir', 'v', 'p', 'vv')
    data = json.dumps([{'k': k, 'id': n, 'apa': a, 'n': c, 'lama': l, **{q: bank[n][q] for q in keep if q in bank[n]}} for k, n, a, c, l in senarai], ensure_ascii=False)
    tpl = open(os.path.join(ROOT, 'tools', 'dengar.tpl.html'), encoding='utf8').read()
    open(os.path.join(ROOT, 'tools', 'dengar.html'), 'w', encoding='utf8', newline='\n').write(tpl.replace('/*SENARAI*/[]', data))


if __name__ == '__main__':
    main()
