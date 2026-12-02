# Adaptive Conformal Prediction untuk Harga Pangan Indonesia

Proyek ini dijalankan sebagai enam notebook tahap kerja. Fungsi bersama disimpan satu kali di [`_shared_helpers.ipynb`](_shared_helpers.ipynb); notebook bernomor mengimpor fungsi yang diperlukan dari sana. Notebook pendamping tidak perlu dijalankan manual. Berkas `_shared_helpers.pyi` hanya berisi tanda tangan tipe untuk editor; implementasi fungsinya tetap berada di notebook pendamping.

## Lingkungan

Gunakan **CPython 3.11** untuk dependency yang dipatok di `requirements.txt`. Interpreter 3.7 terlalu lama untuk SciPy dan pandas pada versi proyek ini, sedangkan Python 3.14 tidak menjadi target yang dikunci proyek. File `.python-version` mencatat versi yang disarankan.

Di Windows PowerShell, dari folder proyek:

```powershell
py -3.11 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install ipykernel==7.4.0 ipython==9.19.1
python -m ipykernel install --user --name food-prices-py311 --display-name "Python 3.11 (food prices)"
```

Perintah di atas hanya menyiapkan kernel agar notebook dapat dibuka. Pilih kernel **Python 3.11 (food prices)** di setiap notebook, lalu jalankan `00_installation.ipynb` untuk memasang dan memeriksa semua dependensi proyek. Agar Pylance memakai paket yang sama, pilih interpreter **Python: Select Interpreter** yang path-nya dicetak oleh sel pertama instalasi; pemilihan interpreter editor dan kernel notebook adalah dua pilihan terpisah. Buka notebook dari folder utama proyek agar path `data/` dan `outputs/` ditemukan.

## Urutan notebook

0. [`00_installation.ipynb`](00_installation.ipynb) — periksa kernel Python 3.11, pasang versi dependensi dari `requirements.txt`, lalu verifikasi versinya. Jalankan sekali untuk environment aktif.
1. [`01_collecting_data.ipynb`](01_collecting_data.ipynb) — mengambil data sumber dan memeriksa kelengkapannya.
2. [`02_cleaning.ipynb`](02_cleaning.ipynb) — membersihkan data serta menyiapkan seri nasional dan provinsi.
3. [`03_training.ipynb`](03_training.ipynb) — melatih model dan menyimpan ramalan di `outputs/forecasts/`, `outputs/forecasts_h5/`, dan `outputs/forecasts_h20/`.
4. [`04_inference.ipynb`](04_inference.ipynb) — membentuk interval prediksi; menghasilkan `outputs/experiments/intervals.csv.gz`, `metrics_overall.csv`, dan `metrics_events.csv`.
5. [`05_evaluation.ipynb`](05_evaluation.ipynb) — menjalankan uji statistik, sensitivity, analisis provinsi, serta perbandingan horizon. Tahap ini memerlukan keluaran inference; sensitivity/provinsi juga menghitung ulang model terkait.
6. [`06_extereme_case.ipynb`](06_extereme_case.ipynb) — membandingkan coverage, lebar interval, dan interval score pada periode ekstrem; memerlukan hasil inference.

Jalankan sel dari atas ke bawah pada notebook yang sedang dikerjakan. Notebook 03 cukup dijalankan sekali. Notebook 04 memproses horizon 1, 5, dan 20 dalam satu kali **Run All**; hasilnya tersimpan di folder terpisah dan menjadi masukan perbandingan notebook 05. Nama `06_extereme_case.ipynb` dipertahankan agar sesuai dengan berkas proyek.

Pembuatan DOCX dari tabel bersifat opsional dan memerlukan Node.js. Dari folder utama, pasang dependensinya dengan `npm install --prefix scripts/tables`; notebook 05 akan membuat DOCX bila dependensi tersebut tersedia.

## Keluaran

Data antara berada di `data/raw/` dan `data/processed/`. Ramalan dan eksperimen tersimpan di `outputs/forecasts*/` serta `outputs/experiments/`; grafik dan tabel berada di subfolder output terkait. Notebook evaluasi membaca keluaran tahap sebelumnya, sehingga jalankan tahap yang menghasilkan berkas yang dibutuhkan sebelum evaluasi.
