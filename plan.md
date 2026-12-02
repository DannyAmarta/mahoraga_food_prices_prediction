# Rencana Lanjutan Proyek

## Tujuan

Mengembangkan pipeline penelitian harga pangan yang sudah berjalan menjadi sistem prediksi yang dapat digunakan secara interaktif. Pengguna nantinya memilih komoditas dan tanggal atau horizon prediksi; sistem mengembalikan estimasi harga beserta interval ketidakpastiannya.

Rencana ini mengasumsikan seluruh notebook terbaru sudah dijalankan ulang tanpa error. Keluaran dari run tersebut menjadi baseline eksperimen berikutnya.

## Kondisi proyek saat ini

- Alur pengumpulan data, pembersihan, training, inference, dan evaluasi tersedia dalam notebook 00–05.
- Eksperimen notebook membandingkan horizon langsung 1, 5, dan 20 hari kerja. Horizon 5 dan 20 dilatih sebagai target tersendiri, bukan hasil penjumlahan prediksi satu hari.
- Training default menjalankan lima model pada horizon 1 hari dan empat model pada horizon 5 serta 20 hari. LSTM bersifat opsional.
- Evaluasi mencakup akurasi prediksi titik, kualitas interval, sensitivity, evaluasi provinsi, dan periode ekstrem.
- Hasil notebook merupakan backtest historis. Sistem prediksi operasional dan integrasi web belum tersedia.
- Notebook 06 untuk eksperimen strategi multi-horizon dan pembuatan artefak model belum dibuat.

## Tahapan kerja

### Status saat ini

| Tahap | Status |
|---|---|
| 1. Baseline hasil notebook | Dianggap selesai sesuai asumsi bahwa semua notebook sudah dijalankan ulang; hasil run belum saya verifikasi langsung. |
| 2. Prediksi satu hari berulang sampai horizon tujuan | Belum dimulai |
| 3. Evaluasi interval multi-langkah | Belum dimulai |
| 4. Pemilihan strategi model untuk aplikasi | Belum dimulai |
| 5. Pembuatan dan validasi artefak Joblib | Belum dimulai |
| 6. Backend prediksi dan web interaktif | Belum dimulai |
| 7. Validasi alur pengguna dan pemeliharaan | Belum dimulai |

Status ini membedakan pipeline notebook yang sudah ada dari pekerjaan lanjutan di bawah. Tahap 2–7 adalah rencana kerja, belum merupakan implementasi yang selesai.

### 1. Tetapkan baseline hasil notebook

**Tujuan:** Menyimpan hasil terbaru sebagai acuan yang konsisten sebelum eksperimen strategi prediksi baru.

**Langkah:**

1. Pastikan keluaran berasal dari run terbaru notebook 00–05.
2. Periksa jumlah komoditas, model, horizon, observasi, dan berkas hasil yang dihasilkan.
3. Tinjau akurasi per model, komoditas, dan horizon; jangan hanya memakai nilai rata-rata gabungan.
4. Tinjau akurasi prediksi titik secara terpisah dari kualitas metode interval.
5. Catat konfigurasi, tanggal data terakhir, versi environment, dan hasil utama.

**Keluaran utama:**

- `outputs/experiments/point_forecast_metrics_by_commodity.csv`
- `outputs/experiments/point_forecast_metrics_summary.csv`
- Metrik interval, evaluasi peristiwa, sensitivity, provinsi, dan extreme case di `outputs/experiments/`

**Selesai jika:** Baseline bisa ditelusuri ke konfigurasi, data, dan run notebook yang jelas.

### 2. Uji prediksi satu hari yang diulang sampai horizon tujuan

**Tujuan:** Mengukur apakah model satu hari dapat digunakan untuk menghasilkan prediksi lebih jauh, misalnya 37 atau 137 hari ke depan.

Pada setiap origin backtest, sistem harus menjalankan prediksi secara berulang:

1. Prediksi perubahan harga untuk hari berikutnya.
2. Tambahkan hasil prediksi ke riwayat simulasi.
3. Hitung fitur berikutnya menggunakan riwayat tersebut, termasuk harga hasil prediksi.
4. Ulangi sampai mencapai horizon tujuan.

> **Aturan backtest:** Selama simulasi, model tidak boleh memakai nilai aktual dari tanggal yang sedang diprediksi atau tanggal setelahnya untuk membuat fitur. Semua keputusan model dan data fitur harus mengikuti informasi yang tersedia pada origin tersebut.

**Perbandingan:**

- Bandingkan strategi berulang dengan model langsung horizon 5 dan 20 pada origin yang sama.
- Gunakan baseline Naive untuk memberi pembanding pada rentang horizon yang lebih luas.
- Uji horizon 1 sampai 365 hari kerja. Jika biaya komputasi tinggi, pilih origin berjarak teratur dan tetap gunakan set origin yang sama untuk semua strategi.
- Hitung hasil per komoditas dan horizon, termasuk MAE, RMSE, bias, dan kesalahan harga dalam rupiah.
- Periksa bagaimana kesalahan berkembang saat horizon makin panjang.

**Kalender:** Model saat ini memakai hari Senin–Jumat. Sebelum prediksi berdasarkan tanggal dibuat, tetapkan apakah horizon mengabaikan akhir pekan saja atau juga hari libur nasional. Prediksi hanya boleh dijanjikan untuk jenis kalender yang benar-benar digunakan pada training dan backtest.

**Keluaran utama:** Notebook eksperimen multi-horizon, tabel metrik per komoditas dan horizon, serta grafik perkembangan error menurut horizon.

**Selesai jika:** Kinerja strategi berulang diketahui pada seluruh rentang yang hendak ditawarkan dan dibandingkan secara adil dengan strategi langsung yang tersedia.

### 3. Uji interval untuk prediksi multi-langkah

**Tujuan:** Menentukan apakah interval prediksi tetap memiliki coverage yang layak setelah prediksi satu hari diulang berkali-kali.

Interval satu hari yang tersedia tidak otomatis menjadi interval yang valid untuk horizon lebih panjang. Kesalahan prediksi dapat terakumulasi. Kalibrasi dan evaluasi karena itu harus menggunakan error hasil prediksi multi-langkah pada horizon yang bersesuaian.

**Langkah:**

1. Bentuk residual multi-langkah dari origin backtest yang tidak dipakai untuk melatih model.
2. Tentukan cara kalibrasi untuk horizon yang akan didukung.
3. Ukur coverage, lebar interval, interval score, dan coverage pada periode gejolak.
4. Periksa jumlah sampel kalibrasi yang tersedia di tiap horizon.
5. Tetapkan bagaimana sistem menangani horizon yang belum memiliki kalibrasi memadai.

**Keluaran utama:** Tabel metrik interval per komoditas dan horizon serta aturan rentang horizon yang intervalnya dapat ditampilkan.

**Selesai jika:** Coverage dan kualitas interval sudah diuji pada horizon yang ditawarkan; keterbatasan sampel atau kualitas interval tercatat.

### 4. Tetapkan strategi model untuk aplikasi

**Tujuan:** Memilih model dan cara menghasilkan ramalan berdasarkan bukti dari baseline serta eksperimen multi-horizon.

Keputusan dapat berbeda menurut komoditas atau rentang horizon. Pertimbangkan:

- akurasi dan bias prediksi titik;
- coverage, lebar, dan interval score;
- kinerja pada periode ekstrem;
- kestabilan ketika horizon bertambah;
- waktu komputasi dan kebutuhan pembaruan model.

Kemungkinan hasil keputusan:

- Gunakan prediksi satu hari berulang untuk rentang yang terbukti memadai.
- Batasi horizon maksimum jika akurasi atau interval memburuk pada horizon panjang.
- Pertahankan model langsung untuk horizon tertentu jika hasil backtest-nya lebih baik.
- Gunakan strategi gabungan hanya jika aturan pemilihan dan hasilnya dapat diuji.

Jangan menentukan model default hanya dari angka ringkasan run lama. Gunakan hasil terbaru dan eksperimen berulang-versus-langsung.

**Keluaran utama:** Catatan keputusan berisi model, strategi per horizon/komoditas, batas penggunaan, dan metrik pendukung.

**Selesai jika:** Cara aplikasi menghasilkan prediksi sudah ditetapkan dan sesuai dengan rentang horizon yang tervalidasi.

### 5. Buat serta validasi artefak Joblib

**Tujuan:** Menyediakan model yang dapat dimuat oleh aplikasi setelah strategi prediksi ditetapkan.

Buat `06_joblib_creation.ipynb` setelah keputusan pada tahap 4. Artefak Joblib perlu menyimpan atau merujuk semua komponen runtime yang dibutuhkan, seperti:

- model final untuk komoditas yang didukung;
- definisi dan urutan fitur;
- aturan preprocessing dan kalender;
- konfigurasi strategi horizon;
- data atau parameter kalibrasi interval;
- versi data, tanggal observasi terakhir, dan metadata model.

Joblib menyimpan objek Python. Logika iterasi multi-horizon, pembentukan fitur per langkah, validasi input, dan penghitungan interval harus tersedia sebagai bagian dari kode prediksi yang dipanggil aplikasi.

**Validasi artefak:**

1. Muat ulang artefak dari berkas yang disimpan.
2. Jalankan prediksi pada input yang sama dengan notebook.
3. Cocokkan hasil antara model di notebook dan model yang dimuat ulang.
4. Uji semua komoditas serta beberapa horizon pendek dan panjang.
5. Pastikan metadata menjelaskan versi Python/dependensi dan tanggal data latih.

**Keluaran utama:** Notebook `06_joblib_creation.ipynb`, artefak model berversi, dan catatan validasi.

**Selesai jika:** Artefak bisa dimuat ulang dan menghasilkan prediksi yang konsisten dengan hasil notebook.

### 6. Bangun backend prediksi dan web interaktif

**Tujuan:** Memungkinkan pengguna meminta prediksi tanpa membuka atau menjalankan notebook.

Snapshot repo saat ini berisi pipeline notebook dan keluaran eksperimen; backend prediksi dan web interaktif belum tersedia. Integrasi perlu menyediakan backend Python yang memuat artefak Joblib dan menjadi penghubung antara antarmuka web dan model.

**Masukan prediksi:**

- komoditas;
- tanggal tujuan atau jumlah hari;
- pilihan kalender sesuai keputusan tahap 2.

**Keluaran prediksi:**

- tanggal terakhir data aktual;
- tanggal tujuan dan horizon yang dihitung;
- estimasi harga dalam rupiah per kg;
- batas bawah dan atas interval, bila horizon tersebut sudah dikalibrasi;
- informasi batas cakupan model.

**Bagian antarmuka:**

- pemilihan komoditas;
- pemilihan tanggal tujuan atau horizon;
- grafik harga historis dan hasil proyeksi;
- visual interval ketidakpastian;
- penjelasan tanggal data terakhir dan rentang prediksi yang didukung.

**Selesai jika:** Permintaan dari web diteruskan ke backend, diproses oleh artefak model, dan ditampilkan dengan tanggal serta satuan yang benar.

### 7. Validasi alur pengguna dan rencana pemeliharaan

**Tujuan:** Memastikan aplikasi tetap dapat dipahami dan diperbarui setelah model pertama dipasang.

**Periksa:**

- masukan kosong atau komoditas yang tidak didukung;
- tanggal lampau, tanggal di luar horizon maksimum, dan tanggal non-hari-model;
- artefak tidak ditemukan atau versinya tidak cocok;
- interval yang belum tersedia untuk horizon tertentu;
- kesamaan hasil backend dengan prediksi artefak pada validasi.

Tetapkan alur pembaruan data, training ulang, evaluasi, persetujuan model baru, dan penggantian artefak. Simpan versi model dan tanggal data terakhir agar hasil prediksi dapat ditelusuri.

**Selesai jika:** Batas penggunaan jelas, kesalahan input ditangani, dan model dapat diperbarui melalui prosedur yang terdokumentasi.

## Urutan prioritas

1. Tetapkan baseline run terbaru.
2. Eksperimen prediksi satu hari berulang untuk horizon 1–365 hari kerja.
3. Evaluasi interval multi-langkah.
4. Putuskan strategi dan batas horizon aplikasi.
5. Buat serta validasi Joblib.
6. Bangun backend dan antarmuka web.
7. Validasi pemakaian dan dokumentasikan pembaruan model.

## Kriteria proyek siap digunakan

Proyek siap menjadi aplikasi prediksi ketika:

- strategi prediksi telah diuji pada rentang horizon yang ditampilkan di web;
- kualitas interval telah dievaluasi pada rentang horizon tersebut;
- artefak model yang dimuat ulang konsisten dengan notebook;
- backend dapat mengubah masukan pengguna menjadi prediksi bertanggal dan bersatuan jelas;
- antarmuka menampilkan batas cakupan dan tanggal data terakhir;
- proses pembaruan data serta model dapat diulang dan ditelusuri.
