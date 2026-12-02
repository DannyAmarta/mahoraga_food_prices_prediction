# Adaptive Conformal Prediction untuk Harga Pangan Indonesia

## Ringkasan

Proyek ini adalah penelitian **AI/ML forecasting harga pangan**. Model memprediksi perubahan harga, sementara metode conformal membentuk rentang kemungkinan hasilnya. Penelitian kemudian menguji apakah rentang tersebut tetap berguna ketika pola harga berubah.

Fokusnya adalah menjawab: **apakah interval prediksi dapat mencakup harga aktual mendekati 90% dari waktu, tanpa menjadi terlalu lebar, termasuk pada periode gejolak?** Peristiwa yang dianalisis meliputi pandemi COVID-19, krisis minyak goreng dan HET, kenaikan BBM, El Niño, serta Ramadan–Idul Fitri.

Ini adalah pipeline eksperimen dan evaluasi historis. Model belum melayani permintaan ramalan masa depan dari website.

## Data

Sumber harga adalah [PIHPS Bank Indonesia](https://www.bi.go.id/hargapangan/), khusus harga harian pasar tradisional. Notebook pengumpulan mengambil data mulai 2018; batas atasnya mengikuti tanggal saat data dikumpulkan, dengan tahun maksimum 2026 pada konfigurasi sekarang.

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

### Ringkasan hasil keluaran saat ini

Ringkasan ini dihitung dari CSV yang saat ini tersedia di `outputs/`. Skor prediksi titik menggunakan observasi `valid` dan dirata-ratakan dengan bobot sama untuk lima komoditas. Target model adalah perubahan log harga, sehingga angka MAE/RMSE di bawah **bukan rupiah**. Horizon 5 dan 20 mengukur perubahan kumulatif sampai hari target.

| Horizon | Model dengan MAE/RMSE terendah pada run ini | MAE | RMSE |
|---|---|---:|---:|
| 1 hari | LightGBM-Bagging | 0,006829 | 0,011170 |
| 5 hari | LightGBM-Bagging | 0,028990 | 0,039095 |
| 20 hari | Naive | 0,091531 | 0,117545 |

Run default berisi lima model pada horizon 1 hari (Naive, ARIMA, LightGBM, LightGBM-Bagging, dan LightGBM-BlockBagging), serta empat model pada horizon 5 dan 20 hari (tanpa ARIMA). LSTM bersifat opsional dan tidak tercakup dalam hasil default di atas. Karena itu, hasil ini bukan perbandingan enam model yang semuanya dijalankan pada seluruh horizon.

Untuk melihat trade-off interval, tabel berikut merangkum LightGBM-Bagging. Coverage target adalah 90%; interval score lebih rendah biasanya lebih baik, tetapi harus dibaca bersama coverage dan kestabilan coverage lokal.

| Horizon | Metode | Coverage | Interval score | Hari dengan rolling coverage <80% |
|---|---|---:|---:|---:|
| 1 hari | DtACI | 90,1% | 5,249 | 1,5% |
| 5 hari | Rolling CP | 89,9% | 17,368 | 12,9% |
| 20 hari | ACI | 90,3% | 63,521 | 19,1% |

Angka tersebut menunjukkan tidak ada satu metode interval yang unggul di semua horizon. Pada 1 hari, SPCI memiliki interval score rata-rata terendah (5,194), tetapi coverage rolling lokalnya lebih tidak stabil daripada DtACI. Pada 5 hari, Rolling CP memiliki interval score terendah dari metode yang dibandingkan, sementara periode dengan coverage lokal rendah masih cukup sering terjadi. Pada 20 hari, ACI paling dekat dengan target coverage di antara metode yang dirangkum, tetapi coverage lokal tetap melemah. Interval yang lebih sempit atau interval score lebih rendah saja tidak cukup untuk memilih metode jika coverage-nya jauh dari target.

Uji Diebold–Mariano yang tersimpan membandingkan interval score metode lain dengan DtACI untuk LightGBM-Bagging pada horizon 1 hari. Setelah koreksi Holm, tidak ada metode conformal pembanding yang berbeda signifikan dari DtACI pada lima komoditas tersebut. Hasil ini berarti run ini belum memberi bukti statistik kuat bahwa satu metode conformal mengalahkan DtACI; hasilnya tidak membuktikan bahwa semua metode setara.

Pada evaluasi periode ekstrem, krisis minyak goreng dan HET menjadi salah satu periode yang sulit. Contohnya, pada horizon 20 hari, coverage DtACI untuk Minyak Goreng Curah pada periode tersebut tercatat 61,5%. Jadi coverage rata-rata seluruh periode tidak menjamin interval tetap mencakup aktual saat terjadi gejolak.

Nilai ringkasan di atas terikat pada berkas hasil yang tersedia saat README ini diperbarui. Jika data, konfigurasi, atau hasil notebook dibuat ulang, baca kembali `outputs/forecasts*/` dan `outputs/experiments/` sebelum menganggap angka di README tetap berlaku. Hasil inference dan evaluation saat ini berasal dari backtest historis; hasil tersebut belum merupakan prediksi operasional untuk tanggal setelah data terakhir.

## Alur notebook

| Tahap | Tujuan | Keluaran utama |
|---|---|---|
| [`00_installation.ipynb`](00_installation.ipynb) | Memasang dan memeriksa paket pada kernel Python | Environment sesuai `requirements.txt` |
| [`01_collecting_data.ipynb`](01_collecting_data.ipynb) | Mengambil dan memeriksa data PIHPS | `data/raw/` |
| [`02_cleaning.ipynb`](02_cleaning.ipynb) | Membersihkan data, membuat seri nasional/provinsi, dan memeriksa karakteristiknya | `data/processed/`, `outputs/eda/` |
| [`03_training.ipynb`](03_training.ipynb) | Membuat prediksi rolling-origin untuk model dan horizon penelitian | `outputs/forecasts/`, `outputs/forecasts_h5/`, `outputs/forecasts_h20/` |
| [`04_inference.ipynb`](04_inference.ipynb) | Membentuk interval dan metrik untuk horizon 1/5/20 dalam satu Run All | `outputs/experiments/` dan subfolder `h5/`, `h20/` |
| [`05_evaluation.ipynb`](05_evaluation.ipynb) | Mengukur akurasi semua model, menguji interval, sensitivity dan provinsi, membandingkan horizon, serta menganalisis extreme case | `outputs/experiments/`, `outputs/figures/`, `outputs/tables/table_data.json` |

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

Buka notebook dari folder utama repo, pilih kernel **Python 3.11 (food prices)**, lalu jalankan 00 untuk memasang dan memverifikasi semua dependency. Setelah itu jalankan notebook 01 sampai 05 sesuai urutan tabel. Pengumpulan data memerlukan internet; training, sensitivity, dan evaluasi provinsi dapat memerlukan waktu cukup lama.

Notebook 03 cukup dijalankan sekali. Notebook 04 menjalankan semua horizon penelitian sekaligus. Notebook 05 memerlukan hasil training dan inference. Notebook ini otomatis menyimpan MAE/RMSE per model dan komoditas ke `outputs/experiments/point_forecast_metrics_by_commodity.csv`, ringkasan per horizon ke `outputs/experiments/point_forecast_metrics_summary.csv`, serta analisis extreme case ke `outputs/experiments/extreme_cases.csv`. Beberapa bagiannya juga melatih ulang model untuk sensitivity dan analisis provinsi.

## Keluaran tambahan dan berkas pendamping

- `data/raw/` dan `data/processed/`: data sumber serta seri hasil pembersihan.
- `outputs/forecasts*/`: ramalan titik dan residual untuk training/evaluasi.
- `outputs/experiments/`: metrik prediksi titik dan interval, uji, hasil provinsi, serta ringkasan extreme case.
- `outputs/eda/` dan `outputs/figures/`: grafik pemeriksaan dan grafik naskah.
- `outputs/tables/table_data.json`: data tabel yang disiapkan notebook 05.
- `references/VERIFIKASI_TANGGAL.md`: catatan tanggal peristiwa dan Ramadan/Idul Fitri yang digunakan.
- `requirements.txt`: versi dependency Python yang dipatok.
- `scripts/tables/`: generator dokumen Word; JavaScript ini bukan website.

Pembuatan DOCX bersifat opsional dan memerlukan Node.js. Setelah notebook 05 menghasilkan data tabel, jalankan dari folder utama:

```powershell
npm ci --prefix scripts/tables
npm run build --prefix scripts/tables
```

Dokumen dibuat di `outputs/tables/manuscript_tables.docx`.

## Batas cakupan yang perlu diketahui

Hasil notebook adalah backtest historis, bukan ramalan operasional setelah tanggal terakhir data. Model sekarang diteliti untuk horizon 1, 5, dan 20 hari kerja; website dengan input horizon bebas atau tanggal tujuan belum dibuat. Untuk tujuan aplikasi, strategi ramalan multi-langkah dan interval ketidakpastiannya perlu diuji sebelum model disimpan dan disajikan ke pengguna.
