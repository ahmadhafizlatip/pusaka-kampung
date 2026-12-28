"""Gubah muzik game daripada sampel alat CC0: gamelan, rebana, gendang, gambus, seruling dan serunai.

Guna:  python tools/muzik.py <folder-sumber> [nama ...]      (perlu ffmpeg, NumPy, SciPy; sama seperti tools/bunyi.py)

Folder sumber (tidak disimpan dalam repo):
  <sumber>/fs/<id>.ogg        pratonton HQ Freesound, lesen CC0 disahkan (metadata dalam tools/bunyi_sumber.json)
  <sumber>/vcsl/<laluan>      fail asal Versilian Community Sample Library, https://github.com/sgossner/VCSL (CC0)
  <sumber>/vsco/<laluan>      fail asal VSCO 2 Community Edition, https://github.com/sgossner/VSCO-2-CE (CC0)

Menulis:
  assets/audio/muzik/<lagu>_<lapis>.ogg|mp3   gelung stereo tanpa jahitan; lapis a = jelajah, b = tempur (dimainkan serentak)
  assets/audio/muzik/sting_<nama>.ogg|mp3     detik pendek (menang, misi, petunjuk, pengsan)
  js/lagu.js                                  senarai lagu untuk js/audio.js (tempoh, lapis, sandaran prosedur, slot yang belum digubah)
  assets/audio/CREDITS.md                     bahagian Muzik (antara penanda muzik), bahagian kesan bunyi tidak disentuh

Semua lagu dalam satu laras: tonik 199.2 Hz, darjah 1 2 3 4 5 6 7 = 0 100 400 500 700 811 985 sen. Darjah 6 dan 7 diambil
terus daripada bilah demung sebenar (318.3 dan 351.9 Hz), jadi sampel demung tidak perlu diubah nada; warna Hijaz (2 ke 3)
untuk gambus, seruling dan serunai, dan lima nada 1 2 4 5 6 untuk gamelan. Setiap nota ialah sampel alat sebenar yang
diubah nada; bonang sahaja disintesis (tiada sampel bonang CC0). Gelung: ekor gema dan gong di hujung dilipat semula ke
kepala, jadi fail bersambung tanpa jahitan bila dimainkan berulang.
"""
import json, os, re, subprocess, sys
import numpy as np
from scipy import signal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bunyi as BN  # noqa: E402  (alat olah dan pemuat yang sama)

SR, S, ROOT = BN.SR, BN.S, BN.ROOT
OUT = os.path.join(ROOT, 'assets', 'audio', 'muzik')
db, hp, lp, bp = BN.db, BN.hp, BN.lp, BN.bp
T1 = 199.2
SEN = [0, 100, 400, 500, 700, 811, 985]
def hz(d, o=0): return T1 * 2 ** (o + SEN[d - 1] / 1200)


# ---------- sampel ----------
REPO = {'vcsl': ('VCSL (Versilian Community Sample Library)', 'https://github.com/sgossner/VCSL', 'Versilian Studios / Sam Gossner'),
        'vsco': ('VSCO 2 Community Edition', 'https://github.com/sgossner/VSCO-2-CE', 'Versilian Studios / Sam Gossner')}
_raw, pakai = {}, set()


def raw(key):
    if key not in _raw:
        k, p = key.split(':', 1)
        path = os.path.join(S, 'fs', p + '.ogg') if k == 'f' else os.path.join(S, k, p)
        x = BN._load(path, 1)
        x = hp(x, 30)
        _raw[key] = BN.trim(x, -42, 0.002)
    return _raw[key]


def nama_hz(n, naik=1):
    """nama nota fail VCSL/VSCO (konvensi C3 = C tengah) ke Hz"""
    m = re.match(r'([A-Ga-g])(#?)(\d)', n); i = 'C D EF G A B'.index(m.group(1).upper()) + (1 if m.group(2) else 0)
    return 440 * 2 ** ((i + 12 * (int(m.group(3)) + naik + 1) - 69) / 12)


def rms_aktif(x):
    a = np.abs(x); act = x[a > a.max() * 0.1]
    return np.sqrt(np.mean(act ** 2)) + 1e-12


def ubah(x, r):
    """ubah nada: r kadar tetap, atau tatasusunan kadar bagi setiap sampel keluaran (lentur, vibrato)"""
    if np.isscalar(r):
        if abs(r - 1) < 1e-4: return x.copy()
        if r > 1: x = lp(x, SR * 0.45 / r, 4)
        n = int((len(x) - 1) / r)
        return np.interp(np.arange(n) * r, np.arange(len(x)), x)
    if r.max() > 1: x = lp(x, SR * 0.45 / r.max(), 4)
    pos = np.concatenate([[0.0], np.cumsum(r)[:-1]]); pos = pos[pos < len(x) - 1]
    return np.interp(pos, np.arange(len(x)), x)


def pudar(x, i, o):
    x = x.copy(); n = len(x); fi = min(n, int(i * SR)); fo = min(n, int(o * SR))
    if fi: x[:fi] *= np.linspace(0, 1, fi)
    if fo: x[-fo:] *= np.linspace(1, 0, fo) ** 1.5
    return x


class Alat:
    """Alat bernada: senarai (kunci, f0). jenis 'pukul' (berbunyi sendiri), 'tiup' (dipotong ikut tempoh nota)."""
    def __init__(s, nama, sampel, jenis='pukul', maks=4.0, redam=None, lepas=0.12, olah=None, lentur=0, lentur_t=0.05, rms=-20):
        s.nama, s.jenis, s.maks, s.redam, s.lepas, s.olah, s.lentur, s.lentur_t = nama, jenis, maks, redam, lepas, olah, lentur, lentur_t
        s.sampel = sampel; s.rms = rms; s.cache = {}

    def asas(s, key):
        x = raw(key)
        return x * (db(s.rms) / rms_aktif(x[: int(0.6 * SR)]))

    def nota(s, f, dur):
        key, f0 = min(s.sampel, key=lambda k: abs(np.log2(f / k[1])))[:2]
        pakai.add(key)
        ck = (key, round(f, 2), round(dur, 2) if s.jenis == 'tiup' or s.redam else None)
        if ck in s.cache: return s.cache[ck]
        x = s.asas(key); r = f / f0
        if s.lentur:  # serunai/seruling: masuk dari bawah nada, kemudian tepat
            n = int(len(x) / r) + 1; t = np.arange(n) / SR
            y = ubah(x, r * 2 ** (-s.lentur * np.exp(-t / s.lentur_t) / 1200))
        else: y = ubah(x, r)
        if s.jenis == 'tiup':
            n = int(min(dur + s.lepas, len(y) / SR) * SR); y = pudar(y[:n], 0.004, min(s.lepas, n / SR * 0.5))
        elif s.redam:
            n = int(min(dur + s.redam, s.maks, len(y) / SR) * SR); y = pudar(y[:n], 0.0005, min(s.redam, n / SR * 0.5))
        else:
            n = int(min(s.maks, len(y) / SR) * SR); y = pudar(y[:n], 0.0005, min(0.6, n / SR * 0.4))
        if s.olah: y = s.olah(y)
        s.cache[ck] = y
        return y


class Kit:
    """Dram: setiap pukulan (huruf) ialah senarai sampel, dimainkan bergilir"""
    def __init__(s, nama, pukulan, maks=1.6, rms=-18):
        s.nama, s.pukulan, s.maks, s.rms, s.n, s.cache = nama, pukulan, maks, rms, {}, {}

    def nota(s, k, dur):
        lst = s.pukulan[k]; i = s.n.get(k, 0); s.n[k] = i + 1
        key = lst[i % len(lst)]; r = 1.0
        if isinstance(key, tuple): key, r = key
        pakai.add(key)
        if (key, r) not in s.cache:
            x = raw(key); x = x * (db(s.rms) / rms_aktif(x[: int(0.3 * SR)]))
            x = ubah(x, r); n = int(min(s.maks, len(x) / SR) * SR)
            s.cache[(key, r)] = pudar(x[:n], 0.0003, min(0.25, n / SR * 0.4))
        return s.cache[(key, r)]


class Bonang:
    """Bonang (periuk gangsa) disintesis: separa harmonik bonang, ombak dua nada hampir sama, hentakan pemukul berbalut."""
    nama = 'bonang'
    def __init__(s, maks=2.6): s.maks, s.cache = maks, {}

    def nota(s, f, dur):
        k = round(f, 2)
        if k in s.cache: return s.cache[k]
        n = int(s.maks * SR); t = np.arange(n) / SR; rng = np.random.default_rng(int(f * 10))
        y = np.zeros(n)
        for ratio, a, dec in ((1, 1, 1.5), (1.0045, 0.55, 1.4), (2.71, 0.22, 0.55), (4.05, 0.1, 0.3), (5.9, 0.05, 0.18)):
            ph = rng.uniform(0, 2 * np.pi); fr = f * ratio * (1 + 0.004 * np.exp(-t / 0.03))
            y += a * np.exp(-t / dec) * np.sin(2 * np.pi * np.cumsum(fr) / SR + ph)
        y *= 1 - np.exp(-t / 0.0015)
        y += lp(bp(rng.standard_normal(n), 1500, 5000), 6000) * np.exp(-t / 0.012) * 0.15
        y = pudar(y, 0, 0.4); y *= db(-20) / rms_aktif(y[: int(0.6 * SR)])
        s.cache[k] = y
        return y


def serunai_olah(y):  # buluh berganda yang sengau: tepu lembut + lonjak 1.4-3 kHz
    y = np.tanh(y * db(14)) * db(-14)
    return hp(y + bp(y, 1400, 3200) * 1.2, 280)


def seruling_olah(y):  # buluh: lembut, nafas berdesir mengikut kekuatan nada
    env = np.convolve(np.abs(y), np.ones(441) / 441, 'same')
    nafas = bp(np.random.default_rng(len(y)).standard_normal(len(y)), 1800, 7000) * env * 0.18
    return lp(y, 5200) + nafas


def gambus_olah(y): return lp(hp(y, 70), 6500)


def vib_olah(y): return lp(y, 2400)


# ---------- alat ----------
FD = 'vcsl:Membranophones/Struck Membranophones/Frame Drum/'
DB = 'vcsl:Membranophones/Struck Membranophones/Darbuka/'
SD = 'vcsl:Idiophones/Struck Idiophones/Slit Drum/'
G1 = 'vcsl:Idiophones/Struck Idiophones/Gong 1/'
G2 = 'vcsl:Idiophones/Struck Idiophones/Gong 2/'
REC = 'vcsl:Aerophones/Edge-blown Aerophones/Baroque {} Recorder/SusVib/{}Recorder_SusVib_{}_rr1_Main.wav'
OBOE = 'vsco:Woodwinds/Oboe/Vib/Oboe_Vib_{}_v3_Main.wav'
BAL = 'vcsl:Idiophones/Struck Idiophones/Balafon/Soft Mallet/EthnicXylo_softM_{}_vl2_{}_Mid.wav'
VIB = 'vcsl:Idiophones/Struck Idiophones/Vibraphone/Bowed/Vibes_bowed_{}_rr1_Main.wav'


def alat_semua():
    A = {}
    A['demung'] = Alat('demung', [('f:487737', 318.3), ('f:487739', 351.9), ('f:487740', 398.4), ('f:399', 318.3)], redam=0.35, maks=4.5)
    A['saron'] = Alat('saron', [('f:29664', 952.8), ('f:487740', 398.4 * 2), ('f:487739', 351.9 * 2)], redam=0.25, maks=3.0)
    A['gambang'] = Alat('gambang', [(BAL.format(n, 'rr2' if n == 'F5' else 'rr1'), nama_hz(n)) for n in ('C#3', 'F3', 'C4', 'F4', 'C5', 'F5')], maks=1.4)
    A['bonang'] = Bonang()
    A['gong'] = Alat('gong', [(G1 + 'gong_f.wav', 140.3), (G1 + 'gong_mf.wav', 140.3)], maks=16, rms=-20)
    A['gonglembut'] = Alat('gonglembut', [(G1 + 'gong_p.wav', 143.3)], maks=16)
    A['tamtam'] = Alat('tamtam', [('f:853654', 172.3)], maks=14, olah=lambda y: lp(y, 1800))
    A['kempul'] = Alat('kempul', [(G2 + 'hit_full1.mp3', 281.0)], maks=7)
    A['kenong'] = Alat('kenong', [('f:466768', 296.1)], maks=2.8)
    A['dengung'] = Alat('dengung', [(VIB.format(n), nama_hz(n)) for n in ('A2', 'E3', 'G3', 'D4', 'A4')], jenis='tiup', lepas=2.0, olah=vib_olah, rms=-22)
    A['seruling'] = Alat('seruling', [(REC.format('Alto', 'Alt', n), nama_hz(n)) for n in ('F3', 'G#3', 'A#3', 'C4', 'D4', 'E4', 'F#4', 'G#4', 'A#4', 'C5', 'D5')]
                         + [(REC.format('Tenor', 'Ten', n), nama_hz(n)) for n in ('C3', 'D3', 'E3', 'F#3')], jenis='tiup', lepas=0.25, olah=seruling_olah, lentur=60, lentur_t=0.05)
    A['serunai'] = Alat('serunai', [(OBOE.format(n), nama_hz(n)) for n in ('A#2', 'D3', 'F3', 'A#3', 'D4', 'F4', 'A#4', 'D5')], jenis='tiup', lepas=0.1, olah=serunai_olah, lentur=90, lentur_t=0.035)
    A['gambus'] = Alat('gambus', [('f:172682', 97.6), ('f:172683', 110.4), ('f:172684', 131.2)], redam=0.5, maks=2.0, olah=gambus_olah)
    A['rebana'] = Kit('rebana', {
        'D': [FD + 'HDrumS_Hit_v3_rr1_Sum.wav', FD + 'HDrumS_Hit_v3_rr2_Sum.wav'],
        'B': [FD + 'HDrumL_Hit_v3_rr1_Sum.wav', FD + 'HDrumL_Hit_v3_rr2_Sum.wav'],
        'p': [FD + 'HDrumS_HitMuted_v3_rr1_Sum.wav', FD + 'HDrumS_HitMuted_v3_rr2_Sum.wav'],
        'm': [FD + 'HDrumL_HitMuted_v3_rr1_Sum.wav', FD + 'HDrumL_HitMuted_v3_rr2_Sum.wav'],
        't': ['f:88594', (DB + 'Darbuka_2_hit_vl2_rr1.wav', 1.06)],
    }, maks=1.2)
    A['gendang'] = Kit('gendang', {
        'D': [DB + 'Darbuka_1_hit_vl2_rr1.wav', DB + 'Darbuka_1_hit_vl2_rr2.wav'],
        't': [DB + 'Darbuka_2_hit_vl2_rr1.wav', DB + 'Darbuka_2_hit_vl2_rr2.wav'],
        'k': [DB + 'Darbuka_3_hit_vl2_rr1.wav', DB + 'Darbuka_3_hit_vl2_rr2.wav'],
        'p': [DB + 'Darbuka_4_hit_vl2_rr1.wav', DB + 'Darbuka_5_hit_vl2_rr1.wav', DB + 'Darbuka_4_hit_vl2_rr2.wav'],
        'B': ['f:797455'], 'b': ['f:797458'],
    }, maks=1.4)
    A['kentung'] = Kit('kentung', {'h': [SD + 'LogDrumHi_MedM_v3_rr1_Sum.wav'], 'l': [SD + 'LogDrumLo_MedM_v3_rr1_Sum.wav']}, maks=1.5)
    A['beras'] = Kit('beras', {'s': [('f:609774', 1.0)]}, maks=1.75)
    return A


# campuran setiap alat: (gain dB, hantar gema dB, pan -1..1)
CAMPUR = {
    'demung': (-5, -11, -0.2), 'saron': (-12, -10, 0.3), 'gambang': (-11, -12, -0.4), 'bonang': (-15, -10, 0.4),
    'gong': (-3, -14, 0.0), 'gonglembut': (-6, -12, 0.0), 'tamtam': (-20, -8, 0.0), 'kempul': (-9, -12, 0.1), 'kenong': (-15, -10, -0.15),
    'dengung': (-21, -6, 0.0), 'seruling': (-8, -6, 0.15), 'serunai': (-10, -11, 0.2), 'gambus': (-6, -14, -0.15),
    'rebana': (-9, -17, 0.05), 'gendang': (-7, -16, -0.05), 'kentung': (-10, -7, -0.35), 'beras': (-16, -14, 0.3),
}


# ---------- penggubah ----------
def tokens(p): return p.replace('|', ' ').split()


class Lagu:
    def __init__(s, nama, bpm, bar, gelung=True, ekor=14.0, gema=2.4, apa='', saat=None, aras=None):
        s.nama, s.bpm, s.bar, s.gelung, s.gema, s.apa = nama, bpm, bar, gelung, gema, apa
        s.aras = SASARAN if aras is None else aras  # RMS sasaran (dBFS); lagu yang banyak senyap lebih rendah
        s.sd = 60 / bpm / 4  # satu langkah 1/16
        s.N = int(round((saat if saat else bar * 16 * s.sd) * SR)); s.M = s.N + int(ekor * SR)
        s.bus = {}; s.rng = np.random.default_rng(sum(map(ord, nama)))

    def t(s, bar, langkah=0): return (bar * 16 + langkah) * s.sd

    def tambah(s, lapis, alat, x, t, v):
        i = max(0, int(round(t * SR)))
        if i >= s.M: return
        b = s.bus.setdefault((lapis, alat.nama), np.zeros(s.M)); n = min(len(x), s.M - i)
        b[i:i + n] += x[:n] * v

    def satu(s, lapis, alat, t, f, v=0.8, dur=1.0):
        s.tambah(lapis, alat, alat.nota(f, dur), t, v)

    def corak(s, lapis, alat, p, bar=0, r=2, o=0, v=0.8, ulang=1, hum=0.005, vr=0.12, ayun=0.0, langkah=0):
        """p: satu token bagi setiap r langkah 1/16. Nota 1-7 (awalan ' naik oktaf, , turun), '-' sambung, '.' senyap,
        huruf = pukulan dram. Akhiran > kuat, _ lembut. ayun: tolak 1/16 genap ke belakang (pecahan langkah)."""
        tk = tokens(p); n = len(tk)
        for u in range(ulang):
            for i, tok in enumerate(tk):
                if tok in '.-': continue
                hold = 1
                while i + hold < n and tk[i + hold] == '-': hold += 1
                k = (u * n + i) * r + langkah
                t = s.t(bar, k) + (ayun * s.sd if k % 2 else 0) + s.rng.normal(0, hum)
                acc = 1.0
                if tok.endswith('>'): acc, tok = 1.35, tok[:-1]
                elif tok.endswith('_'): acc, tok = 0.55, tok[:-1]
                vel = v * acc * (1 - s.rng.uniform(0, vr))
                m = re.fullmatch(r"([',]*)(\d)", tok)
                if m: f = hz(int(m.group(2)), o + m.group(1).count("'") - m.group(1).count(','))
                else: f = tok
                s.tambah(lapis, alat, alat.nota(f, hold * r * s.sd), max(0.0, t), vel)
        return n * r * ulang

    def campur(s, lapis):
        out = np.zeros((s.M, 2)); hantar = np.zeros((s.M, 2)); laporan = []
        for (l, nama), x in s.bus.items():
            if l != lapis: continue
            g, rv, pan = CAMPUR[nama]
            a = (pan + 1) * np.pi / 4; st = np.stack([x * np.cos(a), x * np.sin(a)], 1) * db(g)
            out += st; hantar += st * db(rv)
            laporan.append((nama, 20 * np.log10(np.sqrt(np.mean(st[: s.N] ** 2)) + 1e-12)))
        out += gema(hantar, s.gema, s.nama + lapis)
        if s.gelung:  # lipat ekor ke kepala: gelung tanpa jahitan
            y = out[: s.N].copy(); tail = out[s.N:]
            for k in range(0, len(tail), s.N): y[: min(s.N, len(tail) - k)] += tail[k: k + s.N]
            return y, laporan
        return out, laporan


def gema(x, rt, seed):
    """gema stereo: pantulan awal + ekor hingar menyusut (RT60 = rt), kiri/kanan tidak sama supaya luas"""
    rng = np.random.default_rng(sum(map(ord, seed))); n = int(rt * 1.2 * SR); t = np.arange(n) / SR
    out = np.zeros_like(x)
    for c in range(2):
        ir = rng.standard_normal(n) * np.exp(-6.9 * t / rt)
        ir = lp(ir, 5500) * 0.7 + lp(ir, 1800) * 0.6 * np.exp(-3 * t / rt)
        ir[: int(0.022 * SR)] = 0
        for d, a in ((0.011, 0.5), (0.019, 0.35), (0.027, 0.28), (0.041, 0.2)):
            ir[int((d + 0.004 * c) * SR)] += a
        ir /= np.sqrt(np.sum(ir ** 2))
        out[:, c] = signal.oaconvolve(x[:, c], ir)[: len(x)]
    return hp(out, 120)


# ---------- lagu ----------
def B(*bars): return ' | '.join(bars)
def senyap(bar, r): return ' '.join(['.'] * (bar * 16 // r))


def tema(A):
    """Tajuk: 72 bpm, 16 bar. Demung melangkah perlahan, gong setiap 8 bar, seruling membawa tema yang tergantung."""
    L = Lagu('tema', 72, 16, gema=2.8, apa='Skrin tajuk: seruling di atas demung dan gong, tenang tetapi berahsia')
    dem = B("'1 . 7 .", '6 . 5 .', '6 . 7 .', "'1 . . .", "'2 . '1 .", '7 . 6 .', '5 . 6 .', '7 . . .',
            "6 . 7 .", "'1 . '2 .", "'1 . 7 .", '6 . . .', '5 . 6 .', '7 . 6 .', '5 . 4 .', '5 . . .')
    L.corak('a', A['demung'], dem, r=4, v=0.85)
    # saron menggandakan demung (dua kali setiap nota) separuh kedua
    sar = ' '.join(f'{t} {t}' if t not in '.-' else '. .' for t in tokens(dem)[32:])
    L.corak('a', A['saron'], sar, bar=8, r=2, v=0.5, o=1)
    L.corak('a', A['bonang'], B(*['. 5 . 6 . 5 . 4', ". 2 . '1 . 2 . 4"] * 6), bar=4, r=2, v=0.45, o=1)
    L.corak('a', A['seruling'], B('5 - - - 6 - 5 4', '3 - - - 2 - - -', '1 - 2 3 4 - 3 2', '3 - - - - - . .',
                                  "5 - 6 - '1 - 7 6", '5 - - - 4 3 4 -', '3 - - 2 1 - 2 -', '1 - - - - - . .',
                                  '4 - 5 - 6 - 5 4', '3 - 2 - 3 - 4 -', '2 - - - 1 - ,7 -', '1 - - - - - . .'), bar=4, r=2, v=0.8, o=1)
    L.corak('a', A['gambus'], B(*['1 . 5 . \'1 5 . 5'] * 4, *[',6 . 3 . 6 3 . 3'] * 2, *[',5 . 2 . 5 2 . 2'] * 2), bar=8, r=2, v=0.55, o=-1)
    L.corak('a', A['dengung'], '1 - - - 1 - - - 6 - - - 5 - - -', r=16, v=0.8)
    L.corak('a', A['gong'], '1 . . . . . . . 1 . . . . . . .', r=16, v=0.9, o=-1)
    L.corak('a', A['kempul'], '. . . . 6 . . . . . . . 5 . . .', r=16, v=0.7)
    L.corak('a', A['kenong'], ". . '1 . . . '1 . . . '1 . . . '1 .", r=16, v=0.5)
    L.corak('a', A['rebana'], senyap(4, 1) + ' ' + ' '.join(['D_ . . . . . . . p_ . . . . . p_ .'] * 12), r=1, v=0.6)
    return L


def pembukaan(A):
    """Pembukaan 20 s (js/intro.js): ikut babak surat 0 s, bayang 5 s, peti 8.6 s, air 11 s, siang 16 s. Tali (1.3, 3.1 s),
    titis (9.6 s) dan riak (14.8 s) ialah kesan bunyi; muzik memberi ruang di detik itu."""
    L = Lagu('pembukaan', 60, 6, gelung=False, ekor=6, gema=3.0, saat=21.0, apa='Pembukaan 20 saat, setiap babak ada detik muzik sendiri')
    sec = lambda s: s
    L.satu('a', A['dengung'], sec(0.0), hz(1, 0), 0.7, 8.0)
    for t, d, v in ((0.9, 5, 0.55), (2.1, 6, 0.5), (3.9, 5, 0.45)):
        L.satu('a', A['seruling'], t, hz(d, 1), v, 0.9)
    L.satu('a', A['gong'], 5.0, hz(1, -1), 0.85)
    for k, d in enumerate((1, 7, 6, 5)):  # bayang jatuh: demung turun
        L.satu('a', A['demung'], 5.05 + k * 0.75, hz(d, 1 if d == 1 else 0), 0.8 - k * 0.08, 0.7)
    L.satu('a', A['dengung'], 5.0, hz(6, -1), 0.6, 6.0)
    L.satu('a', A['kentung'], 8.6, 'l', 0.7); L.satu('a', A['kentung'], 8.95, 'l', 0.45)
    L.satu('a', A['tamtam'], 11.0, hz(1, -1) * 1.5, 0.8)
    L.satu('a', A['gong'], 11.0, hz(1, -1), 0.95)
    L.satu('a', A['dengung'], 11.0, hz(1, 0), 0.8, 5.5); L.satu('a', A['dengung'], 11.2, hz(5, 0), 0.5, 5.0)
    for t, d, du in ((11.6, 3, 1.2), (12.9, 2, 1.0), (14.0, 1, 1.6)):
        L.satu('a', A['seruling'], t, hz(d, 1), 0.7, du)
    L.satu('a', A['kempul'], 16.0, hz(5, 0), 0.7)
    for k, d in enumerate((1, 5, 1, 2, 3, 5)):  # siang: gambus naik perlahan
        L.satu('a', A['gambus'], 16.1 + k * 0.42, hz(d, 0 if k < 2 else 1 if d == 1 and k == 2 else 0), 0.6)
    for t, d in ((16.4, 6), (17.6, 7), (18.8, 1)):
        L.satu('a', A['demung'], t, hz(d, 1 if d == 1 else 0), 0.7, 1.2)
    L.satu('a', A['seruling'], 18.2, hz(5, 1), 0.55, 2.2)
    L.satu('a', A['gonglembut'], 19.0, hz(1, -1), 0.7)
    return L


def kampung(A):
    """Kampung siang: 100 bpm, 16 bar, rentak zapin. Lapis b: gendang silat, serunai menjawab gambus, gong setiap 2 bar."""
    L = Lagu('kampung', 100, 16, gema=2.0, apa='Kampung siang: gambus dan rebana zapin; lapis tempur gendang silat dan serunai')
    zap = 'D . . t . . p . D . t . p . . .'; zap2 = 'D . . t . . p . D . t t p . t .'
    L.corak('a', A['rebana'], B(zap, zap, zap, zap2), r=1, v=0.65, ulang=4, ayun=0.12)
    gb = {0: B('1 . 2 3 4 . 3 2', "1 . . ,7 1 . . ."), 4: B('4 . 5 6 5 . 4 3', '4 . 3 2 1 . . .'),
          8: B('5 . 6 5 4 . 3 4', '3 2 1 2 3 . . .'), 12: B('4 . 3 2 1 . 2 ,7', '1 . . . . . . .')}
    for b in range(0, 16, 2):
        L.corak('a', A['gambus'], gb.get(b, B(',1 . . . ,5 . ,1 .', ',5 . . . ,1 . . .')), bar=b, r=2, v=0.85 if b in gb else 0.5, ayun=0.12)
    L.corak('a', A['gambang'], B("'1 5 6 5 4 5 2 4", "'1 5 6 5 4 2 1 2"), r=2, v=0.45, o=1, ulang=8, ayun=0.12)
    L.corak('a', A['kempul'], '5 . . . . . . . . . . . . . . . ' * 4, r=4, v=0.6)
    L.corak('a', A['kenong'], ". . . . . . . . '1 . . . . . . . " * 4, r=4, v=0.45)
    L.corak('a', A['gonglembut'], '1 . . . . . . . . . . . . . . .', r=16, v=0.6, o=-1)
    L.corak('a', A['dengung'], '1 - - - 1 - - - 1 - - - 1 - - -', r=16, v=0.45)
    # --- lapis tempur ---
    gA = 'D . t k . k D . t . D k t . k .'; gB = 'D . t k . k D . t k D . p . p p'
    L.corak('b', A['gendang'], B(gA, gB), r=1, v=0.8, ulang=8, ayun=0.1)
    L.corak('b', A['gendang'], 'B . . . . . . . b . . . . . . . ' * 16, r=1, v=0.75)
    sr = {2: B('5 - 6 5 4 - 3 4', '5 - - - . . . .'), 6: B("'1 - 7 6 5 - 6 '1", '7 - 6 - 5 - - -'),
          10: B('4 - 5 6 5 4 3 2', '3 - - - . . . .'), 14: B('2 - 3 4 5 - 4 3', '2 - 1 - - - . .')}
    for b, p in sr.items(): L.corak('b', A['serunai'], p, bar=b, r=2, v=0.85, o=1)
    L.corak('b', A['gong'], '1 . . . . . . . ' * 4, r=4, v=0.75, o=-1)
    L.corak('b', A['demung'], B("'1 . 7 . 6 . 5 .", '6 . 5 . 4 . 5 .', "6 . 7 . '1 . '2 .", "'1 . 7 . 6 . 5 ."), r=2, v=0.75, ulang=4)
    L.corak('b', A['bonang'], B(*[". 5 . '1 . 5 . 6"] * 3, ". 4 . 5 . 6 . '1"), r=2, v=0.4, o=1, ulang=4)
    return L


def paya(A):
    """Paya senja: 60 bpm, 12 bar. Dengung bilah, demung perlahan, seruling jauh. Lapis b: saron berlari, gendang rendah, serunai."""
    L = Lagu('paya', 60, 12, gema=3.4, apa='Paya senja: dengung, demung perlahan, seruling jauh; lapis tempur saron, gendang dan serunai')
    L.corak('a', A['dengung'], '1 - - 1 - - 6 - - 5 - -', r=16, v=0.75)
    L.corak('a', A['demung'], B("'1 . 7 .", '6 . . .', '5 . 6 .', '7 . . .', '6 . 5 .', '4 . . .', '5 . 6 .', '7 . 6 .',
                                '5 . . .', '4 . 5 .', '6 . 7 .', "'1 . . ."), r=4, v=0.7)
    for b, p in {2: B('3 - - - 2 - - -', '1 - - - - - . .'), 6: B('4 - 3 - 2 - 3 -', '2 - - - - - . .'),
                 10: B('5 - 4 - 3 - 2 -', '1 - - - - - - .')}.items():
        L.corak('a', A['seruling'], p, bar=b, r=2, v=0.6, o=1)
    L.corak('a', A['kentung'], B('. . . . . . . . l . . . . . . .', senyap(3, 1), '. . . . h . l . . . . . . . . .', senyap(3, 1),
                                 '. . . . . . . . . . l_ . . . . .', senyap(3, 1)), r=1, v=0.55)
    L.corak('a', A['gonglembut'], '1 . . . . . . . . . . .', r=16, v=0.7, o=-1)
    L.corak('a', A['kempul'], '. . . . 6 . . . 5 . . .', r=16, v=0.55)
    L.corak('a', A['rebana'], 'B_ . m_ . . . . . . . . . . . . . ' * 12, r=1, v=0.6)
    # --- lapis tempur ---
    L.corak('b', A['saron'], B("'1 . 7 '1 6 . 7 6 5 . 6 5 4 . 5 6", "5 . 4 5 6 . 7 6 '1 . 7 6 5 . 4 5"), r=1, v=0.5, o=0, ulang=6)
    L.corak('b', A['gendang'], 'B . . k D . t . B . k . D k t k ' * 12, r=1, v=0.75)
    for b, p in {0: B('3 - - - 4 - 3 2', '1 - - - - - - -'), 4: B('5 - - - 6 - 5 4', '3 - - - - - - -'),
                 8: B('6 - 5 - 4 - 3 -', '2 - - - 1 - - -')}.items():
        L.corak('b', A['serunai'], p, bar=b, r=2, v=0.75, o=1)
    L.corak('b', A['gong'], '1 . 1 . 1 . 1 . 1 . 1 .', r=16, v=0.6, o=-1)
    return L


def sarang(A):
    """Sarang Buaya: 66 bpm, 12 bar, gelap. Lapis b: pertarungan Buaya Putih (gendang berat, serunai mendesak, gong setiap bar)."""
    L = Lagu('sarang', 66, 12, gema=3.8, apa='Sarang Buaya: dengung bersilang, gong rendah, kentung; lapis bos Buaya Putih')
    L.corak('a', A['dengung'], '1 - - - 1 - - - 1 - - -', r=16, v=0.7, o=-1)
    L.corak('a', A['dengung'], '. . 2 - - - 2 - - - 2 -', r=16, v=0.4, o=-1)
    L.corak('a', A['gong'], '1 . . . . . 1 . . . . .', r=16, v=0.85, o=-1)
    L.corak('a', A['tamtam'], '. . . 1 . . . . . 1 . .', r=16, v=0.6, o=-1)
    L.corak('a', A['kentung'], B('. . . . . . l . . . . . . . . .', senyap(2, 1), '. . . . l . . . . . . . l_ . . .', senyap(2, 1),
                                 '. . . . . . . . h_ . l . . . . .', senyap(2, 1), '. . l . . . . . . . . . . . . .', senyap(2, 1)), r=1, v=0.6)
    L.corak('a', A['demung'], B('6 . . .', '. . . .', '5 . . .', '. . . .', '6 . 7 .', '. . . .', '6 . . .', '. . . .', '5 . . .', '4 . . .', '5 . 6 .', '7 . . .'), r=4, v=0.6)
    L.corak('a', A['rebana'], 'm_ . . . . . . . m_ . . . . . . . ' * 12, r=1, v=0.5)
    # --- lapis bos ---
    g1 = 'B . k t D . t k B . D . t k t k'; g2 = 'B . k t D . t k B k D k p p p p'
    L.corak('b', A['gendang'], B(g1, g2), r=1, v=0.9, ulang=6)
    sr = {0: B('1 - 2 1 ,7 - 1 -', '2 - 3 - 2 1 ,7 1', '4 - 3 2 3 - 2 1', '2 - - - . . . .'),
          6: B('5 - 4 3 4 - 3 2', '3 - 2 1 2 - 1 ,7', '1 - 2 3 4 - 5 4', '3 - - - 2 - 1 -')}
    for b, p in sr.items(): L.corak('b', A['serunai'], p, bar=b, r=2, v=0.9, o=1)
    L.corak('b', A['gong'], '1 . . . ' * 12, r=4, v=0.8, o=-1)
    L.corak('b', A['bonang'], "'1 '2 '1 6 '1 '2 '1 6 " * 12, r=2, v=0.45, o=0)
    L.corak('b', A['demung'], "6 . 6 . 7 . 6 . " * 12, r=2, v=0.7)
    L.corak('b', A['kempul'], '. . 5 . ' * 12, r=4, v=0.5)
    return L


def bendang(A):
    """Bendang (Bab 3): 92 bpm, 16 bar. Sawah siang yang lapang tetapi tidak tenang. Lapis b: tempur tikus padi."""
    L = Lagu('bendang', 92, 16, gema=2.6, apa='Bendang siang: seruling dan gambus di sawah lapang; lapis tempur gendang dan serunai')
    L.corak('a', A['rebana'], B('D . . . t . . . D . . t . . p .', 'D . . . t . . . D . t . p . . .'), r=1, v=0.6, ulang=8)
    sl = {0: B('5 - 4 - 3 - 4 -', '5 - - - - - . .'), 4: B('6 - 5 - 4 - 3 -', '4 - - - 2 - - -'),
          8: B("'1 - 7 - 6 - 5 -", '6 - - - - - . .'), 12: B('4 - 3 - 2 - 3 -', '1 - - - - - . .')}
    for b, p in sl.items(): L.corak('a', A['seruling'], p, bar=b, r=2, v=0.75, o=1)
    L.corak('a', A['gambus'], B('1 . 5 . 1 . 5 .', ',6 . 3 . ,6 . 3 .', '4 . 1 . 4 . 1 .', ',5 . 2 . ,5 . 5 .'), r=2, v=0.55, ulang=4)
    for b, p in {2: B('. . 5 4 3 . 4 5', '3 . . . . . . .'), 10: B('. . 6 5 4 . 3 2', '1 . . . . . . .')}.items():
        L.corak('a', A['gambus'], p, bar=b, r=2, v=0.7, o=0)
    L.corak('a', A['gambang'], B(". . '1 . . . 5 .", ". . 6 . . . 4 ."), r=2, v=0.4, o=1, ulang=8)
    L.corak('a', A['kempul'], '5 . . . ' * 4, r=16, v=0.55)
    L.corak('a', A['gonglembut'], '1 . . . . . . . 1 . . . . . . .', r=16, v=0.55, o=-1)
    # --- lapis tempur ---
    L.corak('b', A['gendang'], B('D . t k D . t . D t k t D . t k', 'D . t k D . t . D t k t p . p p'), r=1, v=0.75, ulang=8)
    for b, p in {2: B('5 - 6 5 4 - 3 4', '3 - - - . . . .'), 6: B('4 - 5 6 5 4 3 2', '1 - - - . . . .'),
                 10: B("6 - '1 7 6 - 5 4", '5 - - - . . . .'), 14: B('3 - 4 5 4 3 2 3', '1 - - - . . . .')}.items():
        L.corak('b', A['serunai'], p, bar=b, r=2, v=0.75, o=1)
    L.corak('b', A['demung'], B('6 . 5 . 4 . 5 .', "6 . 7 . '1 . 7 ."), r=2, v=0.65, ulang=8)
    L.corak('b', A['gong'], '1 . . . . . . . ' * 4, r=4, v=0.6, o=-1)
    return L


def jelapang(A):
    """Jelapang: 76 bpm, 12 bar. Rebana pincang (satu pukulan tertinggal setiap kitaran), dengung, bonang bercanggah.
    Lapis b: pertarungan Penjaga Sekam (gendang berat, serunai, saron berlari, beras digoncang)."""
    L = Lagu('jelapang', 76, 12, gema=1.8, apa='Jelapang: rebana pincang, dengung, kentung kayu; lapis bos Penjaga Sekam')
    L.corak('a', A['rebana'], B('D . . t . . D . . . t . D . . .', 'D . . t . . . . D . t . . . . .'), r=1, v=0.7, ulang=6)
    L.corak('a', A['dengung'], '1 - - - 2 - - - 1 - - -', r=16, v=0.7, o=-1)
    L.corak('a', A['demung'], B('1 . . .', '. . 2 .', '. . . .', ',7 . . .', '1 . . .', '. . . .', '2 . . 1', '. . . .',
                                '1 . . .', '. . 2 .', '4 . . 2', '1 . . .'), r=4, v=0.65, o=1)
    L.corak('a', A['bonang'], B(". . . . . . '2 .", ". . . . . . . .", ". . . . . '1 . '2", ". . . . . . . ."), r=2, v=0.35, o=1, ulang=3)
    L.corak('a', A['kentung'], B('. . . . . . . . . . . . h . . .', senyap(1, 1), '. . . . . . h . . . . . . . . .', senyap(1, 1)), r=1, v=0.5, ulang=3)
    L.corak('a', A['gonglembut'], '1 . . . . . 1 . . . . .', r=16, v=0.6, o=-1)
    # --- lapis bos ---
    L.corak('b', A['gendang'], B('B . t k D . t k B . D . t k t k', 'B . t k D k t k B . D k p p p p'), r=1, v=0.85, ulang=6)
    L.corak('b', A['saron'], B("1 2 1 ,7 1 2 4 2 1 2 1 ,7 1 . ,7 .", "2 4 2 1 2 4 5 4 2 1 ,7 1 2 . 1 ."), r=1, v=0.45, o=1, ulang=6)
    for b, p in {0: B('1 - - 2 1 - ,7 -', '1 - - - 2 - 3 -', '4 - 3 2 1 - 2 -', '1 - - - . . . .'),
                 6: B('5 - 4 3 4 - 3 2', '3 - 2 - 1 - 2 -', '3 - 4 5 4 - 3 2', '1 - - - . . . .')}.items():
        L.corak('b', A['serunai'], p, bar=b, r=2, v=0.85, o=1)
    L.corak('b', A['gong'], '1 . 1 . 1 . 1 . 1 . 1 .', r=16, v=0.75, o=-1)
    L.corak('b', A['beras'], 's . . . . . . . ' * 12, r=4, v=0.6)
    return L


def balai(A):
    """Balai Lama (Bab 4): 76 bpm, 16 bar. Panggung persembahan lama: serunai di atas gambus rendah, rebana rentak titi
    (dua pendek satu panjang, sama dengan ketuk cincin di titi), kenong dan gong. Lapis b: tempur bara ukir."""
    L = Lagu('balai', 76, 16, gema=2.6, apa='Balai Lama: serunai persembahan, gambus rendah, rebana rentak titi; lapis tempur gendang dan saron')
    titi = 't . t . D - - - . . . . . . . .'; titi2 = 't . t . D - - - . . . . . . p .'
    L.corak('a', A['rebana'], B(titi, titi2), r=1, v=0.7, ulang=8)
    L.corak('a', A['serunai'], B('1 - 2 3 4 - 3 2', '3 - - - . . . .', '4 - 5 6 5 - 4 3', '2 - 1 - - - . .',
                                 '5 - 4 3 4 - 5 6', '5 - - - . . . .', '4 3 2 - 3 2 1 -', ',7 - 1 - - - . .'), bar=4, r=2, v=0.7, o=1)
    L.corak('a', A['seruling'], B('5 - - - 4 - - -', '3 - - - - - . .'), bar=12, r=2, v=0.5, o=1)
    L.corak('a', A['gambus'], B('1 . ,5 . 1 . ,5 .', '1 . ,5 . 1 . ,5 .', ',6 . ,5 . ,6 . ,5 .', '1 . ,5 . 1 . . .'), r=2, v=0.6, ulang=4)
    L.corak('a', A['kenong'], ". . . . . . . . '1 . . . . . . . " * 4, r=4, v=0.4)
    L.corak('a', A['kempul'], '. . . . 5 . . . . . . . 6 . . .', r=16, v=0.55)
    L.corak('a', A['gong'], '1 . . . . . . . 1 . . . . . . .', r=16, v=0.75, o=-1)
    L.corak('a', A['dengung'], '1 - - - 1 - - - 6 - - - 1 - - -', r=16, v=0.4, o=-1)
    # --- lapis tempur (bara ukir) ---
    L.corak('b', A['gendang'], B('B . t k D . t k B . D . t k t k', 'B . t k D k t k B . D k p p p p'), r=1, v=0.8, ulang=8)
    L.corak('b', A['saron'], B("1 2 1 ,7 1 2 4 2 1 2 1 ,7 1 . ,7 .", "4 5 4 2 4 5 6 5 4 2 1 2 4 . 2 ."), r=1, v=0.42, o=1, ulang=8)
    L.corak('b', A['demung'], B("'1 . . . 7 . . . 6 . . . 5 . . .", "6 . . . 7 . . . '1 . . . '2 . . ."), r=1, v=0.65, ulang=8)
    L.corak('b', A['gong'], '1 . . . . . . . ' * 4, r=4, v=0.65, o=-1)
    return L


def pentas(A):
    """Pentas (Bab 4, selepas palang jatuh): 60 bpm, 12 bar. Panggung kosong: dengung, demung jarang, bonang bercanggah,
    rentak titi samar pada kentung. Tiada serunai lagi."""
    L = Lagu('pentas', 60, 12, gema=3.2, apa='Pentas kosong selepas palang jatuh: dengung, demung jarang, rentak titi samar pada kentung')
    L.corak('a', A['dengung'], '1 - - 2 - - 1 - - ,7 - -', r=16, v=0.7, o=0)
    L.corak('a', A['demung'], B('1 . . .', '. . . .', '2 . . .', '. . . .', ',7 . . .', '. . . .', '1 . . .', '. . 2 .',
                                '. . . .', '4 . . 2', '1 . . .', '. . . .'), r=4, v=0.6, o=1)
    L.corak('a', A['kentung'], B('h_ . h_ . l_ . . . . . . . . . . .', senyap(3, 1)), r=1, v=0.5, ulang=3)
    L.corak('a', A['bonang'], B(". . . . . . '2 .", ". . . . . . . .", ". . . . . '1 . '2", ". . . . . . . ."), r=2, v=0.3, o=1, ulang=3)
    L.corak('a', A['gonglembut'], '1 . . . . . 1 . . . . .', r=16, v=0.4, o=-1)
    L.corak('a', A['seruling'], B('3 - - - - - 2 -', '1 - - - - - . .'), bar=8, r=2, v=0.4, o=1)
    return L


def kait(A):
    """Si Bertopeng menyerang dengan kait (Bab 4): 72 bpm, 8 bar, satu lapis (tiada bar HP atau lapis tempur).
    Rentak titi dipukul berat pada rebana dan gendang, dengung bersilang, saron mendesak, tamtam bergulung."""
    L = Lagu('kait', 72, 8, gema=2.4, apa='Si Bertopeng (kait): rentak titi berat, dengung bersilang, saron mendesak')
    L.corak('a', A['rebana'], B('t> . t> . D> - - - . . . . . . . .', 't> . t> . D> - - - . . . . D . . .'), r=1, v=0.85, ulang=4)
    L.corak('a', A['gendang'], B('B . . k . . . . B . k . . k t k', 'B . . k . . . . B . k . p p p p'), r=1, v=0.65, ulang=4)
    L.corak('a', A['dengung'], '1 - 2 - 1 - 2 -', r=16, v=0.75, o=-1)
    L.corak('a', A['saron'], "1 . 2 . 1 . ,7 . 1 . 2 . 3 . 2 . " * 8, r=1, v=0.4, o=1)
    L.corak('a', A['demung'], B('1 . . .', '. . 2 .', '1 . . .', ',7 . . .', '1 . . .', '. . 2 .', '3 . 2 .', '1 . . .'), r=4, v=0.7, o=1)
    L.corak('a', A['tamtam'], '1 . . . 1 . . .', r=16, v=0.3, o=-1)
    L.corak('a', A['gong'], '1 . 1 . 1 . 1 .', r=16, v=0.7, o=-1)
    return L


def jeti(A):
    """Jeti Lama (Bab 5): 64 bpm, 16 bar. Gambus perlahan seperti kayuhan dayung, rebana redam pada setiap kayuh,
    bonang jarang di hujung frasa, seruling di separuh kedua. Lapis b: tempur di tebing (gendang, saron, demung)."""
    L = Lagu('jeti', 64, 16, gema=2.8, apa='Jeti Lama: gambus dayung, rebana redam, bonang hujung frasa, seruling; lapis tempur gendang dan saron')
    L.corak('a', A['gambus'], B('1 . . 2 3 . 2 .', '1 - - - . . . .', ',6 . . ,7 1 . 2 .', '3 - - - . . . .',
                                '4 . . 3 2 . 1 .', '2 - - - . . ,7 .', '1 . . . ,6 . ,5 .', ',6 - - - . . . .'), r=2, v=0.6, ulang=2)
    L.corak('a', A['gambus'], B('1 . . .', ',5 . . .', ',6 . . .', '1 . . .', '4 . . .', ',5 . . .', ',6 . . .', '1 . . .'), r=4, v=0.45, o=-1, ulang=2)
    L.corak('a', A['rebana'], 'm . . . . . p_ . m_ . . . . . . . ', r=1, v=0.75, ulang=16)
    L.corak('a', A['bonang'], B('. . . .', '. . . 5', '. . . .', '. . . 3', '. . . .', '. . . 2', '. . . .', '. . . 1'), r=4, v=0.55, o=1, ulang=2)
    L.corak('a', A['seruling'], B('5 - - - 4 - 3 -', '2 - - - - - . .', '3 - 4 - 5 - 6 -', '5 - - - - - . .',
                                  '4 - 3 - 2 - 1 -', ',7 - - - - - . .', '1 - 2 - 3 - 2 -', '1 - - - - - . .'), bar=8, r=2, v=0.45, o=1)
    L.corak('a', A['dengung'], '1 - - - ,6 - - - 1 - - - ,5 - - -', r=16, v=0.35, o=-1)
    L.corak('a', A['gong'], '1 . . . ' * 4, r=16, v=0.6, o=-1)
    # --- lapis tempur ---
    L.corak('b', A['gendang'], B('B . t k D . t k B . D . t k t k', 'B . t k D k t k B . D k p p p p'), r=1, v=0.75, ulang=8)
    L.corak('b', A['saron'], B('1 2 1 ,7 1 2 3 2 1 2 1 ,7 1 . ,7 .', ',6 ,7 1 2 3 2 1 ,7 ,6 ,7 1 2 1 . ,7 .'), r=1, v=0.4, o=1, ulang=8)
    L.corak('b', A['demung'], B('1 . 1 . 2 . 1 .', ',7 . ,7 . 1 . 2 .'), r=2, v=0.6, o=1, ulang=8)
    L.corak('b', A['gong'], '1 . . . . . . . ' * 8, r=4, v=0.6, o=-1)
    return L


def gua(A):
    """Gua Pasang Surut (Bab 5): 56 bpm, 12 bar, bergema panjang. Dengung rendah bersilang seperti air pasang, demung
    jarang, titisan pada gambang tinggi, gong lembut. Lapis b: tempur ketam gua (rebana redam, gendang, serunai rendah)."""
    L = Lagu('gua', 56, 12, gema=4.6, apa='Gua Pasang Surut: dengung pasang surut, titisan gambang, demung jarang; lapis tempur rebana redam dan serunai rendah')
    L.corak('a', A['dengung'], '1 - - - ,7 - - - 1 - - -', r=16, v=0.6, o=-1)
    L.corak('a', A['dengung'], '. . 3 - - - . . 2 - - -', r=16, v=0.3, o=-1)
    L.corak('a', A['demung'], B('1 . . .', '. . 3 .', '. . . .', '2 . . .', ',7 . . .', '. . . .',
                                '1 . . 2', '. . . .', '3 . . .', '. . 2 .', '1 . . .', '. . . .'), r=4, v=0.55)
    L.corak('a', A['gambang'], B(". . . . . '5_ . .", ". . . . . . . .", ". . '2_ . . . . .", ". . . . . . '5_ .",
                                 ". . . . . . . .", ". '3_ . . . . . .", ". . . . . . . .", ". . . . '5_ . . '4_",
                                 ". . . . . . . .", ". . '2_ . . . . .", ". . . . . . . .", ". . . . . '1_ . ."), r=2, v=1.0, o=1)
    L.corak('a', A['gonglembut'], '1 . . . . . 1 . . . . .', r=16, v=0.45, o=-1)
    L.corak('a', A['seruling'], B('3 - - - 2 - - -', '1 - - - - - - -'), bar=6, r=2, v=0.32)
    # --- lapis tempur (ketam gua) ---
    L.corak('b', A['rebana'], 'm . . p m . p . m . . p m p p p ', r=1, v=0.6, ulang=12)
    L.corak('b', A['gendang'], 'B . . k . . t . B . k . . k t k ', r=1, v=0.6, ulang=12)
    for b in (0, 6): L.corak('b', A['serunai'], B('1 - 2 1 ,7 - 1 -', '2 - - - . . . .', '3 - 2 1 2 - 1 ,7', '1 - - - . . . .'), bar=b, r=2, v=0.8)
    L.corak('b', A['demung'], '1 . . . ,7 . . . ' * 12, r=2, v=0.55)
    L.corak('b', A['tamtam'], '1 . . . . . 1 . . . . .', r=16, v=0.3, o=-1)
    return L


def kolam(A):
    """Kolam Belut (Bab 5): 66 bpm, 8 bar, air gelap menunggu. Riak pada kentung dalam rentak tiga, dengung, tamtam,
    gambang beriak. Lapis b: pertarungan Belut Gergasi (gendang dan rebana berombak, serunai, saron, bonang, gong)."""
    L = Lagu('kolam', 66, 8, gema=3.6, apa='Kolam Belut: riak kentung, dengung, tamtam; lapis bos Belut Gergasi')
    L.corak('a', A['dengung'], '1 - 2 - 1 - ,7 -', r=16, v=0.6, o=-1)
    L.corak('a', A['tamtam'], '. . 1 . . . 1 .', r=16, v=0.35, o=-1)
    L.corak('a', A['kentung'], 'l . . h_ . . l . . h_ . . l . h_ . ', r=1, v=0.45, ulang=8)
    L.corak('a', A['demung'], B('1 . . .', '. . . .', '2 . . .', '. . 1 .', '1 . . .', '. . . .', ',7 . . .', '. . . .'), r=4, v=0.55)
    L.corak('a', A['gambang'], "'1_ . '2_ . '1_ . . . . . . . . . . . " * 8, r=1, v=0.8)
    L.corak('a', A['gong'], '1 . . . 1 . . .', r=16, v=0.7, o=-1)
    # --- lapis bos (Belut Gergasi) ---
    L.corak('b', A['gendang'], B('B . . t . k D . . t . k B . p p', 'B . . t . k D . . t . k p p p p'), r=1, v=0.85, ulang=4)
    L.corak('b', A['rebana'], 'D . . t . . D . . t . . D . t t ', r=1, v=0.6, ulang=8)
    L.corak('b', A['serunai'], B('5 - 4 3 4 - 3 2', '3 - - - 2 - 1 -', '1 - 2 3 4 - 5 4', '5 - - - . . . .',
                                 '6 - 5 4 5 - 4 3', '4 - 3 2 3 - 2 1', '2 - 1 ,7 1 - 2 3', '1 - - - . . . .'), r=2, v=0.85, o=1)
    L.corak('b', A['saron'], '1 . 2 . 3 . 2 . 1 . ,7 . 1 . 2 . ' * 8, r=1, v=0.4, o=1)
    L.corak('b', A['bonang'], "'1 '2 '1 6 '1 '2 '1 6 " * 8, r=2, v=0.4)
    L.corak('b', A['gong'], '1 . . . ' * 8, r=4, v=0.75, o=-1)
    L.corak('b', A['kempul'], '. . 5 . ' * 8, r=4, v=0.5)
    return L


def perigi(A):
    """Perut Bukit dan Dasar Perigi (Bab 6): 58 bpm, 12 bar, gelap dan tegang. Denyut rebana seperti jantung, dengung 1 lawan 2,
    ketuk cincin (dua pendek satu panjang) bergema pada kentung, tema tajuk dipecahkan pada gambus paling rendah.
    Lapis b: tempur batu hidup (gendang 3+3+2, kentung, saron, serunai rendah)."""
    L = Lagu('perigi', 58, 12, gema=4.2, apa='Perut Bukit dan Dasar Perigi: denyut rebana, dengung, ketuk cincin bergema, serpihan tema pada gambus rendah; lapis tempur gendang dan serunai rendah')
    L.corak('a', A['dengung'], '1 - - - - - 1 - - - - -', r=16, v=0.65, o=-1)
    L.corak('a', A['dengung'], '. . 2 - - . . . ,7 - 2 -', r=16, v=0.4, o=-1)
    L.corak('a', A['rebana'], B('m . . m_ . . . . . . . . . . . .', 'm . . m_ . . . . . . . . p_ . . .'), r=1, v=0.7, ulang=6)
    L.corak('a', A['kentung'], B(senyap(3, 1), '. . . . h_ . h_ . l - - - . . . .', senyap(5, 1), 'h_ . h_ . l_ - - - . . . . . . . .', senyap(2, 1)), r=1, v=1.3)
    L.corak('a', A['gambus'], B('5 - 6 5', '4 - 3 -', '2 - - .'), bar=1, r=4, v=0.7, o=-1)
    L.corak('a', A['gambus'], B('5 - 6 5', '4 - 2 -', '1 - - .'), bar=7, r=4, v=0.7, o=-1)
    L.corak('a', A['demung'], B('. . . .', '. . . .', '. . . .', '. . . .', '1 . . .', '. . 2 .', '. . . .', '. . . .', '. . . .', '. . . .', '4 . 2 .', '. . . .'), r=4, v=0.5)
    L.corak('a', A['bonang'], B(senyap(5, 2), ". . . . . . '2 .", senyap(5, 2), ". . . . '2 . . ."), r=2, v=0.3)
    L.corak('a', A['gambang'], B(". . . . . . '5_ .", senyap(3, 2), ". . '2_ . . . . .", senyap(4, 2), ". . . . . '4_ . '2_", senyap(2, 2)), r=2, v=0.8, o=1)
    L.corak('a', A['gong'], '1 . . . . . 1 . . . . .', r=16, v=0.5, o=-1)
    L.corak('a', A['tamtam'], '. . . . . 1 . . . . . 1', r=16, v=0.17, o=-1)
    # --- lapis tempur (batu hidup) ---
    L.corak('b', A['gendang'], B('B . . k . . t . B . . k . t k .', 'B . . k . . t . B . k . p p p p'), r=1, v=0.95, ulang=6)
    L.corak('b', A['kentung'], 'l . . l . . l . l . . l . . h . ', r=1, v=0.5, ulang=12)
    L.corak('b', A['saron'], B('1 . 2 . 1 . ,7 . 1 . 2 . 4 . 2 .', '1 . 2 . 1 . ,7 . ,6 . ,7 . 1 . 2 .'), r=1, v=0.42, o=1, ulang=6)
    for b, p in {0: B('1 - - 2 1 - ,7 -', '1 - - - . . . .', '2 - - 4 3 - 2 -', '1 - 2 - - - . .'),
                 6: B('5 - - 6 5 - 4 -', '3 - - - 2 - - -', '1 - 2 3 4 - 3 2', '1 - - - - - . .')}.items():
        L.corak('b', A['serunai'], p, bar=b, r=2, v=0.8)
    L.corak('b', A['demung'], '1 . . 1 . . 2 . ' * 12, r=2, v=0.6)
    L.corak('b', A['gong'], '. . 1 . 1 . . . 1 . 1 .', r=16, v=0.5, o=-1)
    return L


def dedah(A):
    """Pengakuan dan topeng jatuh (Bab 6): 52 bpm, 14 bar, satu lapis, paling jarang antara semua lagu. Demung turun satu-satu,
    kemudian semua berhenti (kira-kira 26-37 s, waktu topeng jatuh pada kelajuan baca biasa), dan tema tajuk kembali sendirian
    pada seruling tanpa penutup."""
    L = Lagu('dedah', 52, 14, gema=3.4, aras=-23.0, apa='Pengakuan: demung jarang dan dengung, senyap bila topeng jatuh, kemudian tema pada seruling sendirian')
    L.corak('a', A['dengung'], '1 - - - 2 .', r=16, v=0.55, o=-1)
    L.corak('a', A['gonglembut'], '1 . . .', r=16, v=0.5, o=-1)
    L.corak('a', A['demung'], B("'1 . . .", '7 . 6 .', '5 . . .', '4 . . .', '2 . . .', '2_ . . .'), r=4, v=0.6)
    L.corak('a', A['gambus'], B('. . . .', '. . . 1', ',5 . . .', '. . . 1', ',7 . . .'), r=4, v=0.45, o=-1)
    L.corak('a', A['seruling'], B('. . 3 - 2 - - -', '. . . . . . . .', '. . 2 - 1 - - -'), bar=1, r=2, v=0.35)
    # bar 6-7 senyap: hanya gema yang habis
    L.corak('a', A['seruling'], B('5 - - - 6 - 5 4', '3 - - - - - . .', '2 - 1 - 2 - 3 -', '2 - - - - - . .'), bar=8, r=2, v=0.55, o=1)
    L.corak('a', A['dengung'], '1 - 6 - .', bar=9, r=16, v=0.35, o=-1)
    L.corak('a', A['gambus'], B('. . 1 .', '. . ,5 .', '. . ,6 .', '. . . .'), bar=9, r=4, v=0.4, o=-1)
    L.corak('a', A['demung'], B('2 . . .', '. . . .'), bar=12, r=4, v=0.45)
    return L


def akhir(A):
    """Pertarungan akhir dengan Waris Tambang (Bab 6): 112 bpm, 24 bar, paling cepat dan paling padat. Tiga bahagian 8 bar yang
    makin naik seperti tiga fasa bos: I kait (ketuk titi dan tema tajuk), II tiang (saron berlari, bonang bersahut),
    III cap (tema tajuk penuh pada serunai dan seruling, gong setiap bar). Game memainkan kedua-dua lapis sepanjang pertarungan."""
    L = Lagu('akhir', 112, 24, gema=2.0, apa='Pertarungan akhir Waris Tambang: tiga bahagian makin memuncak dengan tema tajuk; lapis bos gendang, serunai, saron dan bonang')
    L.corak('a', A['rebana'], B('t> . t> . D> . . . . . D . t . p .', 't> . t> . D> . . . D . . t D . t t'), r=1, v=0.75, ulang=12)
    L.corak('a', A['dengung'], '1 - - - 2 - - - 1 - ,7 - 1 - 2 - 1 - - - ,6 - ,5 -', r=16, v=0.6, o=-1)
    L.corak('a', A['demung'], B('5 5 6 4', '3 3 2 2', '1 2 4 3', '3 3 2 1', '1 1 ,7 2', '3 3 2 2', '4 4 3 3', '2 2 1 2',
                                '1 1 4 4', '4 2 1 1', '2 2 5 5', '5 4 2 2', "5 5 '1 '1", "'1 7 6 5", '4 4 5 6', "'1 '1 7 6",
                                "5 6 '1 7", '5 5 4 4', '3 2 1 2', '1 1 4 4', '5 5 6 4', '3 3 2 2', '1 2 4 3', '3 2 1 4'), r=4, v=0.8)
    L.corak('a', A['gambus'], B('1 . 1 ,5 . 1 . 2', '1 . 1 ,5 . 1 4 2'), r=2, v=0.5, o=-1, ulang=12)
    L.corak('a', A['gong'], '1 . . . 1 . . . ' * 3, r=16, v=0.8, o=-1)
    # --- lapis bos: I kait ---
    g1 = 'B . t k D . t . B . D k t . k .'; g1r = 'B . t k D . t k B . D k p p p p'
    g2 = 'B . t k D . t k B k D . t k t k'; g2r = 'B k t k D k t k p p p p p> p p> p'
    g3 = 'B . D k t k D k B k D k t k D k'; g3r = 'B k D k B k D k p> p p p p> p p> p>'
    L.corak('b', A['gendang'], B(g1, g1, g1, g1r, g1, g1, g1, g2r, g2, g2, g2, g2r, g2, g2, g2, g3r, g3, g3, g3, g2r, g3, g3, g3, g3r), r=1, v=0.9)
    L.corak('b', A['serunai'], B('5 - - - 6 - 5 4', '3 - - - 2 - - -', '1 - 2 3 4 - 3 2', '3 - - - . . . .',
                                 '1 - 2 1 ,7 - 1 2', '3 - 2 1 2 - - -', '4 - 3 2 3 - 2 1', '2 - - - - - . .',
                                 # II tiang: jujukan naik, seperti dia berundur dan menerkam lagi
                                 '1 2 4 2 1 2 4 5', '4 - 2 - 1 - . .', '2 4 5 4 2 4 5 6', '5 - 4 - 2 - . .',
                                 "5 6 '1 6 5 6 '1 '2", "'1 - 7 - 6 - 5 -", '4 3 2 3 4 5 6 7', "'1 - - - - - . .",
                                 # III cap: tema tajuk penuh
                                 "5 - 6 - '1 - 7 6", '5 - - - 4 3 4 -', '3 - - 2 1 - 2 -', '1 - - - . . 2 4',
                                 '5 - - - 6 - 5 4', '3 - - - 2 - - -', '1 - 2 3 4 - 3 2', '3 - 2 - 1 - 2 4'), r=2, v=0.9, o=1)
    L.corak('b', A['saron'], '1 . 2 . 1 . ,7 . 1 . 2 . 4 . 2 . ' * 8, r=1, v=0.4, o=1)
    L.corak('b', A['saron'], B('1 2 1 ,7 1 2 4 2 1 2 1 ,7 1 2 4 5', '4 5 4 2 4 5 6 5 4 2 1 2 4 5 4 2'), bar=8, r=1, v=0.42, o=1, ulang=4)
    L.corak('b', A['saron'], B("5 6 5 4 5 6 '1 6 5 4 5 6 '1 7 6 5", '4 5 4 2 4 5 6 5 4 2 1 2 4 5 6 7'), bar=16, r=1, v=0.46, o=1, ulang=4)
    L.corak('b', A['bonang'], B(". '1 . '2 . '1 . 6", ". '1 . '2 . '4 . '2"), bar=8, r=2, v=0.5, ulang=4)
    L.corak('b', A['bonang'], B("'1 '2 '1 6 '1 '2 '4 '2", "'1 6 5 6 '1 '2 '4 '5"), bar=16, r=2, v=0.55, ulang=4)
    L.corak('b', A['seruling'], B("5 - 6 - '1 - 7 6", '5 - - - 4 3 4 -', '3 - - 2 1 - 2 -', '1 - - - . . . .',
                                  '5 - - - 6 - 5 4', '3 - - - 2 - - -', '1 - 2 3 4 - 3 2', '3 - 2 - 1 - . .'), bar=16, r=2, v=0.45, o=2)
    L.corak('b', A['gong'], '1 . 1 . 1 . 1 . 1 . 1 . 1 . 1 . 1 1 1 1 1 1 1 1', r=16, v=0.75, o=-1)
    L.corak('b', A['kempul'], '. . 5 . ' * 16 + '. 5 . 5 ' * 8, r=4, v=0.5)
    L.corak('b', A['tamtam'], '1 . . . . . . . 1 . . . . . . . 1 . . . . . . .', r=16, v=0.5, o=-1)
    return L


def kredit(A):
    """Kredit penutup dan jeti asing (Bab 6): 75 bpm, 12 bar, satu lapis. Bar 0-7 (25.6 s, sepanjang gulungan kredit 26 s): tema tajuk
    akhirnya pulang ke tonik, dengan gambus dan rebana Kampung. Bar 8-11 (jeti asing 8.5 s): dengung 1 lawan 2, ketuk cincin,
    dan tema bermula lagi tetapi tergantung pada nada 2."""
    L = Lagu('kredit', 75, 12, gema=2.8, apa='Kredit: tema tajuk pulang dengan tenang pada seruling dan gambus; hujungnya ketuk cincin dan nada tergantung untuk jeti asing')
    L.corak('a', A['seruling'], B('5 - - - 6 - 5 4', '3 - - - 2 - - -', '1 - 2 3 4 - 3 2', '3 - - - - - . .',
                                  "5 - 6 - '1 - 7 6", '5 - - - 4 3 4 -', '3 - - 2 3 - 2 -', '1 - - - - - - .'), r=2, v=0.75, o=1)
    L.corak('a', A['gambus'], B('1 . 5 . 1 . 5 .', ',6 . 3 . ,5 . 2 .', '4 . 1 . 4 . 1 .', '1 . 5 . 3 . 5 .',
                                ',6 . 3 . 4 . 1 .', '1 . 5 . 4 . 1 .', ',5 . 2 . ,5 . 5 .', '1 . 3 . 5 . \'1 .'), r=2, v=0.6)
    L.corak('a', A['demung'], B("'1 . 5 .", '6 . 5 .', "4 . '1 .", '5 . . .', "6 . '1 .", '5 . 4 .', '5 . 7 .', "'1 . . ."), r=4, v=0.65)
    L.corak('a', A['bonang'], B(". . . . . . '1 .", '. . . . . . 5 .', ". . . . . . '1 .", '. . 5 . . . . .'), r=2, v=0.3, ulang=2)
    L.corak('a', A['rebana'], 'D . . . t . . . D_ . . t_ . . p_ . ' * 7, r=1, v=0.75)
    L.corak('a', A['kempul'], '. . 5 . . . 5 .', r=16, v=0.55)
    L.corak('a', A['dengung'], '1 - 6 1 6 1 5 1', r=16, v=0.4, o=-1)
    L.corak('a', A['gonglembut'], '1 . . . 1 . . 1', r=16, v=0.65, o=-1)
    # --- jeti asing: tidak selesai ---
    L.corak('a', A['dengung'], '1 - - -', bar=8, r=16, v=0.55, o=-1)
    L.corak('a', A['dengung'], '2 - - .', bar=8, r=16, v=0.4, o=-1)
    L.corak('a', A['kentung'], B('h . h . l - - - . . . . . . . .', senyap(1, 1), '. . . . . . . . h_ . h_ . l_ - - -'), bar=8, r=1, v=1.1)
    L.corak('a', A['tamtam'], '1 . . .', bar=8, r=16, v=0.2, o=-1)
    L.corak('a', A['seruling'], B('. . 5 - 6 - 5 4', '2 - - - - - . .'), bar=9, r=2, v=0.45, o=1)
    L.corak('a', A['bonang'], B(". . . . '2 . . .", ". . . . . . . .", ". . . . . . '2 ."), bar=8, r=2, v=0.35)
    L.corak('a', A['gambang'], B(". . . . . . '5_ .", ". . . . . . . '2_"), bar=10, r=2, v=1.1, o=1)
    return L


# ---------- detik (sting) ----------
def sting_menang(A):
    L = Lagu('sting_menang', 100, 3, gelung=False, ekor=7, gema=2.6, apa='Bos tumpas: gendang bergulung, bonang naik, gong')
    L.corak('a', A['gendang'], 'D t k t D t k t p p p p p p p B>', r=1, v=0.75)
    for k, d in enumerate((1, 2, 4, 5)): L.satu('a', A['bonang'], L.t(1, k * 2), hz(d, 1), 0.6)
    L.satu('a', A['bonang'], L.t(1, 8), hz(1, 2), 0.75)
    L.satu('a', A['gong'], L.t(1, 8), hz(1, -1), 1.0)
    L.satu('a', A['demung'], L.t(1, 8), hz(1, 1), 0.9, 3); L.satu('a', A['saron'], L.t(1, 8), hz(5, 1), 0.6, 3)
    L.satu('a', A['serunai'], L.t(1, 8), hz(5, 1), 0.6, 1.6)
    return L


def sting_misi(A):
    L = Lagu('sting_misi', 90, 2, gelung=False, ekor=5, gema=2.4, apa='Misi selesai: demung dan saron menutup frasa, kempul')
    for k, (d, o) in enumerate(((5, 0), (6, 0), (1, 1))): L.satu('a', A['demung'], L.t(0, k * 3), hz(d, o), 0.8, 0.5)
    L.satu('a', A['saron'], L.t(0, 6), hz(5, 1), 0.55, 1.5)
    L.satu('a', A['kempul'], L.t(0, 6), hz(5, 0), 0.8)
    L.satu('a', A['seruling'], L.t(0, 6), hz(1, 2), 0.35, 1.4)
    return L


def sting_petunjuk(A):
    L = Lagu('sting_petunjuk', 80, 2, gelung=False, ekor=4, gema=3.0, apa='Petunjuk baharu: dua nada gambang dan saron yang tergantung')
    L.satu('a', A['gambang'], 0.0, hz(5, 1), 0.6); L.satu('a', A['saron'], 0.0, hz(5, 1), 0.4, 1)
    L.satu('a', A['gambang'], 0.42, hz(2, 1), 0.6); L.satu('a', A['saron'], 0.42, hz(2, 1), 0.45, 1.5)
    L.satu('a', A['dengung'], 0.0, hz(2, 0), 0.5, 1.6)
    return L


def sting_pengsan(A):
    L = Lagu('sting_pengsan', 60, 2, gelung=False, ekor=7, gema=3.4, apa='Pengsan: gong rendah dan seruling turun perlahan')
    L.satu('a', A['gong'], 0.0, hz(1, -1) * 0.9, 0.9)
    L.satu('a', A['tamtam'], 0.0, hz(1, -1), 0.5)
    for k, (d, o) in enumerate(((3, 1), (2, 1), (1, 1), (6, 0))): L.satu('a', A['seruling'], 0.5 + k * 0.75, hz(d, o), 0.6 - k * 0.07, 0.85 if k < 3 else 1.8)
    L.satu('a', A['dengung'], 0.0, hz(1, -1), 0.6, 4.0)
    return L


LAGU = {'tema': tema, 'pembukaan': pembukaan, 'kampung': kampung, 'paya': paya, 'sarang': sarang, 'bendang': bendang, 'jelapang': jelapang,
        'balai': balai, 'pentas': pentas, 'kait': kait, 'jeti': jeti, 'gua': gua, 'kolam': kolam,
        'perigi': perigi, 'dedah': dedah, 'akhir': akhir, 'kredit': kredit}
STING = {'menang': sting_menang, 'misi': sting_misi, 'petunjuk': sting_petunjuk, 'pengsan': sting_pengsan}
# sandaran prosedur (js/muzik.js) bila fail gagal dimuat
SANDARAN = {'tema': 'tema', 'pembukaan': 'tema', 'kampung': 'kampung', 'paya': 'paya', 'sarang': 'paya', 'bendang': 'bendang', 'jelapang': 'jelapang',
            'balai': 'balai', 'pentas': 'pentas', 'kait': 'kait', 'jeti': 'jeti', 'gua': 'gua', 'kolam': 'gua',
            'perigi': 'gua', 'dedah': 'pentas', 'akhir': 'kait', 'kredit': 'tema'}
# slot yang belum digubah: main lagu terdekat sehingga digubah (js/audio.js ikut `ganti`)
KELAK = {'kampung_malam': ('kampung', 'Kampung malam (belum ada malam dalam game)')}
MAKS_STING = {'menang': 7.0, 'misi': 5.0, 'petunjuk': 4.0, 'pengsan': 8.0}
SASARAN = -20.0  # RMS lapis jelajah (dBFS)


def tulis(path, x):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    base = ['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-']
    subprocess.run(base + ['-c:a', 'libvorbis', '-q:a', '0', path + '.ogg'], input=pcm, check=True)
    subprocess.run(base + ['-c:a', 'libmp3lame', '-b:a', '64k', path + '.mp3'], input=pcm, check=True)


def potong_ekor(x, th=-50, maks=None):
    a = np.abs(x).max(1); on = np.where(a > a.max() * db(th))[0]
    x = x[: (on[-1] if len(on) else len(x)) + int(0.05 * SR)]
    if maks: x = x[: int(maks * SR)]
    n = min(len(x), int(1.5 * SR)); x[-n:] *= np.linspace(1, 0, n)[:, None] ** 2
    return x


def bina(nama, f, A, gelung=True, maks=None):
    pakai.clear(); L = f(A)
    lapis = sorted({l for l, _ in L.bus})
    mix = {l: L.campur(l) for l in lapis}
    a = mix['a'][0]
    g = {l: min(db(L.aras) / np.sqrt(np.mean(a ** 2)), db(-1) / np.abs(a).max()) for l in mix}
    if 'b' in mix:  # lapis tempur ditambah di atas jelajah: rendahkan b (bukan a) sehingga jumlah tidak pecah
        while np.abs(a * g['a'] + mix['b'][0] * g['b']).max() > db(-1) and g['b'] > g['a'] * 0.5: g['b'] *= db(-0.5)
    keluar = {}
    for l, (y, lap) in mix.items():
        y = y * g[l]
        if not gelung: y = potong_ekor(y, maks=maks)
        rel = f'muzik/{nama}' if nama.startswith('sting_') else f'muzik/{nama}_{l}'
        tulis(os.path.join(ROOT, 'assets', 'audio', rel), y); keluar[l] = rel
        print(f'  {rel}: {len(y) / SR:.2f} s, RMS {20 * np.log10(np.sqrt(np.mean(y ** 2))):.1f} dBFS, puncak {20 * np.log10(np.abs(y).max()):.1f} | '
              + ', '.join(f'{n} {v + 20 * np.log10(g[l]):.0f}' for n, v in sorted(lap, key=lambda q: -q[1])))
    if 'b' in mix: print(f'  a+b puncak {20 * np.log10(np.abs(a * g["a"] + mix["b"][0] * g["b"]).max()):.1f} dBFS')
    return L, keluar, sorted(pakai), (len(y) / SR)


def main():
    if not S or not os.path.isdir(S): sys.exit(__doc__)
    pilih = set(sys.argv[2:])
    A = alat_semua()
    data = json.load(open(os.path.join(ROOT, 'tools', 'lagu.json'), encoding='utf8')) if pilih and os.path.exists(os.path.join(ROOT, 'tools', 'lagu.json')) else {'lagu': {}, 'sting': {}, 'kredit': {}}
    for nama, f in LAGU.items():
        if pilih and nama not in pilih: continue
        gelung = nama != 'pembukaan'
        L, keluar, src, saat = bina(nama, f, A, gelung, maks=23.5)
        data['lagu'][nama] = {'lapis': sorted(keluar), 'saat': round(L.N / SR, 4) if gelung else round(saat, 3), 'bpm': L.bpm, 'gelung': gelung,
                              'sandaran': SANDARAN[nama], 'apa': L.apa}
        for rel in keluar.values(): data['kredit'][rel] = src
    for nama, f in STING.items():
        if pilih and f'sting_{nama}' not in pilih and 'sting' not in pilih: continue
        L, keluar, src, saat = bina(f'sting_{nama}', f, A, False, maks=MAKS_STING[nama])
        data['sting'][nama] = {'saat': round(saat, 3), 'apa': L.apa}
        for rel in keluar.values(): data['kredit'][rel] = src
    for nama, (ganti, apa) in KELAK.items(): data['lagu'][nama] = {'kelak': True, 'ganti': ganti, 'apa': apa}
    json.dump(data, open(os.path.join(ROOT, 'tools', 'lagu.json'), 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=1)
    tulis_js(data); tulis_kredit(data)
    sz = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(f'muzik: {len(os.listdir(OUT))} fail, {sz / 1024:.0f} KB')


def tulis_js(data):
    lagu = ',\n'.join(f'  {k}: {json.dumps(v, ensure_ascii=False, separators=(", ", ": "))}' for k, v in data['lagu'].items())
    sting = ',\n'.join(f'  {k}: {json.dumps(v, ensure_ascii=False, separators=(", ", ": "))}' for k, v in data['sting'].items())
    open(os.path.join(ROOT, 'js', 'lagu.js'), 'w', encoding='utf8', newline='\n').write(
        '// Dijana oleh tools/muzik.py (jangan sunting dengan tangan). Fail assets/audio/muzik/<lagu>_<lapis>.ogg|mp3.\n'
        '// lapis a jelajah, b tempur (dimainkan serentak, sama panjang); saat panjang gelung; sandaran lagu prosedur\n'
        '// js/muzik.js bila fail gagal dimuat; kelak = slot yang belum digubah, mainkan `ganti`.\n'
        f'export const LAGU_FAIL = {{\n{lagu},\n}};\n'
        '// detik pendek: assets/audio/muzik/sting_<nama>.ogg|mp3\n'
        f'export const STING = {{\n{sting},\n}};\n')


MULA, TAMAT = '<!-- muzik:mula -->', '<!-- muzik:tamat -->'


def sumber_baris(k):
    if k.startswith('f:'):
        m = BN.FS[k[2:]]
        return f'Freesound #{k[2:]} "{m["title"]}"', m['url'], m['author']
    r, p = k.split(':', 1); nm, url, oleh = REPO[r]
    return f'{nm} `{p}`', url, oleh


def tulis_kredit(data):
    L = [MULA, '', '## Muzik', '',
         'Muzik dalam `muzik/` digubah oleh `tools/muzik.py`: setiap nota ialah sampel alat sebenar berlesen **CC0 1.0**',
         '(Freesound CC0, VCSL dan VSCO 2 Community Edition oleh Versilian Studios) yang diubah nada dan disusun oleh skrip.',
         'Bonang disintesis terus dalam skrip (tiada sampel). Tiada muzik pihak lain; atribusi tidak diwajibkan oleh lesen.',
         '', '### Sumber muzik', '', '| Sumber | URL | Pengarang | Lesen |', '| --- | --- | --- | --- |']
    semua = sorted({s for ss in data['kredit'].values() for s in ss})
    for k in semua:
        a, u, p = sumber_baris(k); L.append(f'| {a} | {u} | {p} | CC0 1.0 |')
    L += ['', '### Fail muzik', '', '| Fail | Dibina daripada |', '| --- | --- |']
    for rel, ss in sorted(data['kredit'].items()):
        L.append(f'| `{rel}.ogg`, `{rel}.mp3` | ' + '; '.join(sumber_baris(s)[0] + f' ({sumber_baris(s)[2]})' for s in ss) + ' |')
    L.append(TAMAT)
    p = os.path.join(OUT, '..', 'CREDITS.md'); t = open(p, encoding='utf8').read()
    blok = '\n'.join(L)
    t = re.sub(re.escape(MULA) + '.*?' + re.escape(TAMAT), lambda m: blok, t, flags=re.S) if MULA in t else t.rstrip('\n') + '\n\n' + blok
    open(p, 'w', encoding='utf8', newline='\n').write(t.rstrip('\n') + '\n')


if __name__ == '__main__':
    main()
