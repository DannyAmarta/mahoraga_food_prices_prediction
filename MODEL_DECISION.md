# Pemeliharaan model prediksi

## Memperbarui model

1. Jalankan notebook `01_collecting_data.ipynb` untuk memperbarui data PIHPS.
2. Jalankan notebook `02_cleaning.ipynb`, lalu `03_training.ipynb`, `04_inference.ipynb`, dan `05_evaluation.ipynb` berurutan.
3. Jalankan `06_recursive_horizon.ipynb` untuk memperbarui backtest prediksi titik.
4. Jalankan `07_multi_step_intervals.ipynb` untuk mengevaluasi kalibrasi dan interval.
5. Jalankan `09_joblib_evaluation.ipynb` untuk membandingkan enam kandidat satu hari pada origin yang sama dan menulis ramalan per-origin.
6. Tinjau metrik per komoditas, horizon, serta periode di `outputs/experiments/recursive/`. Periksa tanggal data terakhir, jumlah origin, sampel kalibrasi, coverage, lebar interval, konvergensi ARIMA, dan interval score. Jangan memperluas batas horizon hanya dari coverage gabungan.
7. Jalankan `10_final_joblib.ipynb` untuk memilih strategi per komoditas dari split temporal, mengevaluasi holdout, membangun artefak final, mencocokkan prediksi setelah reload, dan mempromosikan berkas aplikasi.
8. Periksa `artifacts/metadata_final.json`, `outputs/experiments/recursive/final_model_holdout_point_metrics.csv`, dan `final_model_holdout_interval_metrics.csv`. Pastikan tanggal data dan strategi sesuai keputusan yang disetujui.
9. Jalankan validasi alur aplikasi sebelum memakai snapshot baru. Simpan salinan artefak lama dengan versi/tanggal agar bisa dipulihkan.

Urutan di atas menjelaskan alur notebook, bukan klaim bahwa setiap notebook tersimpan berhasil Run All. Pada output notebook 06 yang diaudit, sel metrik berjalan tetapi sel grafik terakhir gagal dengan `NameError: name 'plt' is not defined`. Audit dokumentasi ini tidak menjalankan ulang notebook. Sebelum menyatakan pembaruan lengkap, perbaiki/selesaikan error itu dan simpan run serta manifest baru.

`08_joblib_creation.ipynb` membuat artefak LightGBM tunggal untuk pembanding historis. Notebook itu menulis nama artefak yang sama dengan aplikasi dan dapat menimpa model campuran final. Lewati notebook 08 saat pembaruan aplikasi biasa; bila terlanjur menjalankannya setelah notebook 10, jalankan kembali notebook 10.

## Keputusan seleksi dan evaluasi

- Notebook 09 menggunakan enam kandidat pada origin bergulir yang sama, interval 1–5, origin berjarak 60 hari kerja, dan parameter yang telah ditetapkan. Hasilnya adalah evaluasi kandidat, bukan tuning hyperparameter otomatis.
- Notebook 09 memakai ARIMA dengan orde tetap per komoditas (beras `(3,0,3)`, bawang `(2,0,3)`, cabai merah keriting `(3,0,3)`, minyak `(0,0,1)`, cabai rawit `(1,0,1)`). Secara keseluruhan ada 150 fit; 122 konvergen, dan 51 dari 150 baris fit mencatat satu atau lebih warning. Nilai MAE agregat yang didokumentasikan adalah rata-rata sama-bobot ringkasan komoditas, bukan pooled MAE.
- Notebook 10 memakai cutoff `2024-01-01`. Model dipilih per komoditas dari origin sebelum cutoff berdasarkan rata-rata MAE horizon 1–5 dengan bobot sama per horizon; prediksi titik pilihan dinilai pada 13 origin sesudah cutoff. Pada hasil tersimpan ada 17 origin development per komoditas, origin development terakhir 2023-10-30, dan origin holdout pertama 2024-01-22. Pemisahan ini mendukung klaim pemilihan model terpisah dari evaluasi titik untuk jadwal origin yang tersimpan; bukan bukti bahwa semua bentuk tuning bebas dari holdout jika konfigurasi diubah.
- Strategi snapshot saat ini: Naive untuk Beras Medium I; ARIMA untuk Bawang Merah dan Cabai Merah Keriting; LightGBM-BlockBagging untuk Cabai Rawit Merah; LightGBM-Bagging untuk Minyak Goreng Curah.
- Evaluasi interval holdout bersifat prequential. Untuk setiap origin, kode hanya memakai residual dengan target sebelum origin tersebut, tetapi residual dari origin holdout yang lebih awal boleh masuk kalibrasi pada origin berikutnya. Jadi tidak ada residual masa depan untuk ramalan saat ini, namun coverage bukan hasil satu kalibrator beku yang tidak pernah melihat observasi holdout terdahulu.
- Kalibrasi pada artefak final mengambil sampai 250 residual out-of-sample terbaru per komoditas dan horizon, yang target aktualnya tersedia hingga tanggal snapshot; minimal 10 residual diperlukan. Itu kalibrasi snapshot untuk pemakaian setelah tanggal data terakhir.
- Coverage gabungan holdout pada hasil tersimpan: 295/325 (90,8%). Masing-masing pasangan komoditas/horizon hanya memiliki 13 evaluasi; coverage individual berkisar 76,9%–100%. Perlakukan sebagai bukti awal, bukan garansi coverage.
- Tabel MAE holdout dan coverage interval untuk setiap komoditas pada masing-masing h=1, 2, 3, 4, 5 disimpan di bagian “Keputusan strategi aplikasi dan batas evaluasi” pada `README.md`; sumber CSV adalah `final_model_holdout_point_metrics.csv` dan `final_model_holdout_interval_metrics.csv`. MAE pada tabel adalah persentase perubahan log kumulatif, bukan galat rupiah atau persen perubahan harga sederhana. Tiap nilai memakai 13 evaluasi.

Manifest `outputs/experiments/baseline_manifest.json` tertanggal 2 Desember 2026 tidak cocok lagi dengan data dan metrik di workspace. Setelah menjalankan ulang pipeline baseline lengkap 01–05, buat ulang manifest/fingerprint sebelum menyatakan hasil tersebut reproducible. Metadata aplikasi yang tersimpan saat ini menyebut tanggal data 3 Desember 2026; periksa tanggal sebenarnya setiap kali snapshot dibuat.

## Menjalankan aplikasi

Aktifkan environment Python 3.11 repo, lalu jalankan `python app.py` dari folder utama. Secara default server hanya bind ke `127.0.0.1:8000`. Variabel `FOOD_PRICE_ARTIFACT`, `FOOD_PRICE_HOST`, dan `FOOD_PRICE_PORT` dapat dipakai untuk memilih berkas model, host, dan port.

Backend menyediakan `GET /api/meta` dan `POST /api/predict`. Prediksi menerima `commodity` dan integer `horizon`. Aplikasi menolak komoditas yang tidak dikenal serta horizon di luar 1–5 hari kerja.

Tanggal tujuan dihitung dari tanggal data terakhir pada artefak menggunakan hari Senin–Jumat; hari libur nasional tidak dikecualikan. Model tidak dilatih ulang ketika aplikasi dijalankan.

Artefak aplikasi terbaru (`artifacts/food_price_model.joblib`, metadata `artifacts/metadata_final.json`) mendukung horizon integer **1, 2, 3, 4, atau 5 hari kerja**. Horizon 6–365 yang diuji notebook 06 hanya hasil eksperimen dan tidak bisa diminta melalui aplikasi. ARIMA mengeluarkan jalur forecast multi-step secara langsung; Naive meneruskan perubahan nol; LightGBM ensemble mengiterasi prediksi satu langkah dengan riwayat simulasi. Ketiga mekanisme itu memiliki arti komputasi berbeda, tetapi antarmuka tetap hanya menawarkan integer horizon 1–5.

## Perangkat komputasi

Notebook saat ini tidak memiliki sakelar GPU notebook-wide. LightGBM menggunakan konfigurasi CPU, LSTM di notebook 09 menggunakan tensor/model CPU, dan ARIMA dari statsmodels tetap CPU. Jangan menganggap GPU aktif hanya karena mesin memiliki GPU; akselerasi LightGBM/PyTorch memerlukan build/runtime yang sesuai dan perubahan pengaturan perangkat. Hasil GPU juga belum menjadi bagian dari konfigurasi eksperimen yang didokumentasikan.

## Batas penggunaan saat ini

- Kalender hanya melewati Sabtu dan Minggu; hari libur nasional tetap dihitung sebagai hari prediksi.
- Interval berasal dari residual backtest yang saling tumpang tindih. Jumlah sampel dan coverage saat gejolak terbatas; interval empiris 90% bukan jaminan coverage.
- Model menggunakan harga nasional lima komoditas dan belum menyediakan prediksi tingkat provinsi.
- Artefak final adalah snapshot; pembaruan data tidak otomatis memperbarui model atau kuantil interval.
- Jalankan pembaruan dan evaluasi ulang sebelum menggunakan artefak untuk periode data baru.
