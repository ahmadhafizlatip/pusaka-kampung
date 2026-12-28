// Dijana oleh tools/muzik.py (jangan sunting dengan tangan). Fail assets/audio/muzik/<lagu>_<lapis>.ogg|mp3.
// lapis a jelajah, b tempur (dimainkan serentak, sama panjang); saat panjang gelung; sandaran lagu prosedur
// js/muzik.js bila fail gagal dimuat; kelak = slot Bab 4-6 yang belum digubah, mainkan `ganti`.
export const LAGU_FAIL = {
  tema: {"lapis": ["a"], "saat": 53.3333, "bpm": 72, "gelung": true, "sandaran": "tema", "apa": "Skrin tajuk: seruling di atas demung dan gong, tenang tetapi berahsia"},
  pembukaan: {"lapis": ["a"], "saat": 23.5, "bpm": 60, "gelung": false, "sandaran": "tema", "apa": "Pembukaan 20 saat, setiap babak ada detik muzik sendiri"},
  kampung: {"lapis": ["a", "b"], "saat": 38.4, "bpm": 100, "gelung": true, "sandaran": "kampung", "apa": "Kampung siang: gambus dan rebana zapin; lapis tempur gendang silat dan serunai"},
  paya: {"lapis": ["a", "b"], "saat": 48.0, "bpm": 60, "gelung": true, "sandaran": "paya", "apa": "Paya senja: dengung, demung perlahan, seruling jauh; lapis tempur saron, gendang dan serunai"},
  sarang: {"lapis": ["a", "b"], "saat": 43.6364, "bpm": 66, "gelung": true, "sandaran": "paya", "apa": "Sarang Buaya: dengung bersilang, gong rendah, kentung; lapis bos Buaya Putih"},
  bendang: {"lapis": ["a", "b"], "saat": 41.7391, "bpm": 92, "gelung": true, "sandaran": "bendang", "apa": "Bendang siang: seruling dan gambus di sawah lapang; lapis tempur gendang dan serunai"},
  jelapang: {"lapis": ["a", "b"], "saat": 37.8947, "bpm": 76, "gelung": true, "sandaran": "jelapang", "apa": "Jelapang: rebana pincang, dengung, kentung kayu; lapis bos Penjaga Sekam"},
  kampung_malam: {"kelak": true, "ganti": "kampung", "apa": "Kampung malam (belum ada malam dalam game)"},
  balai: {"lapis": ["a", "b"], "saat": 50.5263, "bpm": 76, "gelung": true, "sandaran": "balai", "apa": "Balai Lama: serunai persembahan, gambus rendah, rebana rentak titi; lapis tempur gendang dan saron"},
  jeti: {"lapis": ["a", "b"], "saat": 60.0, "bpm": 64, "gelung": true, "sandaran": "jeti", "apa": "Jeti Lama: gambus dayung, rebana redam, bonang hujung frasa, seruling; lapis tempur gendang dan saron"},
  gua: {"lapis": ["a", "b"], "saat": 51.4286, "bpm": 56, "gelung": true, "sandaran": "gua", "apa": "Gua Pasang Surut: dengung pasang surut, titisan gambang, demung jarang; lapis tempur rebana redam dan serunai rendah"},
  perigi: {"kelak": true, "ganti": "tema", "apa": "Bab 6: Perigi"},
  akhir: {"kelak": true, "ganti": "sarang", "apa": "Bab 6: pertarungan akhir"},
  dedah: {"kelak": true, "ganti": "tema", "apa": "Bab 6: pendedahan dalang"},
  kredit: {"kelak": true, "ganti": "tema", "apa": "Kredit penutup"},
  pentas: {"lapis": ["a"], "saat": 48.0, "bpm": 60, "gelung": true, "sandaran": "pentas", "apa": "Pentas kosong selepas palang jatuh: dengung, demung jarang, rentak titi samar pada kentung"},
  kait: {"lapis": ["a"], "saat": 26.6667, "bpm": 72, "gelung": true, "sandaran": "kait", "apa": "Si Bertopeng (kait): rentak titi berat, dengung bersilang, saron mendesak"},
  kolam: {"lapis": ["a", "b"], "saat": 29.0909, "bpm": 66, "gelung": true, "sandaran": "gua", "apa": "Kolam Belut: riak kentung, dengung, tamtam; lapis bos Belut Gergasi"},
};
// detik pendek: assets/audio/muzik/sting_<nama>.ogg|mp3
export const STING = {
  menang: {"saat": 7.0, "apa": "Bos tumpas: gendang bergulung, bonang naik, gong"},
  misi: {"saat": 5.0, "apa": "Misi selesai: demung dan saron menutup frasa, kempul"},
  petunjuk: {"saat": 4.0, "apa": "Petunjuk baharu: dua nada gambang dan saron yang tergantung"},
  pengsan: {"saat": 8.0, "apa": "Pengsan: gong rendah dan seruling turun perlahan"},
};
