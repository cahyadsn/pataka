# Pataka Sang Hyang Naga Amawabhumi

Game cerita interaktif "pilih sendiri petualanganmu" berbahasa Indonesia. Latar: Trowulan, Kerajaan Majapahit, tahun 1350-an. Kamu berperan sebagai juru tulis keraton yang menyelidiki hilangnya pataka dari gedhong pusaka.

Seluruh cerita, bab 1 sampai bab 12, ada di `data/story.json`. Tidak ada kunci API, tidak ada panggilan ke luar, dan tidak perlu jaringan.

**Main langsung di browser:** <https://pataka-virid.vercel.app>

![Layar bab 1 dengan panel status, nyawa, dan tiga pilihan](shots/bab1.png)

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
- 58 simpul naskah: 1 pembuka, 3 cabang bab 2, 9 cabang bab 3, 16 simpul bab 4-9, lalu 8 simpul bab 10, 8 simpul bab 11, dan 13 simpul akhir di bab 12.
- Panel status: nyawa, lokasi, petunjuk, barang. Di layar kecil panel pindah ke atas cerita.
- Galeri akhir: daftar 13 akhir beserta berapa yang sudah ditemukan. Tersimpan di `localStorage` (kunci `pataka-naga-amawabhumi-akhir-v1`), jadi tetap ada setelah refresh dan setelah mulai ulang.
- Riwayat pilihan yang bisa dibuka dan ditutup.
- Progres disimpan di `localStorage` (kunci `pataka-naga-amawabhumi-v1`), jadi tidak hilang saat refresh.
- Tombol **Ulangi dari awal**.
- 13 akhir berbeda di bab 12: **Pataka Pulang**, **Benar Tanpa Bukti**, **Naga di Seberang Air**, **Naga di Dasar Sungai**, **Sumpah Penjaga**, **Upacara Tanpa Naga**, **Utang yang Terbayar**, **Nama yang Dibersihkan**, **Perahu Terakhir**, **Naga Kembali ke Lumpur**, **Arus Malam**, **Atap yang Retak**, dan **Keris di Gang Sempit**.
- Tiga di antaranya berakhir dengan kecelakaan atau kematian: **Arus Malam** (tenggelam), **Atap yang Retak** (jatuh dari atap), dan **Keris di Gang Sempit** (dibunuh kaki tangan). Simpulnya memakai `"nyawa": 0`.
- Simpul akhir punya `"pilihan": []`, dan app langsung menampilkan layar penutup berisi ringkasan kasus serta tombol **Main Lagi**.

## Berkas penting

- `data/story.json` — naskah lengkap bab 1-12.
- `lib/naskah.ts` — tipe data, pemuat naskah, dan penggabung status.
- `app/komponen/Permainan.tsx` — layar permainan, status, riwayat, simpanan.
- `app/komponen/Galeri.tsx` — galeri akhir dan hitungan akhir yang ditemukan.
- `app/globals.css` — tema tanah, emas tua, dan cokelat.
- `app/page.tsx`, `app/layout.tsx`, `app/icon.svg` — halaman, metadata, favicon.

## Tautan publik

Versi terbit ada di Vercel: <https://pataka-virid.vercel.app>. Proyek Vercel `pataka` terhubung ke GitHub `cahyadsn/pataka`, cabang `main`, jadi setiap push ke `main` membuat versi baru.

## Teknologi

- Next.js 15 (App Router) dengan React 19 dan TypeScript.
- CSS manual, tanpa framework CSS.
- Data cerita berupa satu berkas JSON.

## Lisensi

MIT License. Lihat berkas [LICENSE](LICENSE).
