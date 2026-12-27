# Pataka Sang Hyang Naga Amawabhumi

Game cerita interaktif "pilih sendiri petualanganmu" berbahasa Indonesia. Latar: Trowulan, Kerajaan Majapahit, tahun 1350-an. Kamu berperan sebagai juru tulis keraton yang menyelidiki hilangnya pataka dari gudang pusaka.

Seluruh cerita, bab 1 sampai bab 15, ada di `data/story.json`. Tidak ada kunci API, tidak ada panggilan ke luar, dan tidak perlu jaringan.

Cerita memakai benda dan istilah sezaman Majapahit abad ke-14, antara lain lontar (daun palem untuk menulis), pelita (lampu minyak), piagem (surat perintah), bale, pasak kayu pada pintu, genderang, dan tabuh-tabuhan pengganti gamelan.

**Main langsung di browser:** <https://pataka-virid.vercel.app>

![Ilustrasi Trowulan: gerbang candi bentar, pendopo, dan juru tulis dengan naskah di tangan](public/latar-cerita.webp)

Ilustrasi di atas dipakai sebagai latar panggung cerita, dengan lapis kertas tipis agar teks tetap terbaca.

![Layar bab 1 dengan panel status, nyawa, dan tiga pilihan](shots/bab1.webp)

## Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

Untuk versi produksi:

```bash
npm run build
npm start
```

Untuk memeriksa naskah (tautan pilihan dan simpul akhir):

```bash
npm run cek-naskah
```

## Isi app

- Halaman pembuka: judul, latar, tombol Mulai.
- 86 simpul naskah: 1 pembuka, 3 cabang bab 2, 9 cabang bab 3, 4 simpul bab 4, 6 simpul bab 5, 6 simpul bab 6, 3 simpul bab 7, 1 simpul bab 8, 3 simpul bab 9, 8 simpul bab 10, 9 simpul bab 11, 15 simpul akhir di bab 12, 3 simpul bab 13, 4 simpul bab 14, 3 simpul bab 15, dan 8 simpul akhir di bab 15.
- Panel status: nyawa, lokasi, petunjuk, barang & bukti. Nyawa awal 5. Di layar kecil panel pindah ke atas cerita.
- Tampilan baca: tombol **Tampilan baca** di halaman pembuka, kepala permainan, dan layar penutup membuka pilihan ukuran huruf (Normal, Besar, Sangat besar) dan jarak baris (Normal, Renggang). Pengaturan berlaku untuk teks cerita, kalimat kedatangan, dan teks pilihan, lalu tersimpan di `localStorage` (kunci `pataka-naga-amawabhumi-baca-v1`). Di layar cerita, tombol angka 1–9 di papan ketik memilih jawaban yang tersedia; jawaban terkunci dan panel yang sedang terbuka diabaikan.
- Cukilan kayu di kartu: tiap kartu cerita dan kartu akhir memuat ilustrasi cukilan kayu di bagian atas. Gambar dipilih menurut lokasi simpul, lalu disesuaikan dengan suasananya: tenang, tegang, malam, atau darurat. Sembilan akhir memakai cukilan khusus: **Api di Bale Catatan**, **Keris di Gang Sempit**, **Arus Malam**, **Atap yang Retak**, **Darah di Halaman Paseban**, **Dua Nama di Batu**, **Pataka Pulang**, **Naga di Seberang Air**, dan **Cincin di Meja Raja**. Semua gambar ada di `public/cukilan/`.
- Barang & bukti dibawa lintas bab. Semua bukti yang dikumpulkan membuka pilihan bersyarat di bab 9–15. Tombol pilihan menampilkan **Butuh bukti: ...** beserta petunjuk bab asal bukti, lalu nonaktif sampai barang itu ada. Teks cerita di beberapa simpul menyesuaikan diri dengan bukti yang benar-benar dibawa. Beberapa simpul melepas barang, misalnya pelita saat jatuh ke sungai, surat saat dikembalikan atau dibakar, atau pataka saat diserahkan.
- Pilihan di bab 3 dan bab 7 punya akibat nyata: tiap pilihan dalam satu simpul menuju simpul berikut yang berbeda. Pilihan bab 3 membawa pemain ke salah satu dari tiga jalur bab 4. Pilihan bab 7 membawa pemain langsung ke salah satu jalan bab 9, atau menunggu fajar lewat bab 8. `cek-naskah` menolak bila pilihan di bab 3 atau bab 7 menuju simpul yang sama.
- Bab 4–15 menampilkan kalimat pembuka yang berbeda menurut simpul asal pemain. Tiap simpul di bab 4–6 dan tiap titik gabung (lebih dari satu asal) di bab 7–15 punya daftar `kedatangan` berisi `dari` dan `teks` di `data/story.json`. Kalimat itu tampil di atas cerita sebagai akibat kecil dari pilihan sebelumnya. `cek-naskah` menolak bila ada pilihan yang menuju simpul bab 4–6 atau titik gabung bab 7–15 tanpa kalimat `kedatangan`.
- Pilihan berisiko ditandai **Nyawa −1** dan mengurangi nyawa saat dipilih. Saat nyawa tinggal 2 atau kurang, beberapa simpul memakai teks cerita berbeda dan muncul peringatan. Bila nyawa habis sebelum simpul akhir, muncul layar **Nyawa Habis** dengan tombol **Kembali satu langkah** dan **Ulangi dari awal**.
- Bab sela di tengah cerita: pertemuan rahasia Ki Rangga dan Ni Larasati, surat yang tidak pernah dikirim, dan pilihan untuk melindungi salah satu dari mereka. Jalurnya bergabung kembali ke bab 7.
- Galeri akhir: daftar 23 akhir beserta berapa yang sudah ditemukan. Tersimpan di `localStorage` (kunci `pataka-naga-amawabhumi-akhir-v1`), jadi tetap ada setelah refresh dan setelah mulai ulang. Tombol **Hapus galeri** di panel galeri mengosongkan daftar akhir yang sudah ditemukan setelah konfirmasi. Tombol nonaktif bila belum ada akhir yang ditemukan. Tombol **Hapus peta kunjungan** mengosongkan daftar simpul yang pernah dikunjungi setelah konfirmasi, tanpa menghapus akhir yang sudah ditemukan. Tombol ini nonaktif bila belum ada simpul yang dikunjungi. Fokus papan ketik terkunci di dalam panel, tombol Escape menutup panel, dan fokus kembali ke tombol yang membuka panel. Tiap akhir yang belum ditemukan menampilkan petunjuk pertama dari kolom `petunjuk` pada simpul akhir di `data/story.json`. Setelah pemain pernah mencapai bab akhir itu, petunjuk kedua yang lebih rinci dari kolom `petunjukRinci` ikut tampil. Galeri juga memuat **Peta Capaian Simpul**: tiap simpul ditandai bila pernah dikunjungi dan judul simpul yang belum dikunjungi disembunyikan. Daftar simpul yang pernah dikunjungi disimpan di `localStorage` (kunci `pataka-naga-amawabhumi-kunjungan-v1`).
- Panel **Fakta sejarah & istilah**: dibuka dari halaman pembuka, kepala permainan, dan layar penutup. Isinya fakta sejarah Trowulan dan Majapahit, arti istilah yang dipakai dalam cerita, serta tautan referensi dan data. Fokus papan ketik terkunci di dalam panel, tombol Escape menutup panel, dan fokus kembali ke tombol yang membuka panel.
- Riwayat pilihan yang bisa dibuka dan ditutup.
- Progres disimpan di `localStorage` (kunci `pataka-naga-amawabhumi-v1`), jadi tidak hilang saat refresh.
- Tombol **Kembali satu langkah** di layar permainan dan layar akhir untuk membatalkan pilihan terakhir. Tombol nonaktif saat belum ada pilihan.
- Tombol **Ulangi dari awal**.
- 23 akhir berbeda. Di bab 12: **Pataka Pulang**, **Benar Tanpa Bukti**, **Naga di Seberang Air**, **Naga di Dasar Sungai**, **Sumpah Penjaga**, **Upacara Tanpa Naga**, **Utang yang Terbayar**, **Nama yang Dibersihkan**, **Perahu Terakhir**, **Naga Kembali ke Lumpur**, **Arus Malam**, **Atap yang Retak**, **Keris di Gang Sempit**, **Dua Nama di Batu**, dan **Ayah yang Terlambat**. Di bab 15: **Meterai di Depan Raja**, **Saksi di Balik Tirai**, **Naga di Rumah Pembesar**, **Lontar untuk Sebuah Kebebasan**, **Darah di Halaman Paseban**, **Api di Bale Catatan**, **Keadilan yang Dijual**, dan **Cincin di Meja Raja**.
- Bab 13 sampai 15 adalah lanjutan perkara: persekutuan Adipati Raka Praba, surat bermeterai naga untuk Arya Wira, dan pengkhianatan yang mengikat sumpah, cinta, dan jabatan. Pintu masuknya ada di enam simpul bab 11: `b11a`, `b11b`, `b11e`, `b11f`, `b11h`, dan `b11i`. Empat di antaranya memerlukan barang atau bukti tertentu. Jalur lama ke bab 12 tetap utuh. Di `b13a`, pemain bisa menerima cincin Adipati Raka Praba dan menulis laporan bersih, lalu memilih membaca laporan itu atau menunjukkan cincin di depan raja.
- Empat di antaranya berakhir dengan kecelakaan atau kematian: **Arus Malam** (tenggelam), **Atap yang Retak** (jatuh dari atap), **Keris di Gang Sempit** (dibunuh kaki tangan), dan **Darah di Halaman Paseban** (tertusuk keris). Simpulnya memakai `"nyawa": 0`.
- Simpul akhir punya `"pilihan": []`, dan app langsung menampilkan layar penutup berisi ringkasan perkara serta tombol **Main Lagi**. Layar penutup juga memuat daftar **Akhir yang Belum Ditemukan** berisi petunjuk bab yang perlu dicoba, tanpa membocorkan nama akhir. Bila bab akhir itu sudah pernah dicapai, petunjuk rinci ikut tampil. Di layar itu ada **Ringkasan Perjalanan** berisi daftar pilihan yang diambil, serta tombol **Salin ringkasan** untuk menyalin nama akhir, jumlah langkah, dan jumlah akhir yang ditemukan.

## Berkas penting

- `data/story.json` — naskah lengkap bab 1-15, termasuk `petunjuk` dan `petunjukRinci` pada simpul akhir, `syarat` dan `petunjukSyarat` pada pilihan, `kalimatBukti` untuk teks adaptif, dan `lepas` barang pada simpul.
- `data/fakta-sejarah.json` — fakta sejarah, istilah cerita, dan daftar referensi.
- `lib/naskah.ts` — tipe data, pemuat naskah, penggabung status, dan penyusun teks adaptif (`susunCerita`).
- `lib/fakta-sejarah.ts` — tipe data dan pemuat panel fakta sejarah.
- `app/komponen/Permainan.tsx` — layar permainan, status, riwayat, simpanan.
- `app/komponen/Galeri.tsx` — galeri akhir dan hitungan akhir yang ditemukan.
- `app/komponen/FaktaSejarah.tsx` — panel fakta sejarah, istilah, dan referensi.
- `app/globals.css` — tema tanah, emas tua, dan cokelat.
- `public/latar-cerita.webp` — ilustrasi latar panggung cerita.
- `public/cukilan/` — 20 ilustrasi cukilan kayu untuk kartu cerita dan kartu akhir, masing-masing menurut lokasi simpul atau akhir khusus.
- `app/page.tsx`, `app/layout.tsx`, `app/icon.svg` — halaman, metadata, favicon.
- `shots/pembuka.webp`, `shots/hp-bab4.webp`, `shots/penutup.webp` — tangkapan layar halaman pembuka, layar permainan di ponsel, dan layar penutup.

## Tautan publik

Versi terbit ada di Vercel: <https://pataka-virid.vercel.app>. Proyek Vercel `pataka` terhubung ke GitHub `cahyadsn/pataka`, cabang `main`.

### Alur ubah kode

Cabang `main` dilindungi. Semua perubahan masuk lewat pull request:

1. Buat cabang baru dari `main`, lalu commit di sana.
2. Push cabang itu dan buka pull request ke `main`.
3. Tunggu pemeriksaan `cek-dan-build` lulus, lalu gabungkan.

Push langsung ke `main` ditolak, termasuk oleh pemilik repo. Force push dan hapus `main` juga ditolak. Bila pemeriksaan gagal, perbaiki dulu di cabang yang sama.

### Pembaruan paket

Berkas `.github/dependabot.yml` mengatur Dependabot untuk paket npm di akar repo. Dependabot memeriksa versi paket sekali seminggu, lalu membuka pull request bila ada pembaruan. PR itu ikut aturan di atas: tunggu `cek-dan-build` lulus, lalu gabungkan.

## Rollback deploy

Bila versi produksi rusak, kembalikan versi lama dari dashboard Vercel:

1. Buka <https://vercel.com/cahyadsns-projects/pataka/deployments>.
2. Pilih deploy lama berstatus **Ready**.
3. Buka menu titik tiga di kanan deploy itu, lalu pilih **Instant Rollback**.

Alias `pataka-virid.vercel.app` langsung pindah ke versi itu. Deploy yang rusak tetap ada di riwayat. Perbaiki naskah di `main`, lalu push lagi untuk membuat versi baru.

Batas paket gratis: **Instant Rollback hanya bisa mundur satu deploy produksi.** Untuk versi yang lebih lama, buka deploy itu, pilih **Redeploy**, lalu pastikan target produksi. Redeploy membuat deploy baru dari kode lama.

Setelah rollback, deploy produksi berikutnya bisa berhenti di status **Staged**, bukan langsung naik. Buka deploy itu, lalu pilih **Promote to Production**.

Vercel menyimpan 10 deploy terakhir. Deploy produksi dihapus setelah 30 hari, jadi rollback hanya bisa ke versi yang masih tersimpan.

Build produksi punya gerbang: Vercel menjalankan `node scripts/vercel-cek-ci.mjs` sebagai langkah pengabaian build. Skrip ini menunggu hasil CI untuk commit itu, lalu melanjutkan build hanya bila CI lulus. Pratinjau tetap dibangun. Bila variabel `GITHUB_CEK_TOKEN` belum diatur di Vercel, build produksi tetap jalan, tetapi log build menampilkan peringatan bahwa gerbang tidak aktif. Untuk memaksa deploy tanpa menunggu CI, taruh `[deploy-langsung]` di pesan commit.

## Teknologi

- Next.js 16 (App Router) dengan React 19 dan TypeScript.
- CSS manual, tanpa framework CSS.
- Data cerita berupa satu berkas JSON.

## Lisensi

MIT License. Lihat berkas [LICENSE](LICENSE).
