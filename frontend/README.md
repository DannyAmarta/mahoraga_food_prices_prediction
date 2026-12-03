# Frontend demo — React, Tailwind, GSAP

Frontend baru berdiri di `frontend/` dan tidak mengubah berkas sumber dalam `../DESIGN(DO NOT CHANGE)/`. Aplikasi memakai Vite untuk dev server, Tailwind utility classes pada JSX, dan GSAP/ScrollTrigger untuk timeline serta animasi scroll. Pinned scene menggunakan scrub progresif agar gerak gambar dan teks mengikuti scroll dengan lembut.

## Menjalankan demo

Terminal pertama, dari root repo, jalankan backend model:

```powershell
python app.py
```

Terminal kedua:

```powershell
cd frontend
npm install
npm run dev
```

Buka alamat Vite yang ditampilkan (default `http://127.0.0.1:5173`). Permintaan `/api/*` diteruskan ke backend di `http://127.0.0.1:8000`.

Source frontend dapat dirender tanpa API, tetapi tanggal snapshot, strategi per komoditas, dan hasil proyeksi memerlukan backend beserta dependensinya. Metadata Joblib mengisi pilihan model aktual, level interval nominal, tanggal data, dan status konvergensi ARIMA.

Horizon dapat dimasukkan sebagai bilangan hari kerja positif tanpa batas produk tetap; service memproyeksikan satu langkah per hari sampai tanggal target. Rentang empiris nominal 90% dari artefak hanya tersedia pada horizon 1–5. Setelah itu UI menampilkan jalur titik tanpa menyamarkan rentang yang belum dikalibrasi.

MAE/RMSE untuk horizon 1–5 berasal dari holdout historis strategi Joblib terpilih (13 origin per kombinasi). Untuk horizon 6–365, angka yang tersedia adalah benchmark Recursive LightGBM notebook 06 per komoditas, bukan metrik strategi Joblib terpilih; UI memberi label dan peringatan ini. Di atas horizon 365 belum ada metrik historis sehingga MAE/RMSE tidak ditampilkan. Semua metrik memakai perubahan log kumulatif, bukan rupiah; backtest historis bukan jaminan akurasi prediksi baru.

Notebook 10 memilih strategi per komoditas dari origin development sebelum 1 Januari 2024 dan mengevaluasi pilihan pada holdout terpisah sebelum melatih snapshot Joblib. Aplikasi tidak melatih ulang model saat dibuka. Prediksi menggunakan seri harga nasional, sehingga artefak ini tidak menyediakan prediksi harga per provinsi untuk divisualisasikan sebagai peta.

Video hero memakai file video referensi yang di-host eksternal dan fallback ke gambar poster lokal.

## Susunan

- `src/App.jsx`: struktur halaman dan interaksi form prediksi.
- `src/components/ForecastPanel.jsx`: chart aktual/proyeksi, jalur harga harian, strategi terpilih, dan interval endpoint.
- `src/components/SiteFooter.jsx`: footer.
- `src/motion/usePageMotion.js`: intro timeline, pinned hero exit, pinned image reveal, scroll scrub section, stagger, angka, dan interaksi GSAP.
- `src/style.css`: Tailwind import, token visual, dan beberapa aturan khusus.
- `public/assets/`: salinan aset visual untuk demo; file template asli tidak dimodifikasi.

Chart menempatkan interval empiris pada tanggal target saja. Endpoint model memberikan satu rentang untuk horizon yang dipilih, jadi chart tidak menggambarkan rentang itu seolah berlaku di setiap hari antara origin dan target.
