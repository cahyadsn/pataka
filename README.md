# Pataka Sang Hyang Naga Amawabhumi

Game cerita interaktif "pilih sendiri petualanganmu" berlatar Kerajaan Majapahit.
Kamu berperan sebagai Arya Wira, bhayangkara yang menyelidiki hilangnya Pataka Sang Hyang Naga Amawabhumi dari Gedhong Pusaka di Trowulan.

## Isi cerita

- 10 bab, 32 simpul cerita, dan 3 akhir berbeda.
- Bab 2 dan bab 3 punya 3 cabang masing-masing.
- Bab 4 sampai bab 7 punya 3 versi cerita.
- Bab 8 adalah titik temu semua jalur.
- Bab 9 membuka dua pilihan, lalu bab 10 menutup dengan tiga akhir.
- Setiap simpul mencatat status pemain: nyawa, petunjuk, barang, dan lokasi.

## Fitur

- Cerita jalan sepenuhnya dari data lokal. Tidak perlu internet dan tidak perlu API key.
- Simpanan cerita ada di `data/story.json`.
- Narator AI bersifat opsional. Bila `GEMINI_API_KEY` diisi, Gemini dapat menulis kelanjutan adegan.
- Rahasia kasus disimpan di sisi server dan tidak pernah dikirim ke browser.

## Teknologi

- Next.js (App Router) dengan React dan TypeScript.
- Data cerita berupa JSON.
- Gemini API untuk narator opsional.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Untuk build produksi:

```bash
npm run build
npm start
```

## Variabel lingkungan

Buat file `.env` bila ingin memakai narator AI.

```
GEMINI_API_KEY=isi-kunci-kamu
GEMINI_MODEL=gemini-2.5-flash
```

`GEMINI_MODEL` tidak wajib. Bila kosong, app memakai `gemini-2.5-flash`.

## Struktur project

```
app/                      Halaman dan rute Next.js
app/api/lanjut/route.ts   Rute untuk kelanjutan cerita oleh narator AI
data/story.json           Seluruh simpul cerita
lib/narator.server.ts     Rahasia kasus dan panggilan ke Gemini (hanya di server)
```

## Format data cerita

```json
{
  "judul": "Pataka Sang Hyang Naga Amawabhumi",
  "latar": "Trowulan, Majapahit",
  "mulai": "b1",
  "nodes": {
    "b1": {
      "bab": 1,
      "judul": "Pataka yang Hilang",
      "cerita": "...",
      "status": { "nyawa": 3, "petunjuk": [], "barang": [], "lokasi": "Gedhong Pusaka" },
      "pilihan": [ { "id": "pilih-a", "teks": "...", "next": "b2a" } ]
    }
  }
}
```

Simpul akhir memakai `"pilihan": []` tanpa `next`.

## Tokoh

- Arya Wira — bhayangkara yang menyelidiki kasus.
- Ki Rangga — penjaga tua gedhong pusaka.
- Ni Larasati — juru tulis pusaka.
- Tiga pemegang kunci gedhong pusaka.

## Lisensi

MIT License. Lihat file `LICENSE`.
