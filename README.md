# Adaptive Conformal Prediction untuk Harga Pangan Indonesia

## Ringkasan

Proyek ini adalah penelitian **AI/ML forecasting harga pangan**. Model memprediksi perubahan harga, sementara metode conformal membentuk rentang kemungkinan hasilnya. Penelitian kemudian menguji apakah rentang tersebut tetap berguna ketika pola harga berubah.

Fokusnya adalah menjawab: **apakah interval prediksi dapat mencakup harga aktual mendekati 90% dari waktu, tanpa menjadi terlalu lebar, termasuk pada periode gejolak?** Peristiwa yang dianalisis meliputi pandemi COVID-19, krisis minyak goreng dan HET, kenaikan BBM, El Niño, serta Ramadan–Idul Fitri.

Ini adalah pipeline eksperimen dan evaluasi historis. Model belum melayani permintaan ramalan masa depan dari website.

## Data

Sumber harga adalah [PIHPS Bank Indonesia](https://www.bi.go.id/hargapangan/), khusus harga harian pasar tradisional. Notebook pengumpulan hanya mengambil lima komoditas yang dipakai model, mulai 2018 sampai tanggal pengumpulan (tahun maksimum 2026 pada konfigurasi sekarang).

Lima komoditas utama:

- Beras Medium I
- Bawang Merah
- Cabai Merah Keriting
- Cabai Rawit Merah
- Minyak Goreng Curah

Data tingkat nasional dipakai untuk training utama. Notebook juga menyiapkan harga tingkat provinsi; analisis robustness memilih DKI Jakarta, Jawa Timur, dan Sumatera Utara.

### Pembersihan data

1. Menghapus baris wilayah `Dum` dan memilih lima komoditas utama.
2. Menandai harga nasional sebagai missing pada hari ketika kurang dari 20 provinsi melaporkan harga.
3. Menandai lonjakan satu titik jika perubahan log lebih dari 0,05 dan harga sebelum/sesudahnya kembali berdekatan. Ini ditujukan untuk kesalahan input terisolasi, bukan perubahan harga yang menetap.
4. Menyusun seri pada kalender Senin–Jumat. Nilai nasional yang hilang di-forward-fill, tetapi setiap nilai imputasi diberi penanda agar tidak ikut training atau evaluasi seolah-olah aktual.
5. Menyimpan seri provinsi dalam format panjang tanpa forward-fill.

Aturan tersebut menentukan seri yang akhirnya dianalisis; hasilnya bukan data mentah tanpa perlakuan. Detail tabel pembersihan dan grafik pemeriksaan tersedia di `outputs/eda/` setelah notebook 02 dijalankan.

## Cara training dan cakupan prediksi

Training memakai **rolling-origin backtest**. Model belajar dari data yang tersedia sebelum tanggal ramalan, membuat prediksi untuk periode berikutnya, lalu dilatih ulang setiap 60 hari kerja menggunakan jendela training yang terus bertambah. Dengan cara ini, harga masa depan tidak dipakai untuk membuat ramalan masa lalu.

Pembagian waktunya:

- Data 2018 menjadi periode awal untuk training.
- Ramalan out-of-sample dimulai pada 2019.
- Residual 2019 menjadi periode kalibrasi tetap untuk Split CP.
- Evaluasi utama dimulai pada 2020 dan berlanjut sampai akhir data yang tersedia.

Pipeline menggunakan fitur return masa lalu (lag 1–10), rata-rata dan volatilitas bergulir 5/20/60 hari, deviasi harga dari rata-rata 20/60 hari, serta fitur kalender seperti hari dalam pekan, bulan, dan posisi Ramadan/Idul Fitri.

### Model prediksi titik

| Model | Peran dan cara kerja |
|---|---|
| Naive | Baseline random walk: prediksi perubahan log harga berikutnya nol. |
| ARIMA | Model time-series; orde dipilih dengan AIC pada periode training awal dan model diperbarui mengikuti jadwal refit. ARIMA juga menyediakan interval model-based sebagai pembanding. |
| LightGBM | Gradient boosting dengan fitur lag, volatilitas, deviasi harga, dan kalender. |
| LightGBM-Bagging | Rata-rata 20 model LightGBM dari bootstrap; residual out-of-bag/leave-one-out disimpan untuk EnbPI. |
| LightGBM-BlockBagging | Bagging dengan blok observasi berurutan untuk mempertahankan struktur time-series; menjadi dasar EnbPI-Block. |
| LSTM (opsional) | Model neural sequence untuk horizon satu hari, dirata-ratakan dari lima seed. Tidak termasuk daftar training default. |

### Horizon

Eksperimen saat ini membandingkan **1, 5, dan 20 hari kerja**. Horizon 5 dan 20 menggunakan target langsung berupa perubahan log harga kumulatif antara titik awal dan titik target; masing-masing dilatih sebagai tugas tersendiri. Jadi model horizon 5 bukan hasil menjumlahkan lima ramalan horizon 1.

Ketiga horizon diproses sekaligus oleh notebook 04. Angka 1/5/20 adalah cakupan eksperimen saat ini, bukan prediksi untuk setiap horizon yang mungkin diminta pengguna.

## Interval dan evaluasi

Target nominal interval adalah **90%** (`alpha = 0,10`). Notebook membentuk interval dari residual out-of-sample menggunakan metode berikut:

| Metode | Ringkasan |
|---|---|
| Gaussian (non-CP) | Pembanding normal dengan simpangan baku residual bergulir. |
| Split CP | Kuantil residual kalibrasi 2019; tidak diperbarui selama periode uji. |
| Rolling CP | Kuantil residual valid dalam jendela bergulir. |
| ACI dan DtACI | Metode online yang menyesuaikan tingkat miscoverage; DtACI menggabungkan beberapa laju adaptasi. |
| EnbPI dan EnbPI-Block | Interval ensemble dari residual LOO bootstrap, termasuk bootstrap blok untuk data berurutan. |
| SPCI | Interval kuantil bersyarat dari pola residual terakhir. |
| ACI-VS dan DtACI-VS | Varian ACI yang menormalkan residual dengan volatilitas EWMA. |

Kinerja dinilai melalui:

- **Coverage:** proporsi aktual yang berada di dalam interval; targetnya 0,90.
- **Lebar interval:** semakin sempit biasanya semakin informatif, selama coverage tetap memadai.
- **Interval score:** menggabungkan lebar dan penalti saat aktual berada di luar interval; lebih rendah lebih baik.
- Uji Kupiec/Christoffersen, perbandingan interval score, bootstrap pada peristiwa, sensitivity, serta analisis provinsi.

Hari yang diimputasi ditandai dan tidak dinilai sebagai observasi aktual. Perbandingan pada periode ekstrem merangkum coverage, lebar, dan interval score di dalam jendela peristiwa yang ditentukan.

### Status hasil yang tersimpan

Berkas di `outputs/` merupakan hasil run terdahulu yang dipertahankan karena terkait langsung dengan training dan evaluasi model. Hasil tersebut belum diperbarui setelah audit memperbaiki pemakaian observasi terimputasi pada analisis eksploratif dan perhitungan persentase coverage bergulir. Karena itu, angka di berkas keluaran saat ini **belum menjadi bukti bahwa versi notebook yang sekarang sudah menghasilkan ulang hasil yang sama**.

Untuk mendapatkan hasil yang sejalan dengan kode terkini, jalankan notebook 01 sampai 05 berurutan. Setelah itu, gunakan `outputs/experiments/point_forecast_metrics_summary.csv` untuk perbandingan akurasi semua model dan horizon, `metrics_overall.csv` untuk metrik interval, `metrics_events.csv` serta `extreme_cases.csv` untuk periode peristiwa, dan berkas di folder `sensitivity/` serta `province/` untuk analisis tambahan.

Model prediksi titik mencakup lima model pada horizon 1 hari dan empat model pada horizon 5 serta 20 hari. LSTM bersifat opsional dan tidak termasuk run default. MAE/RMSE dihitung pada perubahan log harga (bukan rupiah); horizon 5 dan 20 mengukur perubahan kumulatif sampai hari target. Hasil ini adalah backtest historis, bukan prediksi operasional setelah tanggal terakhir data.

## Alur notebook

| Tahap | Tujuan | Keluaran utama |
|---|---|---|
| [`00_installation.ipynb`](00_installation.ipynb) | Memasang dan memeriksa paket pada kernel Python | Environment sesuai `requirements.txt` |
| [`01_collecting_data.ipynb`](01_collecting_data.ipynb) | Mengambil dan memeriksa data PIHPS | `data/raw/` |
| [`02_cleaning.ipynb`](02_cleaning.ipynb) | Membersihkan data, membuat seri nasional/provinsi, dan memeriksa karakteristiknya | `data/processed/`, `outputs/eda/` |
| [`03_training.ipynb`](03_training.ipynb) | Membuat prediksi rolling-origin untuk model dan horizon penelitian | `outputs/forecasts/`, `outputs/forecasts_h5/`, `outputs/forecasts_h20/` |
| [`04_inference.ipynb`](04_inference.ipynb) | Membentuk interval dan metrik untuk horizon 1/5/20 dalam satu Run All | `outputs/experiments/` dan subfolder `h5/`, `h20/` |
| [`05_evaluation.ipynb`](05_evaluation.ipynb) | Mengukur akurasi semua model, menguji interval, sensitivity dan provinsi, membandingkan horizon, serta menganalisis extreme case | `outputs/experiments/` |
| [`06_recursive_horizon.ipynb`](06_recursive_horizon.ipynb) | Membandingkan prediksi berulang, Naive, dan prediksi langsung pada horizon 1–365 | `outputs/experiments/recursive/` |
| [`07_multi_step_intervals.ipynb`](07_multi_step_intervals.ipynb) | Mengkalibrasi serta mengevaluasi interval prediksi berulang | `outputs/experiments/recursive/` |
| [`08_joblib_creation.ipynb`](08_joblib_creation.ipynb) | Membuat dan memvalidasi artefak model aplikasi | `artifacts/` |
| [`09_joblib_evaluation.ipynb`](09_joblib_evaluation.ipynb) | Membandingkan enam kandidat untuk prediksi rekursif dan mengevaluasi pilihan di Joblib | `outputs/experiments/recursive/` |
| [`10_final_joblib.ipynb`](10_final_joblib.ipynb) | Memilih strategi per komoditas, mengecek holdout, dan membangun artefak final | `artifacts/food_price_model.joblib` |

Notebook pendamping [`_shared_helpers.ipynb`](_shared_helpers.ipynb) berisi konfigurasi, fitur, model, dan metode interval yang dipakai bersama. Notebook tersebut diimpor oleh tahap terkait; tidak perlu dijalankan sendiri.

## Menyiapkan dan menjalankan

Gunakan **CPython 3.11**. Dari PowerShell, buka folder utama repo lalu siapkan kernel:

```powershell
py -3.11 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install ipykernel==7.4.0 ipython==9.19.1
python -m ipykernel install --user --name food-prices-py311 --display-name "Python 3.11 (food prices)"
```

Buka notebook dari folder utama repo, pilih kernel **Python 3.11 (food prices)**, lalu jalankan 00 untuk memasang dan memverifikasi semua dependency. Setelah itu jalankan notebook 01 sampai 05 sesuai urutan tabel. Untuk memperbarui eksperimen aplikasi dan model, lanjutkan dengan notebook 06 sampai 08. Pengumpulan data memerlukan internet; training, sensitivity, dan evaluasi provinsi dapat memerlukan waktu cukup lama.

Notebook 03 cukup dijalankan sekali. Notebook 04 menjalankan semua horizon penelitian sekaligus. Notebook 05 memerlukan hasil training dan inference. Notebook ini otomatis menyimpan MAE/RMSE per model dan komoditas ke `outputs/experiments/point_forecast_metrics_by_commodity.csv`, ringkasan per horizon ke `outputs/experiments/point_forecast_metrics_summary.csv`, serta analisis extreme case ke `outputs/experiments/extreme_cases.csv`. Beberapa bagiannya juga melatih ulang model untuk sensitivity dan analisis provinsi.

## Keluaran tambahan dan berkas pendamping

- `data/raw/` dan `data/processed/`: data sumber serta seri hasil pembersihan.
- `outputs/forecasts*/`: ramalan titik dan residual untuk training/evaluasi.
- `outputs/experiments/`: metrik prediksi titik dan interval, uji statistik, evaluasi provinsi, sensitivity, grafik, serta ringkasan extreme case dan horizon.
- `outputs/experiments/baseline_manifest.json`: fingerprint snapshot data, versi paket, serta hash keluaran baseline.
- `outputs/eda/`: grafik dan ringkasan pemeriksaan data.
- `references/VERIFIKASI_TANGGAL.md`: catatan tanggal peristiwa dan Ramadan/Idul Fitri yang digunakan.
- `requirements.txt`: versi dependency Python yang dipatok.

## Batas cakupan yang perlu diketahui

Backtest notebook adalah evaluasi historis. Aplikasi lokal eksperimental tersedia dengan horizon terbatas 1–5 hari kerja; hasilnya bukan jaminan harga dan perlu diperbarui serta dievaluasi ulang sebelum dipakai secara operasional.

## Aplikasi prediksi lokal (eksperimental)

Eksperimen rekursif multi-horizon tersedia di `06_recursive_horizon.ipynb`; evaluasi intervalnya ada di `07_multi_step_intervals.ipynb`; perbandingan kandidat ada di `09_joblib_evaluation.ipynb`; seleksi dan artefak final ada di `10_final_joblib.ipynb`. Jalankan 06–09 berurutan, lalu 10 untuk membuat snapshot Joblib final.

Dengan environment Python 3.11 yang dependensinya sudah terpasang, jalankan dari folder repo:

```powershell
python app.py
```

Buka `http://127.0.0.1:8000`. Aplikasi menerima horizon 1–5 hari kerja, memakai kalender Senin–Jumat tanpa pengecualian hari libur nasional, dan menampilkan interval empiris. Joblib final memilih model berbeda per komoditas. Coverage holdout gabungan mendekati target, tetapi sampel sedikit dan coverage tiap komoditas/horizon tidak selalu mencapai 90%; hasil bukan jaminan harga aktual. Prosedur pembaruan snapshot dan validasi tercatat di [MODEL_MAINTENANCE.md](MODEL_MAINTENANCE.md).
