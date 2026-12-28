# Pusaka Kampung

RPG pixel art dalam browser. Tiada build, tiada library: HTML, CSS dan JavaScript biasa.

Main secara tempatan: `python tools/serve.py 8123`, kemudian buka http://localhost:8123
(pelayan ini tanpa cache, jadi muat semula biasa sentiasa dapat kod terkini; `python -m http.server` boleh
buat browser terus guna fail JS lama sehingga muat semula paksa Ctrl+F5)
(jangan dwiklik `index.html`; browser akan sekat fail data).

| Nak ubah | Fail |
| --- | --- |
| Dialog, NPC, quest | `data/story.json` |
| Guru Kampung (Pak Jali, Cik Seri): kedudukan, dialog ikut langkah, rupa, pemerhatian | `data/guru.json` (`npc`, `guru`, `petunjuk`) |
| Slot ilmu HUD (butang 1-3): Beg → Ilmu, `player.slot` | `js/game.js` `setSlot`, `js/ui.js` `ilmuku` |
| Tetikus: klik kiri serang ke arah kursor, klik kanan ilmu pilihan (Beg → Ilmu → Pilih slot → Klik kanan), `player.tetikus` | `js/input.js`, `js/game.js` `setTetikus`/`aimAt`, `js/render.js` `unproject`, ujian `tools/test_tetikus.js` |
| Kamera semasa dialog NPC: sudut Q/R dan kedudukan kekal, tiada pusingan automatik (NPC sahaja menoleh ke kamera, `npcTurn`) | `js/main.js` `tick`, `js/render.js` `npcTurn`, ujian `tools/test_kamera.js` |
| Haiwan liar (anjing, beruang, ular): statistik, amaran, bahan | `data/balance.json` (`serang`, `bahan`), titik muncul dalam peta (`selepas`), logik `updateLiar` dalam `js/game.js` |
| Misi utama/sampingan, submisi, petunjuk jurnal | `data/story.json` (`misi`, `petunjuk`; langkah dalam `quest`), logik dalam `js/misi.js` |
| Ujian misi dan simpanan lama | `tools/test_misi.js`, `tools/bot.js` (lihat komen dalam fail) |
| Ujian guru dan haiwan liar | `tools/test_liar.js` |
| Ujian empat ilmu guru (Serong, Patuk, Tepis, Paut), bayar bila lulus, slot ilmu | `tools/test_ilmu.js` |
| Misi sampingan Bab 1-2, titik periksa/padan, dialog penduduk ikut langkah | `data/story.json` (`titik`, `adegan`, `sembang`), menu Urusan dalam `js/game.js` |
| Sisipan piksel (cap, timba, pahat, guni, bubu, ketuk, pegang) dan adegan titi | `js/sisipan.js`, `js/adegan.js` |
| Prop baharu Bab 1-2 (bubu, serpihan, bekas, papan adegan) | `tools/make_bab12.py` (menulis `assets/sprites/bab12.json`) |
| Ujian penerimaan Bab 1-2 | `tools/test_bab12.js` |
| Jalan kaki antara peta: pintu keluar di tepi peta (`exits`: `needs` langkah yang mesti bermula, `kunci` sebab bila tertutup), tanda pintu ke peta langkah utama (laluan BFS) | `tools/make_map*.py`, `js/game.js` (`checkExits`, `pintuKe`, `markOf`) |
| Skrin peta (M, butang Peta): kawasan ditemui, kabus, pemain, sasaran misi, jalan antara peta | `js/peta.js` (`SUSUN` kedudukan setiap peta), `js/game.js` (`KAWASAN`, `kawasan`, `jelajah`, `jumpa`) |
| Bab 3 Bendang Tanpa Bayang: reaksi NPC ikut langkah (`reaksi`), langkah `aktifkan` dengan sasaran unik (`sasaran`), salinan bukti awal sampingan (`salinan: true`) | `data/story.json`, `js/game.js` (`spot`, `salinanAwal`), `js/misi.js` (`hit`, `sasaranOf`) |
| Peta Bendang Tiga Parit dan Jelapang | `data/map_bendang.json` (dijana oleh `tools/make_map_bendang.py`) |
| Penjaga Sekam (sapuan, lingkar sekam, denyut, perlindungan tiang, ikatan) dan tikus padi | `data/balance.json` (`penjaga_sekam.sekam`, `tikus_padi`), `js/game.js` `updateSekam`/`berlindung`, lukisan `js/render.js` `lingkar` |
| Seni Bab 3 (Salmah, tikus, Penjaga, roda, pintu limpah, jelapang, padi) | `tools/make_bab3.py` (menulis `assets/sprites/bab3.json`) |
| Ujian penerimaan Bab 3 dan kit tanpa latihan lawan Penjaga | `tools/test_bab3.js` (`run`, `sekam`) |
| Bab 4 Topeng di Balai Lama: peta (serambi, bilik acuan, pentas), jalan timur Kampung, pekerja keluar selepas selak, keadaan api sehingga pam | `tools/make_map_balai.py` (menulis `data/map_balai.json`), `js/game.js` (`pekerja`, `active` dengan `hilang`) |
| Si Bertopeng: langkah `bertahan` (kira elakan, pengsan kosongkan percubaan), kait bidik/kunci/tiba, tarik, percikan, sangkut pada palang, lari ikut pintu air, tiada bar HP | `data/balance.json` (`bertopeng.kait`), `js/game.js` (`updateKait`, `mulaPentas`), `js/render.js` (`kaitMark`, `kaitTali`) |
| Langkah `padan` berurutan (`urut`: rak topeng) dan berputar (`kiraanLines`: cantuman pelan); sisipan `rak:n`, `pelan_*`, `cincin` | `js/game.js` (`susun`), `js/misi.js` (`hit`, `load`), `js/sisipan.js` |
| Seni Bab 4 (Inah, pekerja, Si Bertopeng, bara_ukir, rak, pam, acuan, api, palang, pintu air, dinding) | `tools/make_bab4.py` (menulis `assets/sprites/bab4.json`) |
| Ujian penerimaan Bab 4 dan kit tanpa latihan selak hingga pelan | `tools/test_bab4.js` (`run`, `kait`) |
| Bab 5 Tambang Terakhir: peta Jeti Lama (titian, pondok, gua pasang surut, kolam belut), jalan utara Kampung, objek `muncul`, NPC `muncul`/`hilang` (Pendayung tutup kedai, peti Bekal Din di paya) | `tools/make_map_jeti.py` (menulis `data/map_jeti.json`), `js/game.js` (`syncNpc`, `active`) |
| Palang gua: langkah `aktifkan` dengan `aras` (E naik satu takuk 0-3, kunci bila sama dengan tanda, bebas urutan, takuk disimpan `misi.aras`) | `data/story.json` (`aras_palang`), `js/game.js` (`tuil`, `aras`), `js/misi.js` (`aras` dalam `save`/`load`) |
| Belut Gergasi: selam, riak (kunci 0.7 s), sambar dalam air sahaja, terdampar di tepi pelantar (x1.5), timbul (x1), keluar kolam kembali ke sarang; ketam gua | `data/balance.json` (`belut_gergasi.belut`, `ketam_gua`), `js/game.js` (`updateBelut`, `tepiPelantar`), `js/render.js` (`belutMark`, `jeti`) |
| Seni Bab 5 (Din, ketam, belut, pondok, daftar, dulang, loceng, buritan, palang, batu takuk, jeriji, peti bekal) dan sisipan `cincin_*`, `daftar`, `jejak`, `aras:nm` | `tools/make_bab5.py` (menulis `assets/sprites/bab5.json`), `js/sisipan.js` |
| Ujian penerimaan Bab 5 dan kit tanpa latihan palang hingga cincin | `tools/test_bab5.js` (`run`, `belut`) |
| Bab 6 Bayang Hari Ketujuh: peta Perut Bukit (ukiran atuk, tiga cabang penahan, penunggu batu) dan dasar perigi (tiga tiang, tuil, sampan, galeri Tok dan Din), pintu jeti berpalang hingga amaran Tok, jeti asing selepas kredit (adegan sahaja, tiada di skrin peta) | `tools/make_map_bukit.py` (menulis `data/map_bukit.json`, `data/map_asing.json`), `js/game.js` (`KAWASAN`, NPC `lain` dan `keluar`) |
| Penahan: langkah `aktifkan` dengan `urai` (E menguraikan satu serat, tiga serat setiap penahan, bebas urutan, serat disimpan `misi.aras`) | `data/story.json` (`tiga_ikat`), `js/game.js` (`urai`), `js/misi.js` |
| Pengakuan: nama sebenar hanya selepas baris topeng jatuh (token `{A}` / `{AS}` dalam data, `misi.dedah` disimpan; langkau merekod identiti sama) | `data/story.json` (`adegan.dedah`, `npcs.*.sebenar`, `penuh`), `js/game.js` (`teks`, `namai`), `js/adegan.js` (`skrip`) |
| Waris Tambang: babak 1 kait (tarik hingga 48) dan hentak (bulatan 46, 1 s), babak 2 terkam ke tiang (garis dikunci 0.75 s, terkam 1.25 s, tiang jadi tunggul), babak 3 cap (satu serangan biasa satu kepingan, 2.8 s); pengsan: Cuba lagi di kaki jambatan atau Pulang | `data/balance.json` (`waris_tambang.waris`), `js/game.js` (`updateWaris`, `warisTepis`), `js/render.js` (`warisMark`, `warisAtas`, `bukit`) |
| Kemenangan (tuil, tali, sampan membelok, simpang perigi), kredit dan jeti selepas kredit; penutup tertunda disimpan `misi.penutup` | `js/adegan.js` (`skrip`, `pasca`), `js/kredit.js`, `js/main.js` (`mulaKredit`, `mulaPasca`) |
| Seni Bab 6 (Waris Tambang, topeng ombak, ukiran, penahan, tiang dan tunggul, tuil, batu mata air, kulat, penunggu batu, corong, papan terbalik) dan sisipan `ukiran`, `lipat`, `lipat_cantum`, `muka_topeng`, `muka_waris`, `cap_tekan`, `mata_air` | `tools/make_bab6.py` (menulis `assets/sprites/bab6.json`), `js/sisipan.js` |
| Ujian penerimaan Bab 6 | `tools/test_bab6.js` |
| Ujian skrin peta, jelajah dan laluan pintu | `tools/test_peta.js` |
| Telefon dan tablet: sentiasa landskap (skrin penuh + `screen.orientation.lock('landscape')` bila disokong; telefon dipegang tegak tanpa kunci, contoh iOS Safari: `#layar` dipusing 90° dengan CSS dan sentuhan dipetakan semula), kayu bedik terapung dengan zon mati di ibu jari kiri, gugusan Serang/Elak/Cakap/ilmu 1-3/Pulih dengan gelang sela di ibu jari kanan, menu Beg/Jurnal/Peta/Tetapan di bar atas, getar (Tetapan), inset selamat. Semua UI dalam `#layar` (`container-type: size`): guna `cqw`/`cqh` dan `@container`, bukan `vw`/`vh`/`@media` saiz | `js/layar.js` (`layar.titik`/`kotak`, `skrinPenuh`, `getar`), `js/input.js`, `style.css` (blok `#layar` dan "skrin sentuh"), ujian `tools/test_sentuh.js` |
| Darah, serangan, harga, XP | `data/balance.json` |
| Item dan kelengkapan (6 slot, bonus ATK/DEF/HP dan stat) | `data/items.json` |
| Ilmu (skill), guru dan syarat | `data/skills.json` (`guru`, `perlu`, `ajar`, `latihan`, `bayar: "lulus"` = bahan dan syiling ditolak hanya bila latihan berjaya), `data/guru.json` (NPC guru baharu, tebusan, barang kedai bersyarat) |
| Stat dan formula | `data/balance.json` (`stat`), `js/game.js` (`derive`) |
| Rupa Pewaris ikut kelengkapan | `tools/rupa.py` (jana `assets/rupa/`), `js/pakaian.js` (gabung + cache) |
| Ujian kelengkapan, stat, guru, simpanan v1-v3 | `tools/test_kelengkapan.js` |
| Gerai, jual di kedai, makan di gerai, penduduk dan haiwan jinak (kedudukan, menu, harga jual, suara A-D) | `data/kampung.json`, logik dalam `js/kampung.js`, panel Beli/Jual dalam `js/kedai.js`, seni dalam `tools/kampung_hidup.py` |
| Ujian Kampung hidup (jual, perlindungan, makanan, fasa, laluan) | `tools/test_kampung.js` |
| Peta | `data/map.json`, `data/map_paya.json`, `data/map_bendang.json` (dijana oleh `tools/make_map.py`, `tools/make_map_paya.py`, `tools/make_map_bendang.py`) |
| Rupa sprite | `tools/make_sprites.py`, kemudian jalankan semula (perlu Pillow dan NumPy), kemudian `python tools/atlas.py` |
| Atlas sprite (semua `assets/sprites/*.png` dan `assets/rupa/*.png` dalam 2 lembaran; sprite tiada dalam atlas dimuat sebagai PNG sendiri) | `tools/atlas.py` (bina semula selepas mana-mana PNG sprite atau rupa berubah; `--semak` gagal kalau lapuk), `js/stacks.js` `pixels` |
| Sudut sprite dibakar malas (yang kelihatan dahulu, objek diam 8 sudut rehat kamera, baki sedikit demi sedikit; sudut terdekat dipinjam bila had 6 ms sebingkai habis) | `js/stacks.js` (`frame`, `bakeNext`) |
| Tetapan Kualiti: Auto (Tinggi, turun ke Rendah bila FPS < 40 selama 4 s), Tinggi (rupa asal), Rendah (piksel peranti dihadkan, separuh zarah dan kelip-kelip, satu lagu kurang disimpan) | `js/kualiti.js`, butang dalam `index.html` `#kualiti` |
| Bunyi dimuat ikut kawasan: kesan pendek semasa mula, suasana bila kawasan dimasuki (2 terakhir disimpan), lagu bila diminta | `js/audio.js` (`muatSuasana`, `nyahkod`) |
| Penanda aras prestasi (masa muat, muat turun, FPS, masa kerja sebingkai, memori, GC; desktop dan CPU 4x/6x + telefon) dan bingkai beku lama lawan baharu | `python tools/prestasi.py` (`--banding FOLDER_LAMA`), ujian `tools/test_prestasi.js` |
| Jalankan semua ujian dan bot tanpa tetingkap (Playwright + Chrome) | `python tools/uji.py [nama ...]` |
| Peraturan game | `js/game.js` |
| Muzik (gamelan, rebana, gendang, gambus, seruling, serunai daripada sampel CC0; gelung berlapis) | `tools/muzik.py` (gubahan setiap lagu, menjana `assets/audio/muzik/`, `js/lagu.js`, bahagian Muzik `assets/audio/CREDITS.md`), main dalam `js/audio.js` (`song`, `combat`, `sting`) |
| Muzik prosedur lama (sandaran bila fail muzik gagal dimuat) | `js/muzik.js` (lagu dalam `LAGU`, lapisan tempur `TEMPUR`) |
| Kesan bunyi dan suasana kawasan (rakaman CC0: Kenney.nl, Freesound CC0) | `tools/bunyi.py` (sumber, potongan, olahan; menjana `assets/audio/`, `js/bunyi.js`, `assets/audio/CREDITS.md`, `tools/dengar.html`), main dan sandaran prosedur dalam `js/audio.js`, peristiwa ke bunyi dalam `js/main.js` `on()` |
| Semak bunyi lama lawan baharu dengan telinga | `tools/dengar.html` (buka melalui `python tools/serve.py`) |
| Ujian bunyi (fail dimuat, nama bunyi, varian, langkah, suasana, sandaran, tetapan) | `tools/test_bunyi.js` |
| Pembukaan 20 saat | `js/intro.js` (teks dalam `BABAK`) |
| Rakam muzik ke WAV untuk semakan | `tools/rakam_muzik.js` |

Untuk terbitkan: muat naik `index.html`, `style.css`, `js/`, `data/` dan `assets/` ke mana-mana hosting statik.

## Kelengkapan, stat dan ilmu

**Slot.** Kepala, Baju, Pinggang, Senjata (mengubah rupa watak), Azimat dan Capal (ikon dan stat sahaja).
Senjata wajib. Baju yang ditanggal kembali kepada Baju Melayu. Hadiah cerita dipakai terus kalau slot kosong
(Baju Melayu dikira kosong) atau senjata lebih kuat.

**Rupa.** `python tools/rupa.py` membina badan + bahagian setiap barang bagi 5 pose dalam grid hero 24x34x32
dan menguji bahawa gabungan tanjak + baju melayu + sampin emas + keris sama voxel demi voxel dengan `hero_*` lama.
Barang baharu yang mengubah rupa: tambah fungsi dalam `KEPALA`/`BAJU`/`PINGGANG`/`SENJATA`, jalankan semula.
Warna bahan baharu mesti ada tiga tona dalam `TONA` (`js/stacks.js`).

**Stat.** Semua bermula 3. Nilai berkesan = latihan + pakaian, had 12 (latihan sahaja had 9). `d` = nilai berkesan tolak 3.

| Stat | Kesan |
| --- | --- |
| STR Kekuatan | ATK = ATK asas (3 + tahap - 1 + asahan) + ATK senjata + lantai(d / 2) |
| AGI Ketangkasan | Kos elak = 22 - d, minimum 13 |
| DEX Ketepatan | Kritikal = 12% + 2% x d, maksimum 30% |
| VIT Ketahanan | HP maksimum = 30 + 6 x (tahap - 1) + 3 x d + HP azimat |
| SEM Semangat | Pulih tenaga sesaat = (24 + d) x (1 + bonus pulih azimat) |
| TUAH Tuah | Gandaan kritikal = 1.8 + 0.05 x d; peluang barang jatuh x (1 + 0.1 x d); syiling +lantai(d / 2) setiap musuh yang memberi syiling |

Kesan makanan gerai (90 s masa kawalan aktif) ditambah pada stat latihan sebelum pakaian dan had 12, melalui `derive()`. Ia tidak dikira untuk syarat guru, mata, harga jual atau ganjaran.

Naik tahap kekal memberi +6 HP dan +1 ATK asas, ditambah **1 mata latihan setiap tahap sehingga tahap 12** (jumlah 11)
untuk diagih dalam Beg (I), tab Stat. Pak Besi boleh susun semula semua mata di luar tempur (tiada mata tambahan).

**Ilmu daripada guru.** Naik tahap tidak membuka ilmu. Libasan Pusing (Pak Besi, selepas lapor), Tikaman Angin
(Guru Silat Limah di laman pagar selatan, selepas pulang), Semangat Keris (Nek Siti, selepas rawat dan memiliki
Keris Pusaka). Syarat dalam `perlu`, satu kunci setiap syarat: `{ "misi": id, "teks": ... }`, `{ "stat": "agi", "min": 4 }`,
`{ "tahap": 5 }`, `{ "milik": item }`, `{ "bawa": item, "n": 5 }` (ditolak semasa mula belajar, contoh barang jatuhan musuh),
`{ "syiling": 20 }`. Baris yang merujuk langkah cerita yang belum wujud disembunyikan. Selepas Belajar, latihan selamat
dengan sasaran jerami: semua sasaran mesti tumbang oleh satu ilmu; boleh keluar dan sambung tanpa bayar lagi.

**Simpanan v5.** Menambah `player.tetikus` (ilmu klik kanan). Simpanan v4 dimuat dengan klik kanan kosong; ID yang
belum dipelajari atau rosak juga dikosongkan.

**Simpanan v4.** Simpanan v1-v3 dipindah sekali: ATK/HP asas dikekalkan, mata tertunggak ikut tahap, ilmu ikut tahap
lama (2 spin, 3 dash, 4 wave), weapon -> senjata, armor -> baju (kosong: Baju Melayu), charm -> azimat, dan Tanjak Merah,
Sampin Emas, Capal Kulit diberi.

## Bunyi

**Fail.** Kesan bunyi (`assets/audio/sfx/`) dan gelung suasana (`assets/audio/suasana/`) dibina oleh `tools/bunyi.py`
daripada rakaman **CC0 sahaja** (pek Kenney.nl dan bunyi Freesound bertanda CC0; jangan guna Mixkit, Pixabay atau
apa-apa yang perlukan atribusi atau melarang pengedaran semula). Setiap fail dalam dua format: `.ogg` (utama) dan `.mp3`
(sandaran). Sumber, pengarang dan lesen setiap fail dalam `assets/audio/CREDITS.md`. Untuk bina semula, letak pek
Kenney dan pratonton Freesound dalam satu folder (susunan dalam komen `tools/bunyi.py`), kemudian
`python tools/bunyi.py <folder>`.

**Main.** `play(nama)` memilih varian rawak (tidak sama dengan yang terakhir) dengan beza nada dan kekuatan kecil,
mengehadkan suara serentak dan bunyi berganda dalam satu bingkai. Langkah kaki ikut jubin di bawah hero (rumput,
tanah/pasir, batu, papan kayu, lumpur paya). Suasana ikut kawasan: Kampung siang, Paya senja, Sarang Buaya (tanah
sarang di selatan paya), Bendang siang dan Jelapang (zon `jelapang`), dengan pudar silang 2.5 s; tiada suasana semasa
pembukaan. Naik tahap ialah frasa demung gamelan yang naik; calon lain (`assets/audio/calon/`) hanya untuk
`tools/dengar.html` dan tidak dimuat game.

**Sandaran.** Fail yang gagal dimuat (atau belum siap dimuat) memainkan bunyi prosedur lama (`prosedur()` dalam
`js/audio.js`); suasana paya dan sarang kembali kepada suasana prosedur `SUASANA.paya` (`js/muzik.js`).

**Muzik.** Lagu dalam `assets/audio/muzik/` digubah oleh `tools/muzik.py` daripada sampel alat **CC0** (demung, saron
dan gong gamelan Freesound, rebana, darbuka, gong, kentung, gambang, rekorder dan dengung bilah daripada VCSL, obo VSCO 2 CE
untuk serunai, petikan oud untuk gambus; bonang disintesis). Sumber ada dalam folder yang sama dengan `tools/bunyi.py`
(`fs/`, `vcsl/`, `vsco/`), kemudian `python tools/muzik.py <folder> [lagu ...]`. Setiap lagu kawasan ialah gelung tanpa
jahitan dengan dua lapis yang sama panjang dan dimainkan serentak: `a` jelajah dan `b` tempur. Lapis tempur naik bila musuh
memburu (`game.fighting`) dan penuh bila bos (`game.bossNear`), turun selepas 3.5 s tenang. Lagu: `tema` (tajuk),
`pembukaan` (20 s ikut babak `js/intro.js`), `kampung`, `paya`, `sarang` (lapis bos Buaya Putih), `bendang`, `jelapang`
(lapis bos Penjaga Sekam), `balai` (Balai Lama sebelum acuan dilihat), `pentas` (selepas acuan, satu lapis), `kait`
(Si Bertopeng menyerang, satu lapis), `jeti`, `gua`, `kolam` (lapis bos Belut Gergasi, kemudian lagu gua); detik `menang`,
`misi` (misi selesai), `petunjuk`, `pengsan`. Slot Bab 6 (`perigi`, `akhir`, `dedah`, `kredit`, `kampung_malam`) sudah ada dalam `js/lagu.js` dengan `ganti` (lagu yang
dimainkan sehingga digubah); game memanggil `perigi` di Perut Bukit dan dasar perigi, `dedah` semasa pengakuan, `akhir`
semasa Waris Tambang bertarung dan `kredit` semasa kredit serta jeti selepas kredit. Fail gagal dimuat: lagu prosedur `js/muzik.js` dimainkan (`sandaran`).

**Tetapan.** Muzik, Kesan bunyi dan Suasana berasingan (Tetapan, kekunci O), disimpan dalam `localStorage`
`pusaka-tetapan`; butang Bunyi dalam Tetapan senyap semua (M kini membuka peta).
