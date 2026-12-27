# Pusaka Kampung

RPG pixel art dalam browser. Tiada build, tiada library: HTML, CSS dan JavaScript biasa.

Main secara tempatan: `python -m http.server 8123`, kemudian buka http://localhost:8123
(jangan dwiklik `index.html`; browser akan sekat fail data).

| Nak ubah | Fail |
| --- | --- |
| Dialog, NPC, quest | `data/story.json` |
| Misi utama/sampingan, submisi, petunjuk jurnal | `data/story.json` (`misi`, `petunjuk`; langkah dalam `quest`), logik dalam `js/misi.js` |
| Ujian misi dan simpanan lama | `tools/test_misi.js`, `tools/bot.js` (lihat komen dalam fail) |
| Darah, serangan, harga, XP | `data/balance.json` |
| Item dan kelengkapan | `data/items.json` |
| Skill | `data/skills.json` |
| Peta | `data/map.json`, `data/map_paya.json` (dijana oleh `tools/make_map.py`, `tools/make_map_paya.py`) |
| Rupa sprite | `tools/make_sprites.py`, kemudian jalankan semula (perlu Pillow dan NumPy) |
| Peraturan game | `js/game.js` |

Untuk terbitkan: muat naik `index.html`, `style.css`, `js/`, `data/` dan `assets/` ke mana-mana hosting statik.
