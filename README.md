# Pusaka Kampung

RPG pixel art dalam browser. Tiada build, tiada library: HTML, CSS dan JavaScript biasa.

Main secara tempatan: `python tools/serve.py 8123`, kemudian buka http://localhost:8123
(pelayan ini tanpa cache, jadi muat semula biasa sentiasa dapat kod terkini; `python -m http.server` boleh
buat browser terus guna fail JS lama sehingga muat semula paksa Ctrl+F5)
(jangan dwiklik `index.html`; browser akan sekat fail data).

| Nak ubah | Fail |
| --- | --- |
| Dialog, NPC, quest | `data/story.json` |
| Guru Kampung (Pak Jali, Cik Seri): dialog ikut langkah, rupa, pemerhatian | `data/guru.json` |
| Haiwan liar (anjing, beruang, ular): statistik, amaran, bahan | `data/balance.json` (`serang`, `bahan`), titik muncul dalam peta (`selepas`), logik `updateLiar` dalam `js/game.js` |
| Misi utama/sampingan, submisi, petunjuk jurnal | `data/story.json` (`misi`, `petunjuk`; langkah dalam `quest`), logik dalam `js/misi.js` |
| Ujian misi dan simpanan lama | `tools/test_misi.js`, `tools/bot.js` (lihat komen dalam fail) |
| Ujian guru dan haiwan liar | `tools/test_liar.js` |
| Darah, serangan, harga, XP | `data/balance.json` |
| Item dan kelengkapan | `data/items.json` |
| Skill | `data/skills.json` |
| Peta | `data/map.json`, `data/map_paya.json` (dijana oleh `tools/make_map.py`, `tools/make_map_paya.py`) |
| Rupa sprite | `tools/make_sprites.py`, kemudian jalankan semula (perlu Pillow dan NumPy) |
| Peraturan game | `js/game.js` |
| Muzik (gambus, bonang, rebana, serunai, gong; disintesis WebAudio) | `js/muzik.js` (lagu dalam `LAGU`, lapisan tempur `TEMPUR`), bus bunyi dan tetapan dalam `js/audio.js` |
| Pembukaan 20 saat | `js/intro.js` (teks dalam `BABAK`) |
| Rakam muzik ke WAV untuk semakan | `tools/rakam_muzik.js` |

Untuk terbitkan: muat naik `index.html`, `style.css`, `js/`, `data/` dan `assets/` ke mana-mana hosting statik.
