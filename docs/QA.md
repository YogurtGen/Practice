# QA revamp Kawan Belajar

Untuk menulis atau mengoreksi soal, ikuti [Panduan bank soal](PANDUAN-BANK-SOAL.md).

Acuan sebelum perubahan: `8eb2a429f8b89febdd1e80e8592f1ffd12ff26bb`.

| Area | Bukti pengujian lokal |
| --- | --- |
| Tampilan | Chromium di Windows pada 320, 390, 768, 1024 dan 1280 piksel CSS. Alur utama muat tanpa scroll horizontal. Gambar asli dikemas sebagai WebP 19 KB untuk beranda. |
| Pilihan latihan | Pemanasan menyiapkan 10 soal. Enam kombinasi UTS/UAS × Easy/Medium/Hard di Teori dan Tes Kepribadian menyediakan 100 soal. Jumlah bank UTS 100/106/102 dan UAS 100/106/108. Ada 129 flip card pada mata kuliah ini, serta 448 soal pada Psikologi Pendidikan. |
| Jawaban dan streak | Klik, ketuk, dan Space langsung mengunci jawaban. Sesi 100 soal berhasil dengan klik ganda terprogram di tiap jawaban. Horay muncul dalam panel soal. Tombol lanjut bisa dipakai tanpa menutup dialog perayaan. |
| Navigasi dan penyimpanan | Tandai, lewati, buka peta, pilih soal lama, muat ulang dan lanjutkan dari beranda. Snapshot Psikologi Pendidikan versi sebelumnya memuat kembali urutan soal, opsi, jawaban, indeks, dan penanda yang sama. |
| Evaluasi | Uji sesi sempurna, 32 benar dari 40 jawaban dengan 60 belum dijawab, dan keadaan tanpa skor. Latihan ulang mengambil soal salah. Riwayat membuka hasil yang sesuai. |
| Flip card dan bacaan | Buka topik prioritas dari evaluasi, cari bacaan, buka kartu topik, balik dengan Space, lalu simpan penilaian. Pilih UAS, pastikan daftar hanya berisi topik UAS dan judul panjang bisa terbaca utuh di kontrol. Escape menutup pemilih dan mengembalikan fokus. |
| Jalur statis | Aset dan modul dimuat dari subdirektori `/Practice/`. Navigasi hash dan refresh berjalan. Alur satu ketuk tetap bekerja saat penyimpanan dan audio diblokir. |
| Mesin dan audio | 23 tes mesin, bank soal, musik dan cue lulus. Perubahan aplikasi mempertahankan key penyimpanan dan versi konten. |

Pengujian ini memakai emulasi layar sentuh, profil dengan gerak terbatas, dan aktivasi keyboard. Safari iOS di perangkat fisik, pembaca layar, pengukuran Web Vitals lapangan dan riset minat pengguna masih perlu diverifikasi.

## Remidi, karakter, dan flip card

| Uji | Hasil di Chromium pada Windows |
| --- | --- |
| Putaran 10 soal di 320, 390, dan 1280 px | Nomor 4 dan 7 dijawab salah. Pilihan dan kunci tampil bersamaan. Remidi mengulang 4, 7, lalu 4. Hasil mencatat 80/100, 2 dari 2 diperbaiki, dan tiga percobaan remidi. |
| Lanjutkan sesi | Reload mempertahankan pilihan, urutan opsi, antrean dan balon, termasuk sesaat sebelum **Lihat hasil**. Jeda dari remidi membuka kembali percobaan yang sama. Riwayat menyimpan satu hasil. |
| Variasi respons | Empat karakter memiliki 72 respons dengan 24 potret. Tes unit memeriksa cakupan peristiwa, penggunaan ulang dan pilihan yang tersimpan. |
| Flip card | Tap, Enter dan Space. Matriks transformasi mencapai posisi tepi selama putaran 320 ms. Penilaian terkunci saat bergerak. Mode kurangi gerakan memperlihatkan sisi belakang seketika. |
| Regresi | Navigasi pada lima lebar 320–1280 px, sesi 100 soal, enam kombinasi UTS/UAS × Easy/Medium/Hard, snapshot dan skor lama, 0 jawaban, materi, peta soal, penyimpanan yang ditolak, dan aset dari subpath `/Practice/`. |
| Audio | Lima cue Web Audio diuji lewat frekuensi yang dijadwalkan browser. Uji tambahan mencakup mute saat audio mulai dan browser tanpa Web Audio. Uji speaker fisik masih terbuka. |

### Referensi audio

Seruan **Usagi “Yaha!”** cocok sebagai rujukan untuk streak. Untuk benar dan salah, gunakan PV resmi sebagai rujukan karakter lalu coba efek konfirmasi cerah dan koreksi lembut. Untuk selesai, bandingkan nuansa tema **Hitorigotsu** dengan energi **Pajama Parties no Uta**. [Profil resmi Usagi](https://www.chiikawaofficial.com/characters/) · [PV resmi Chiikawa](https://www.youtube.com/watch?v=TET5lDDhetM) · [Hitorigotsu](https://www.youtube.com/watch?v=ubU3yoL9I2s) · [Pony Canyon](https://news.ponycanyon.co.jp/2024/02/95307)

Cue yang dipakai di kuis disintesis dengan Web Audio. Benar memakai dua nada naik, salah dua nada turun dengan volume rendah, streak empat nada cepat, perbaikan tiga nada naik, dan selesai empat nada dengan jarak lebih panjang. Paket terpisah berlisensi CC0 tersedia untuk pembanding. [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) · [Kenney Music Jingles](https://kenney.nl/assets/music-jingles)
