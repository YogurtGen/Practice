# QA revamp Kawan Belajar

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
