# Pemeliharaan model prediksi

## Memperbarui model

1. Jalankan notebook `01_collecting_data.ipynb` untuk memperbarui data PIHPS.
2. Jalankan notebook `02_cleaning.ipynb`, lalu `03_training.ipynb`, `04_inference.ipynb`, dan `05_evaluation.ipynb` berurutan.
3. Jalankan `06_recursive_horizon.ipynb` untuk memperbarui backtest prediksi titik.
4. Jalankan `07_multi_step_intervals.ipynb` untuk mengevaluasi kalibrasi dan interval.
5. Jalankan `09_joblib_evaluation.ipynb` untuk membandingkan kandidat satu hari berulang pada origin yang sama.
7. Tinjau metrik per komoditas, horizon, serta periode gejolak di `outputs/experiments/recursive/`. Periksa tanggal data terakhir, jumlah origin, sampel kalibrasi, coverage, lebar interval, konvergensi ARIMA, dan interval score. Jangan memperluas batas horizon hanya dari coverage gabungan.
8. Jalankan `10_final_joblib.ipynb` untuk memilih strategi per komoditas dari split temporal, memvalidasi holdout, membangun artefak final, dan mencocokkan prediksi setelah reload.
9. Jalankan validasi alur aplikasi sebelum mengganti artefak yang sedang dipakai. Simpan salinan artefak lama dengan versi/tanggal agar bisa dipulihkan.

## Menjalankan aplikasi

Aktifkan environment Python 3.11 repo, lalu jalankan `python app.py` dari folder utama. Secara default server hanya bind ke `127.0.0.1:8000`. Variabel `FOOD_PRICE_ARTIFACT`, `FOOD_PRICE_HOST`, dan `FOOD_PRICE_PORT` dapat dipakai untuk memilih berkas model, host, dan port.

Backend menyediakan `GET /api/meta` dan `POST /api/predict`. Prediksi menerima `commodity` dan integer `horizon`. Aplikasi menolak komoditas yang tidak dikenal serta horizon di luar 1–5 hari kerja.

## Batas penggunaan saat ini

- Kalender hanya melewati Sabtu dan Minggu; hari libur nasional tetap dihitung sebagai hari prediksi.
- Interval berasal dari residual backtest yang saling tumpang tindih. Jumlah sampel dan coverage saat gejolak terbatas; interval empiris 90% bukan jaminan coverage.
- Model menggunakan harga nasional lima komoditas dan belum menyediakan prediksi tingkat provinsi.
- Jalankan pembaruan dan evaluasi ulang sebelum menggunakan artefak untuk periode data baru.
