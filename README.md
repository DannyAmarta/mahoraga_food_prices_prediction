# Adaptive Conformal Prediction untuk Harga Pangan Indonesia

## Ringkasan

Proyek ini adalah penelitian **AI/ML forecasting harga pangan**. Model memprediksi perubahan harga, sementara metode conformal membentuk rentang kemungkinan hasilnya. Penelitian kemudian menguji apakah rentang tersebut tetap berguna ketika pola harga berubah.

Fokusnya adalah menjawab: **apakah interval prediksi dapat mencakup harga aktual mendekati 90% dari waktu, tanpa menjadi terlalu lebar, termasuk pada periode gejolak?** Peristiwa yang dianalisis meliputi pandemi COVID-19, krisis minyak goreng dan HET, kenaikan BBM, El Niño, serta Ramadan–Idul Fitri.

Repo berisi pipeline eksperimen historis dan aplikasi web lokal eksperimental untuk meminta ramalan masa depan. Aplikasi belum di-deploy sebagai layanan publik atau operasional.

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

### Hasil model dari notebook riset (03–05)

Angka berikut berasal dari CSV hasil yang tersimpan. MAE dinyatakan sebagai persen perubahan log kumulatif, bukan persen perubahan harga biasa dan bukan rupiah. Nilai MAE agregat adalah **rata-rata sama bobot dari lima MAE per komoditas**, bukan MAE yang dihitung dengan menggabungkan semua observasi; `n` hanya jumlah target valid dari lima komoditas.

| Horizon langsung | Model dengan MAE rata-rata per komoditas terendah | MAE rata-rata per komoditas | Target valid (jumlah) |
|---:|---|---:|---:|
| 1 hari | LightGBM-Bagging | 0,670% | 8.597 |
| 5 hari | LightGBM-Bagging | 2,848% | 8.229 |
| 20 hari | Naive | 9,165% | 8.201 |

Pemenang per komoditas pada tabel point-forecast:

| Komoditas | h=1 (model; MAE) | h=5 (model; MAE) | h=20 (model; MAE) |
|---|---|---|---|
| Beras Medium I | Naive; 0,099% | Naive; 0,221% | Naive; 0,658% |
| Bawang Merah | LightGBM-Bagging; 0,468% | LightGBM-Bagging; 2,140% | LightGBM-BlockBagging; 9,214% |
| Cabai Merah Keriting | LightGBM-Bagging; 1,216% | LightGBM-Bagging; 5,202% | Naive; 13,801% |
| Cabai Rawit Merah | LightGBM-Bagging; 1,342% | LightGBM-Bagging; 6,128% | Naive; 19,758% |
| Minyak Goreng Curah | Naive; 0,172% | LightGBM-Bagging; 0,523% | Naive; 1,830% |

Pada perbandingan interval notebook 04–05, metode dengan interval score terendah di hasil tersimpan adalah SPCI pada h=1 (coverage 89,9%; score 5,193%), Rolling CP pada h=5 (89,9%; 17,364%), dan Gaussian non-CP pada h=20 (86,1%; 58,096%). Itu ringkasan deskriptif hasil evaluasi, bukan pemilihan metode interval untuk aplikasi. Coverage h=20 berada di bawah target 90%.

### Hasil prediksi rekursif (06–07)

Notebook 06 mengulang model satu hari sampai h=365. Perbandingan berikut menunjukkan MAE recursive LightGBM dan baseline Naive pada beberapa titik horizon; MAE dalam persen perubahan log kumulatif. Angka ini adalah rata-rata MAE tiap komoditas, bukan pooled MAE.

| Horizon | Recursive LightGBM | Naive | Pemenang |
|---:|---:|---:|---|
| 1 | 0,814% | 0,923% | Recursive |
| 5 | 3,316% | 3,778% | Recursive |
| 20 | 11,383% | 8,731% | Naive |
| 60 | 24,202% | 14,014% | Naive |
| 365 | 112,269% | 19,705% | Naive |

Error recursive membesar tajam pada horizon panjang; rentang 1–365 ini adalah cakupan eksperimen notebook 06, bukan rentang aplikasi.

Catatan eksekusi: output tersimpan mencakup metrik sebelum sel grafik terakhir, tetapi sel grafik tersebut berhenti dengan `NameError: name 'plt' is not defined`. Karena itu, notebook 06 yang tersimpan **tidak menyelesaikan Run All tanpa error**; angka di atas adalah output yang tersimpan sebelum error tersebut, bukan hasil verifikasi run ulang dari awal.

Notebook 07 menguji interval dari residual rekursif yang kausal terhadap origin. Ringkasan hasil tersimpan:

| Horizon | Coverage | Lebar rata-rata (% harga) | Evaluasi |
|---:|---:|---:|---:|
| 1 | 89,2% | 3,9% | 65 |
| 5 | 89,1% | 21,1% | 54 |
| 20 | 96,4% | 95,7% | 55 |
| 365 | 94,3% | 399.001% | 35 |

Lebar interval pada horizon jauh membuat coverage yang tinggi kurang informatif. Jumlah contoh per horizon terbatas dan interval antar-origin saling berkaitan.

### Perbandingan kandidat aplikasi (09)

Notebook 09 membandingkan Naive, ARIMA, LightGBM, LightGBM-Bagging, LightGBM-BlockBagging, dan LSTM untuk prediksi rekursif h=1–5. Rata-rata MAE tersimpan di seluruh horizon, dihitung dengan bobot sama antar-komoditas dan bukan dengan menggabungkan semua baris target:

| Kandidat | Rata-rata MAE h=1–5 |
|---|---:|
| ARIMA | 1,529% |
| LSTM (1 seed; eksploratif) | 1,601% |
| LightGBM-BlockBagging | 1,603% |
| LightGBM-Bagging | 1,642% |
| LightGBM | 1,697% |
| Naive | 1,987% |

ARIMA memiliki MAE rata-rata terendah tetapi hanya konvergen pada 122 dari 150 fit; 51 dari 150 baris fit memiliki satu atau lebih warning. Notebook 09 memakai orde ARIMA tetap per komoditas: Beras `(3,0,3)`, Bawang `(2,0,3)`, Cabai Merah Keriting `(3,0,3)`, Minyak `(0,0,1)`, dan Cabai Rawit `(1,0,1)`. Karena performa berbeda per komoditas dan ada isu konvergensi, notebook 10 memilih model per komoditas pada development. Bagging memakai 10 anggota; LSTM memakai satu seed, sehingga tidak setara dengan eksperimen LSTM lima-seed notebook 03.

### Status hasil yang tersimpan

Data terproses dan keluaran riset yang tersimpan berubah pada run terbaru. `outputs/experiments/baseline_manifest.json` masih merekam snapshot 2 Desember 2026; hash di dalamnya tidak lagi cocok dengan data dan metrik yang sekarang berada di repo. Karena itu, manifest tersebut **bukan provenance yang valid untuk berkas keluaran terkini**. Buat ulang manifest setelah run baseline lengkap sebelum menggunakannya untuk audit reproduksibilitas.

Snapshot aplikasi terbaru dijelaskan oleh `backend/artifacts/metadata_final.json` (data terakhir 3 Desember 2026, horizon maksimum 5 hari kerja). Angka holdout aplikasi ada di `outputs/experiments/recursive/final_model_holdout_point_metrics.csv` dan `final_model_holdout_interval_metrics.csv`. Berkas ini berasal dari hasil tersimpan; tanpa log eksekusi lengkap dan manifest yang cocok, jangan menganggapnya bukti bahwa semua notebook 00–10 baru saja dijalankan dari awal dengan kode yang sama.

Untuk membangun ulang baseline riset, jalankan notebook 01–05 berurutan. Hasil utama berada di `outputs/experiments/point_forecast_metrics_summary.csv`, `metrics_overall.csv`, `metrics_events.csv`, `extreme_cases.csv`, serta folder `sensitivity/` dan `province/`.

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
| [`06_recursive_horizon.ipynb`](06_recursive_horizon.ipynb) | Membandingkan prediksi berulang, Naive, dan prediksi langsung pada horizon 1–365; sel grafik mengimpor `matplotlib.pyplot` secara mandiri | `outputs/experiments/recursive/` |
| [`07_multi_step_intervals.ipynb`](07_multi_step_intervals.ipynb) | Mengkalibrasi serta mengevaluasi interval prediksi berulang | `outputs/experiments/recursive/` |
| [`08_joblib_creation.ipynb`](08_joblib_creation.ipynb) | Membuat artefak awal LightGBM tunggal sebagai pembanding; bukan artefak final | `artifacts/food_price_model_comparison.joblib` |
| [`09_joblib_evaluation.ipynb`](09_joblib_evaluation.ipynb) | Membandingkan enam kandidat dengan rolling-origin untuk horizon 1–5 dan menyimpan hasil per-origin | `outputs/experiments/recursive/` |
| [`10_final_joblib.ipynb`](10_final_joblib.ipynb) | Memilih model per komoditas dari development, mengevaluasi holdout, lalu membangun dan memvalidasi artefak final serta menyinkronkan berkas runtime | `backend/artifacts/food_price_model_final.joblib`, `backend/artifacts/metadata_final.json` |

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

Buka notebook dari folder utama repo, pilih kernel **Python 3.11 (food prices)**, lalu jalankan 00 untuk memasang dan memverifikasi semua dependency. Setelah itu jalankan notebook 01 sampai 05 sesuai urutan tabel. Untuk memperbarui eksperimen aplikasi, jalankan 06, 07, dan 09, lalu 10. Notebook 08 hanya untuk artefak pembanding lama; jika dijalankan setelah 10, jalankan kembali 10 untuk memulihkan artefak final aplikasi. Pengumpulan data memerlukan internet; training, sensitivity, dan evaluasi provinsi dapat memerlukan waktu cukup lama.

Notebook 03 cukup dijalankan sekali. Notebook 04 menjalankan semua horizon penelitian sekaligus. Notebook 05 memerlukan hasil training dan inference. Notebook ini otomatis menyimpan MAE/RMSE per model dan komoditas ke `outputs/experiments/point_forecast_metrics_by_commodity.csv`, ringkasan per horizon ke `outputs/experiments/point_forecast_metrics_summary.csv`, serta analisis extreme case ke `outputs/experiments/extreme_cases.csv`. Beberapa bagiannya juga melatih ulang model untuk sensitivity dan analisis provinsi.

## Keluaran tambahan dan berkas pendamping

- `data/raw/` dan `data/processed/`: data sumber serta seri hasil pembersihan.
- `outputs/forecasts*/`: ramalan titik dan residual untuk training/evaluasi.
- `outputs/experiments/`: metrik prediksi titik dan interval, uji statistik, evaluasi provinsi, sensitivity, grafik, serta ringkasan extreme case dan horizon.
- `outputs/experiments/baseline_manifest.json`: fingerprint baseline 2 Desember 2026; hash-nya sudah tidak cocok dengan data dan metrik workspace terkini, jadi buat ulang setelah run baseline lengkap.
- `outputs/eda/`: grafik dan ringkasan pemeriksaan data.
- `references/VERIFIKASI_TANGGAL.md`: catatan tanggal peristiwa dan Ramadan/Idul Fitri yang digunakan.
- `requirements.txt`: versi dependency Python yang dipatok.

## Batas cakupan yang perlu diketahui

Backtest notebook adalah evaluasi historis. Aplikasi lokal eksperimental tersedia dengan horizon terbatas 1–5 hari kerja; hasilnya bukan jaminan harga dan perlu diperbarui serta dievaluasi ulang sebelum dipakai secara operasional.

## Keputusan strategi aplikasi dan batas evaluasi

Notebook 09 membandingkan enam kandidat pada origin bergulir yang sama, dengan setelan kandidat yang ditetapkan. Notebook 10 memilih satu model per komoditas dari origin sebelum 1 Januari 2024 menggunakan rata-rata MAE horizon 1–5, lalu melaporkan prediksi titik pada 13 origin sesudah cutoff. Model terpilih di snapshot 3 Desember 2026:

| Komoditas | Model |
|---|---|
| Beras Medium I | Naive |
| Bawang Merah | ARIMA |
| Cabai Merah Keriting | ARIMA |
| Cabai Rawit Merah | LightGBM-BlockBagging |
| Minyak Goreng Curah | LightGBM-Bagging |

Notebook 10 menggunakan cutoff `2024-01-01`: pilihan model dihitung dari origin development sebelum cutoff; metrik titik dilaporkan pada origin holdout setelah cutoff. Pada jadwal tersimpan ada 17 origin development dan 13 origin holdout untuk setiap komoditas; origin development terakhir 2023-10-30 dan holdout pertama 2024-01-22. Tidak ada target development yang melintasi cutoff pada jadwal tersimpan. Ini pemisahan temporal untuk **pemilihan model dan evaluasi titik**. Hyperparameter kandidat tidak dituning berdasarkan holdout; notebook 09 memakai setelan kandidat yang ditetapkan.

Pilihan model dihitung dari development dengan rata-rata MAE lima horizon (bobot sama antar-horizon). Nilai MAE development terpilih: Beras–Naive 0,113%; Bawang–ARIMA 0,849%; Cabai Merah Keriting–ARIMA 2,891%; Cabai Rawit–BlockBagging 2,146%; Minyak–Bagging 0,340%. Snapshot final yang disimpan kemudian dilatih ulang memakai seluruh data valid hingga 3 Desember 2026. Jadi evaluasi holdout adalah evaluasi historis strategi pada periode saat itu; model deployment yang kini ada telah menggunakan data sampai snapshot tersebut.

MAE holdout Joblib per horizon (persen perubahan log kumulatif; `n=13` untuk setiap sel):

| Komoditas (model terpilih) | h=1 | h=2 | h=3 | h=4 | h=5 | Rata-rata MAE h=1–5 |
|---|---:|---:|---:|---:|---:|---:|
| Beras Medium I (Naive) | 0,096% | 0,147% | 0,223% | 0,096% | 0,149% | 0,142% |
| Bawang Merah (ARIMA) | 1,865% | 2,298% | 2,583% | 3,098% | 4,370% | 2,843% |
| Cabai Merah Keriting (ARIMA) | 0,857% | 1,988% | 2,243% | 3,955% | 6,311% | 3,071% |
| Cabai Rawit Merah (BlockBagging) | 1,450% | 1,694% | 1,576% | 2,597% | 4,359% | 2,335% |
| Minyak Goreng Curah (Bagging) | 0,126% | 0,303% | 0,311% | 0,229% | 0,297% | 0,253% |

Coverage interval holdout per horizon (13 evaluasi per sel):

| Komoditas (model terpilih) | h=1 | h=2 | h=3 | h=4 | h=5 |
|---|---:|---:|---:|---:|---:|
| Beras Medium I (Naive) | 100,0% | 92,3% | 84,6% | 92,3% | 92,3% |
| Bawang Merah (ARIMA) | 84,6% | 84,6% | 84,6% | 84,6% | 84,6% |
| Cabai Merah Keriting (ARIMA) | 100,0% | 92,3% | 84,6% | 84,6% | 92,3% |
| Cabai Rawit Merah (BlockBagging) | 76,9% | 100,0% | 92,3% | 76,9% | 92,3% |
| Minyak Goreng Curah (Bagging) | 100,0% | 92,3% | 100,0% | 100,0% | 100,0% |

Secara gabungan terdapat 295 dari 325 interval yang mencakup aktual (90,8%); agregasi itu tidak berarti setiap kelompok mencapai 90%. Untuk interval holdout, residual hanya dipakai setelah targetnya terjadi sebelum origin ramalan. Kalibrasi diperbarui secara bergulir dan dapat memakai residual dari origin holdout yang lebih awal; jadi ini evaluasi **prequential**, bukan pengujian interval dengan kalibrator beku yang seluruhnya terpisah dari holdout. Angka ini pemeriksaan awal, bukan jaminan coverage masa depan.

Parameter LightGBM dan LSTM saat ini berjalan dengan konfigurasi CPU. ARIMA juga tetap CPU. Belum ada sakelar GPU notebook yang dikonfigurasi atau divalidasi.

## Aplikasi web lokal (eksperimental)

Aplikasi terdiri dari frontend React/Vite di `frontend/` dan satu backend FastAPI kanonis di `backend/`. `app.py` dan `food_price_service.py` di root hanya menjadi entrypoint/compatibility wrapper untuk menjalankan backend dan menjaga import notebook tetap berfungsi. Backend menyajikan metadata dan inferensi dari artefak final di `backend/artifacts/food_price_model_final.joblib`. Aplikasi tidak melatih ulang model ketika dibuka dan belum ditujukan sebagai layanan publik atau operasional.

### Isi frontend

Bagian bernomor di antarmuka mengikuti urutan riset:

1. **02 — Peta harga** (`#hasil-horizon`) — peta interaktif 34 provinsi, pilihan komoditas, jangka proyeksi untuk evaluasi, dan panel harga provinsi.
2. **03 — Konteks harga** — jendela pandemi, krisis minyak goreng/HET, perubahan BBM, El Niño, dan Ramadan–Lebaran, beserta cara membaca analisisnya.
3. **04 — Cara kerja model** — penjelasan alur eksperimen dan metode interval.
4. **05 — Kinerja model** (`#cakupan`) — grafik enam kandidat model, dapat difilter menurut komoditas, jangka proyeksi atau periode, dan metrik yang tersedia.
5. **06 — Proyeksi harga** (`#joblib`) — pilih komoditas dan jangka proyeksi dalam hari kerja, lalu lihat harga sasaran, jalur proyeksi, interval jika tersedia, dan metrik historis.
6. **07 — Riwayat provinsi** (`#riwayat`) — pilih salah satu dari lima komoditas untuk membandingkan seri bulanan pada 34 provinsi.

Halaman juga memuat hero pembuka, transisi editorial antarbab, penutup, dan footer; elemen-elemen itu tidak memakai nomor bab.

Peta dan grafik perbandingan provinsi adalah visualisasi data historis, bukan prediksi harga provinsi. Peta memakai snapshot harga provinsi yang disimpan di `frontend/src/data/`; grafik riwayat memakai agregasi bulanan dari data provinsi. Titik bulanan menggunakan observasi terakhir yang tersedia pada bulan itu dan nilai yang kosong tidak diinterpolasi.

### Menjalankan aplikasi

Gunakan CPython 3.11 untuk backend. Siapkan environment dan pasang dependency Python sesuai bagian [Menyiapkan dan menjalankan](#menyiapkan-dan-menjalankan), kemudian di terminal pertama dari root repo jalankan:

```powershell
python app.py
```

Di terminal kedua, jalankan frontend:

```powershell
cd frontend
npm ci
npm run dev
```

Buka `http://127.0.0.1:5173`. Server Vite meneruskan permintaan `/api/*` ke backend `http://127.0.0.1:8000`. Perintah `npm run build` membuat hasil build produksi di `frontend/dist`, sedangkan `npm run preview` menyajikan build tersebut untuk pratinjau lokal.

### Deploy frontend ke Vercel

Saat mengimpor repo, pilih `frontend/` sebagai **Root Directory**. Vercel akan membangun Vite dengan `npm ci` dan `npm run build`, lalu menerbitkan `dist/`. Untuk mengaktifkan metadata dan proyeksi, deploy backend FastAPI secara terpisah dan atur `VITE_API_BASE_URL` di environment Vercel ke origin API HTTPS. Backend tersebut perlu mengizinkan domain frontend melalui CORS. Langkah lengkap dan perilaku tanpa backend ada di [`frontend/README.md`](frontend/README.md#deploy-ke-vercel).

### Deploy backend ke Vercel

Backend siap deploy mandiri dari `backend/`. Buat project Vercel terpisah dari repo yang sama, pilih `backend/` sebagai **Root Directory**, lalu deploy dengan preset Container. `backend/Dockerfile.vercel` memasang GNU OpenMP runtime untuk LightGBM dan mengemas artefak final, helper, serta berkas evaluasi yang dibutuhkan API.

Setelah domain frontend tersedia, tambahkan `FOOD_PRICE_CORS_ORIGINS` di **Project Settings → Environment Variables** pada project backend. Isinya origin frontend, tanpa path, misalnya `https://mahoraga.example` (pisahkan beberapa origin dengan koma). Pada project frontend, set `VITE_API_BASE_URL` ke origin backend HTTPS tanpa garis miring di akhir, lalu buat deployment baru. Backend memakai `backend/artifacts/food_price_model_final.joblib` secara default; `FOOD_PRICE_ARTIFACT` hanya diperlukan bila ingin memilih path artefak lain.

Frontend menggunakan React, Vite, Tailwind CSS, GSAP, dan ScrollTrigger. Komponen halaman berada di `frontend/src/sections/` dan `frontend/src/components/`, animasi per bagian berada di `frontend/src/motion/`, visualisasi dan snapshot JSON lokal berada di `frontend/src/components/` dan `frontend/src/data/`, serta token/gaya khusus berada di `frontend/src/style.css`. Aset gambar lokal tersimpan di `frontend/public/assets/`; video hero menggunakan sumber eksternal dengan poster lokal sebagai fallback.

### Integrasi API dan batas proyeksi

- `GET /health` memeriksa proses backend.
- `GET /api/meta` memuat daftar komoditas, tanggal data terakhir, kalender, strategi terpilih per komoditas, dan batas horizon interval yang tersedia.
- `POST /api/predict` menerima JSON seperti `{"commodity":"com_1","horizon":5}`. `horizon` adalah bilangan bulat hari kerja positif.

Frontend menyediakan pilihan cepat 1, 5, dan 20 hari serta input horizon kustom. Backend menghitung jalur satu langkah per hari kerja dan tidak menerapkan batas horizon produk tetap; tanggal mengikuti kalender Senin–Jumat tanpa mengecualikan hari libur nasional. Interval empiris 90% dari artefak hanya tersedia sampai horizon kalibrasi yang dikirim oleh `/api/meta` (saat ini horizon 1–5); di luar itu UI menampilkan jalur titik dan memberi keterangan bahwa interval tidak tersedia. Evaluasi historis untuk horizon 1–5 berasal dari holdout strategi Joblib terpilih, sementara metrik horizon 6–365 berasal dari benchmark Recursive LightGBM notebook 06 dan bukan strategi yang menghasilkan proyeksi itu. Di atas 365 hari, metrik historis tidak ditampilkan.

Backend lokal maupun deployment memakai implementasi dan artefak yang sama di `backend/`; lokasi artefak dapat diganti dengan `FOOD_PRICE_ARTIFACT`. Host dan port lokal dapat diatur dengan `FOOD_PRICE_HOST` dan `FOOD_PRICE_PORT` (default `127.0.0.1:8000`). Artefak pembanding dari notebook 08 disimpan sebagai `artifacts/food_price_model_comparison.joblib` dan tidak dipakai oleh aplikasi. Notebook 10 menghasilkan artefak runtime kanonis dan menyinkronkan helper serta CSV evaluasi ke `backend/`.

## Lisensi

Kode dan dokumentasi asli proyek ini dilisensikan di bawah MIT; lihat [LICENSE](LICENSE). Lisensi ini tidak memberikan hak atas data PIHPS, aset media seperti `frontend/public/assets/Mahoraga.webp`, atau dependency pihak ketiga. Lihat [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) dan ketentuan pemilik sumber masing-masing.
