# Frontend Ruang Pangan

Frontend React untuk menjelajahi hasil riset harga pangan Indonesia dan mencoba proyeksi dari artefak Joblib lokal. Dokumentasi proyek, alur eksperimen, data, dan keterbatasan model ada di [README utama](../README.md).

## Menjalankan secara lokal

Frontend memerlukan backend FastAPI untuk memuat metadata model dan menjalankan proyeksi. Jalankan backend dari root repo di terminal pertama:

```powershell
python app.py
```

Di terminal kedua, jalankan Vite:

```powershell
cd frontend
npm install
npm run dev
```

Buka `http://127.0.0.1:5173`. Vite meneruskan `/api/*` ke `http://127.0.0.1:8000`. Tanpa backend atau artefak Joblib, halaman dan konten berbasis snapshot tetap dapat dilihat, tetapi metadata dan proyeksi model tidak tersedia.

Perintah lain:

```powershell
npm run build
npm run preview
```

## Isi halaman

Halaman disusun di `src/App.jsx` dengan bab bernomor berikut:

1. **02 — Sebaran harga**: peta interaktif 34 provinsi, pilihan komoditas dan horizon, serta panel harga provinsi.
2. **03 — Harga melewati banyak musim**: jendela peristiwa dan konteks pembacaannya.
3. **04 — Transparansi**: metode eksperimen.
4. **05 — Evaluasi kandidat model**: enam kandidat dengan pilihan komoditas, horizon/periode, dan metrik.
5. **06 — Prediksi langsung dari Joblib**: pilihan komoditas, tombol horizon cepat, dan horizon kustom.
6. **07 — Perbandingan antardaerah**: riwayat bulanan lima komoditas di 34 provinsi.

Ada juga hero pembuka, transisi editorial, penutup, dan footer yang tidak memakai nomor bab.

Peta dan riwayat provinsi menggunakan snapshot lokal, bukan endpoint API dan bukan hasil proyeksi harga tingkat provinsi. Grafik bulanan mengambil observasi terakhir yang tersedia untuk setiap bulan; nilai kosong tidak diinterpolasi.

## Proyeksi dan API

Frontend menggunakan `GET /api/meta` untuk mengisi daftar komoditas, tanggal data terakhir, strategi, dan tingkat interval. Saat formulir dikirim, frontend mengirim `POST /api/predict` dengan `commodity` dan `horizon` (bilangan bulat hari kerja positif).

Pilihan cepatnya adalah 1, 5, dan 20 hari. Input kustom menerima horizon positif tanpa batas produk tetap di backend. Jalur harga dihitung rekursif satu langkah per hari kerja; kalender hanya mengecualikan akhir pekan. Interval empiris nominal 90% tersedia sampai batas kalibrasi artefak, saat ini lima hari. UI menjelaskan bahwa horizon di luar batas tersebut hanya menampilkan jalur titik. Evaluasi historis untuk horizon 1–5 berasal dari holdout strategi Joblib terpilih; metrik horizon 6–365 berasal dari benchmark Recursive LightGBM notebook 06; metrik tidak ditampilkan di atas horizon 365.

## Struktur kode

- `src/App.jsx`: komposisi halaman, navigasi, pemuatan metadata, state form, serta permintaan proyeksi.
- `src/sections/`: bagian hero, temuan, peristiwa, metode, evaluasi, proyeksi, dan penutup.
- `src/components/`: peta, pemilih komoditas, panel proyeksi, grafik harga, dan footer.
- `src/motion/`: timeline GSAP, interaksi scroll, dan animasi grafik per bagian.
- `src/data/`: snapshot peta, riwayat bulanan, bentuk provinsi, dan data kinerja model.
- `src/style.css`: impor Tailwind, token warna/typography, dan aturan komponen khusus.
- `public/assets/`: aset gambar lokal; video hero memakai sumber eksternal dan fallback poster lokal.
- `vite.config.js`: host Vite lokal dan proxy API ke backend.

Teknologi utama: React, Vite, Tailwind CSS, GSAP, dan ScrollTrigger. Sumber dan kontrak API backend dijelaskan di README utama.
