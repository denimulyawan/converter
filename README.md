# Converter — Gambar jadi Teks

Aplikasi web OCR (Optical Character Recognition) sederhana: unggah gambar, dapatkan teksnya.
Semua pemrosesan berjalan **di browser** memakai [Tesseract.js](https://github.com/naptha/tesseract.js) —
gambar tidak pernah dikirim ke server mana pun.

Dibuat untuk di-deploy tanpa backend: cukup repo GitHub + Vercel.

## Fitur

- **Tarik & lepas**, klik untuk memilih file, atau tempel screenshot dengan `Ctrl` + `V`
- Pratinjau gambar sebelum diproses
- Pilihan bahasa: Indonesia, Inggris, atau keduanya
- Progress bar dengan tahapan proses yang jelas
- Hasil teks bisa diedit langsung, disalin, atau diunduh sebagai `.txt`
- Skor keyakinan (confidence) dan durasi proses
- Responsif untuk HP, tanpa akun, tanpa API key

## Menjalankan lokal

```bash
git clone https://github.com/denimulyawan/converter.git
cd converter
npm install
npm run dev
```

Buka `http://localhost:5173`.

Build produksi:

```bash
npm run build
npm run preview
```

## Deploy ke Vercel

1. Buka [vercel.com/new](https://vercel.com/new) → **Import Git Repository** → pilih repo ini.
2. Framework terdeteksi otomatis sebagai **Vite** (build `npm run build`, output `dist`).
3. Klik **Deploy**. Tidak ada environment variable yang dibutuhkan.

Setiap `git push` ke `main` akan men-deploy produksi, dan setiap pull request mendapat preview URL.

## Cara kerjanya

1. Gambar diunggah lewat input file di browser dan dibaca dengan `createImageBitmap`.
2. Gambar besar diperkecil ke maksimal 2400 px (mempercepat OCR dan menghemat memori).
3. `tesseract.js` membuat Web Worker, memuat model bahasa, lalu menjalankan OCR via WebAssembly.
4. Teks hasil dikembalikan ke UI; worker dipakai ulang untuk gambar berikutnya.

Worker dan model bahasa di-host sendiri di `public/tesseract/` (total ± 15 MB) supaya tidak
bergantung pada CDN pihak ketiga:

```
public/tesseract/
├── worker.min.js                       # worker tesseract.js (versi harus sama dengan paket)
├── core/
│   ├── tesseract-core-lstm.wasm.js
│   ├── tesseract-core-simd-lstm.wasm.js
│   └── tesseract-core-relaxedsimd-lstm.wasm.js
└── lang/
    ├── ind.traineddata.gz
    └── eng.traineddata.gz
```

Model bahasa di-cache browser setelah pemakaian pertama, jadi pemrosesan berikutnya tidak
mengunduh ulang.

### Mengganti / menambah bahasa

Unduh model dari `@tesseract.js-data` (mis. `spa`, `msa`), simpan sebagai
`public/tesseract/lang/<kode>.traineddata.gz`, lalu tambahkan opsinya di
`src/components/Uploader.jsx` (`LANGS`).

### Memperbarui Tesseract.js

```bash
npm install tesseract.js@latest
Copy-Item node_modules\tesseract.js\dist\worker.min.js public\tesseract\worker.min.js -Force
Copy-Item node_modules\tesseract.js-core\tesseract-core-*.wasm.js public\tesseract\core\ -Force
```

Jika versi core berubah, namanya bisa berubah — sesuaikan `corePath` di `src/lib/ocr.js`.

## Struktur

```
src/
├── App.jsx                 # state aplikasi & alur OCR
├── main.jsx
├── styles.css              # desain soft-pastel (satu file, tanpa framework CSS)
├── components/
│   ├── Uploader.jsx        # dropzone, pratinjau, pilihan bahasa
│   ├── ResultPanel.jsx     # progress, hasil teks, aksi salin/unduh
│   └── Icons.jsx           # ikon SVG inline
└── lib/
    └── ocr.js              # pembungkus Tesseract.js + pra-proses gambar
```

## Privasi

Tidak ada backend, tidak ada analytics, tidak ada cookie. Gambar dan teks tetap di perangkat
pengguna; satu-satunya permintaan jaringan adalah memuat aplikasi, font, dan model bahasa dari
domain aplikasi sendiri.

## Lisensi

Kode aplikasi bebas dipakai. Tesseract.js dan model bahasanya berlisensi Apache-2.0.
