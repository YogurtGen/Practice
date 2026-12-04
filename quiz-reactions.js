export const reactions={
  chiikawa:{
    name:'Chiikawa',
    events:{
      correct:[
        {expression:0,text:"Waah!"},
        {expression:1,text:"Ooh!"},
        {expression:5,text:"(Tepuk tangan kecil.)"},
      ],
      incorrect:[
        {expression:2,text:"Mm…!"},
        {expression:3,text:"(Memiringkan kepala.)"},
        {expression:2,text:"(Mengulurkan tangan.)"},
      ],
      again:[
        {expression:3,text:"(Mencermati petunjuk.)"},
        {expression:2,text:"(Mengangguk pelan.)"},
        {expression:3,text:"Hm… hm?"},
      ],
      repaired:[
        {expression:4,text:"Fuuuh…"},
        {expression:1,text:"Aha!"},
        {expression:5,text:"(Kedua tangan terangkat!)"},
      ],
      finish:[
        {expression:4,text:"(Mengembuskan napas lega.)"},
        {expression:0,text:"Hehe…"},
        {expression:5,text:"(Bertepuk tangan untukmu.)"},
      ],
      perfect:[
        {expression:1,text:"Waaah…!"},
        {expression:5,text:"Yei!"},
        {expression:0,text:"(Tersenyum sampai pipinya merah.)"},
      ],
    },
  },
  hachiware:{
    name:'Hachiware',
    events:{
      correct:[
        {expression:0,text:"Iya, itu dia! Kamu nemu petunjuknya."},
        {expression:1,text:"Pas! Yang kamu pilih cocok."},
        {expression:5,text:"Nah, yang ini kamu ingat!"},
      ],
      incorrect:[
        {expression:3,text:"Sekarang kita tahu bagian yang bisa dicoba lagi."},
        {expression:2,text:"Apa bedanya pilihanmu sama jawaban bertanda centang, ya?"},
        {expression:1,text:"Kita baca jawabannya pelan-pelan, yuk."},
      ],
      again:[
        {expression:2,text:"Ada satu kata yang bikin artinya beda. Ketemu?"},
        {expression:3,text:"Coba jelasin dua pilihannya pakai bahasamu."},
        {expression:1,text:"Ambil waktu sebentar. Aku temenin."},
      ],
      repaired:[
        {expression:4,text:"Tadi sempat ketukar. Sekarang udah ketemu!"},
        {expression:0,text:"Nah, kali ini kamu bisa bedain!"},
        {expression:5,text:"Yes! Satu soal berhasil kamu perbaiki."},
      ],
      finish:[
        {expression:4,text:"Kita sudah balik ke semua soal yang tadi susah."},
        {expression:1,text:"Yang tadinya membingungkan, sekarang lebih jelas, ya?"},
        {expression:5,text:"Selesai! Kamu menuntaskan remidinya."},
      ],
      perfect:[
        {expression:0,text:"Semuanya tepat sejak awal!"},
        {expression:5,text:"Wah, satu putaran penuh kamu jawab benar!"},
        {expression:1,text:"Rasanya enak waktu belajarnya nyantol, ya?"},
      ],
    },
  },
  usagi:{
    name:'Usagi',
    events:{
      correct:[
        {expression:0,text:"Ha!"},
        {expression:3,text:"Ya-ha!"},
        {expression:5,text:"(Hup! Kedua tangan ke atas.)"},
      ],
      incorrect:[
        {expression:1,text:"Haa?"},
        {expression:2,text:"(Menunjuk jawaban yang tepat.)"},
        {expression:1,text:"(Satu telinga miring.)"},
      ],
      again:[
        {expression:2,text:"(Menunjuk lagi, pelan-pelan.)"},
        {expression:1,text:"Hmm?"},
        {expression:2,text:"(Mengajak melihat petunjuk.)"},
      ],
      repaired:[
        {expression:5,text:"Yaha!"},
        {expression:4,text:"Haaa…"},
        {expression:0,text:"(Telinganya tegak lagi!)"},
      ],
      finish:[
        {expression:4,text:"(Duduk santai, telinga terkulai.)"},
        {expression:3,text:"Heh!"},
        {expression:5,text:"(Melompat kecil di garis akhir.)"},
      ],
      perfect:[
        {expression:5,text:"Ura!"},
        {expression:3,text:"Yahahaa!"},
        {expression:0,text:"(Dua telinga tegak tinggi!)"},
      ],
    },
  },
  rakko:{
    name:'Rakko',
    events:{
      correct:[
        {expression:3,text:"Tepat. Pegang kata kunci itu."},
        {expression:0,text:"Pilihanmu sesuai dengan yang ditanyakan."},
        {expression:5,text:"Bagus. Kamu mengenali konsepnya."},
      ],
      incorrect:[
        {expression:0,text:"Baca lagi bagian yang ditanyakan."},
        {expression:1,text:"Di mana letak beda kedua pilihan itu?"},
        {expression:2,text:"Bandingkan pilihanmu dengan kuncinya."},
      ],
      again:[
        {expression:0,text:"Lihat kata kuncinya dulu. Lalu coba sekali lagi."},
        {expression:2,text:"Ucapkan definisinya dengan kata-katamu."},
        {expression:1,text:"Bagian mana yang masih terasa mirip?"},
      ],
      repaired:[
        {expression:3,text:"Tepat. Apa yang membuatmu mengubah pilihan?"},
        {expression:4,text:"Yang sempat tertukar sudah kamu luruskan."},
        {expression:5,text:"Kali ini kamu menangkap perbedaannya."},
      ],
      finish:[
        {expression:3,text:"Latihanmu selesai. Coba ingat apa yang kamu ubah tadi."},
        {expression:4,text:"Seluruh soal yang keliru sudah kamu perbaiki."},
        {expression:5,text:"Kamu bertahan sampai perbaikan terakhir."},
      ],
      perfect:[
        {expression:5,text:"Semua tepat sejak percobaan pertama."},
        {expression:3,text:"Bagus. Simpan cara berpikir itu."},
        {expression:4,text:"Putaran yang rapi. Kamu bisa beristirahat."},
      ],
    },
  },
};
