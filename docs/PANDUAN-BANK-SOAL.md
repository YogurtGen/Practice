# Panduan menambah dan memperbarui soal

Gunakan RPS untuk menentukan topik dan cakupan UTS/UAS. Cek materi kuliah atau rujukan yang dipakai pada topik itu sebelum menulis definisi, kasus, dan kunci.

Untuk fokus UAS Teori dan Tes Kepribadian Desember 2026, gunakan info kelas yang mencakup DISC dan PAPI, Kraepelin dan Pauli, Grafis dan Wartegg, Rorschach dan TAT, serta tes kepribadian kontemporer. DISC tercatat sebagai pertemuan 7 di RPS dan dipakai di kedua filter ujian. Atur topik bersama lewat `alsoUas` pada data topik dan pakai `topicMatchesExam` untuk latihan, bacaan, serta flip card.

## Bahasa soal

Tulis pertanyaan, kasus, dan pembahasan dalam bahasa Indonesia yang biasa dipakai mahasiswa. Pakai istilah teknis sesuai bentuk yang mereka temui di kelas. Kalau istilah Inggris lebih dikenal, pakai istilah itu sebagai nama konsep dan jelaskan artinya dalam bahasa Indonesia. Kalau istilah Indonesianya umum, pertahankan dan sertakan istilah Inggris saat membantu menghubungkan soal dengan bahan kuliah.

| Pakai di bank soal | Cara menjelaskannya |
| --- | --- |
| **Measurement error** | Selisih antara skor yang diperoleh pada satu pengukuran (*observed score*) dan skor sejati (*true score*). |
| **Conditions of worth** | Keyakinan bahwa kita baru layak dihargai atau diterima kalau memenuhi syarat tertentu. |
| **Extinction** | Respons yang sudah dipelajari melemah saat penguatnya dihentikan atau saat stimulus yang dulu berpasangan berhenti muncul bersama. |
| **Skor standar (standard score)** | Skor yang dikonversi supaya posisinya bisa dibandingkan dengan skor dalam kelompok acuan. |
| **Incremental validity** | Seberapa banyak informasi berguna yang diberikan tes baru setelah data yang sudah ada ikut dipertimbangkan. |

- Gunakan nama konsep yang sama di opsi jawaban, pembahasan, flip card, dan bacaan. Nama alat, domain, dan facet mengikuti sumber alatnya.
- Pakai kalimat langsung seperti “peserta melihat contoh cara presentasi” atau “anak menganggap nilai tinggi sebagai syarat untuk menghargai dirinya”. Beri konteks saat istilah teknis baru muncul.
- Saat soal menguji arti sebuah istilah, letakkan definisi di opsi dan pembahasan. Saat soal meminta nama konsep, pakai ciri atau situasi yang mengarah ke konsep itu tanpa menyebut namanya di pertanyaan.
- Buat empat pilihan berbeda dengan satu jawaban terbaik. Gunakan alasan yang menjelaskan kaitan pilihan dengan kasus, termasuk ketika dua konsep mudah tertukar.

Definisi *measurement error* mengikuti teori tes klasik. [NCME Assessment Glossary](https://ncme.org/resources/professional-learning/glossary/)

## File yang perlu diedit

| Jenis perubahan | File |
| --- | --- |
| Topik, materi dasar, atau soal yang ditulis langsung untuk Teori dan Tes Kepribadian | [`personality.js`](../personality.js) |
| Konsep dan contoh tambahan yang menghasilkan soal dan flip card | [`personality-uts.js`](../personality-uts.js) atau [`personality-uas.js`](../personality-uas.js) |
| Format pertanyaan yang dibuat dari konsep tambahan | [`personality-practice.js`](../personality-practice.js) |
| Materi dan konsep Psikologi Pendidikan | [`content.js`](../content.js) |
| Pilihan kata, skenario, atau pertanyaan khusus Psikologi Pendidikan di kuis | [`quiz-language.js`](../quiz-language.js). Cek juga konsep asal di `content.js` supaya bacaan dan kartu selaras. |

### Tambah soal

1. Pilih topik dan tingkat kesulitan. Easy menguji arti istilah, Medium menguji penerapan dalam kasus, Hard menguji analisis atau penilaian bukti. Variasikan kasus dan tuntutan berpikir sesuai tujuan RPS.
2. Untuk satu soal Teori dan Tes Kepribadian, tambahkan baris di `questions` dalam topik yang sesuai di `personality.js`. Formatnya `[slugSoal, slugKonsep, tingkat, pertanyaan, kunci, opsi2, opsi3, opsi4, pembahasan]`. Pakai slug unik dalam topik dan slug konsep yang sudah terdaftar. Tulis kunci di posisi pertama pada data. Aplikasi mengacak pilihan saat sesi dibuat.
3. Untuk menambah satu konsep beserta kartu dan enam soal, ikuti format di `personality-uts.js` atau `personality-uas.js`. Satu unit berisi slug, istilah, definisi, dan dua kasus. Setiap kasus berisi `[situasi, pernyataan1, pernyataan2, yangDidukung, alasan]`. Nilai `yangDidukung` adalah 0 untuk keduanya tidak didukung, 1 untuk pernyataan pertama, 2 untuk pernyataan kedua, dan 3 untuk keduanya. Tiap topik yang memakai generator perlu minimal lima unit agar generator punya tiga pilihan lain yang berbeda.
4. Tambahkan contoh yang berbeda untuk dua kasus. Pakai situasi fiktif untuk latihan tes dan hindari menyalin isi tes yang aksesnya terbatas.

### Perbarui soal yang sudah ada

1. Cari istilah lama di bank soal, bacaan, dan pembahasan. Telusuri juga kemunculannya sebagai opsi pengecoh. Untuk soal buatan generator, ubah unit sumbernya.
2. Pertahankan slug dan ID jika konsep serta kompetensinya sama. Periksa ulang kunci setelah mengubah kata atau detail kasus. Pakai slug baru untuk soal yang benar-benar baru.
3. Sesi yang sudah dibuat menyimpan salinan pertanyaan, urutan opsi, dan kunci. Periksa bahasa baru lewat sesi baru dan cek sesi lama masih bisa dilanjutkan. Perbarui `quizLanguageVersion` saat mengubah redaksi. Pertahankan `contentVersion` untuk perubahan redaksi supaya sesi aktif dan penanda kartu tetap bisa dibuka.
4. Saat rilis, perbarui tag versi di `index.html` dan pada rantai impor JavaScript yang memuat file yang berubah. Cek GitHub Pages memakai modul baru, terutama saat browser sudah pernah membuka versi sebelumnya.

## Sebelum merge

- Cek jumlah, ID unik, empat opsi berbeda, kunci ada tepat sekali, dan pembahasan merujuk pada konsep yang sama. Pastikan setiap kombinasi UTS/UAS × Easy/Medium/Hard untuk Teori dan Tes Kepribadian tetap menyediakan minimal 100 soal tanpa filter topik.
- Buka soal Easy, Medium, dan Hard yang berubah. Jawab satu dengan benar dan satu dengan salah, cek pembahasan, lalu cari istilah yang sama di flip card dan bacaan.
- Jalankan `node --test tests/quiz-session.test.mjs` dari akar repo. Lihat [catatan pengujian aplikasi](QA.md) untuk alur remidi, penyimpanan sesi, dan GitHub Pages.
