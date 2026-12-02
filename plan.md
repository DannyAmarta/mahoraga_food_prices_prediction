# Rencana Lanjutan Proyek

## Tujuan

Mengembangkan pipeline penelitian harga pangan yang sudah berjalan menjadi sistem prediksi yang dapat digunakan secara interaktif. Pengguna nantinya memilih komoditas dan tanggal atau horizon prediksi; sistem mengembalikan estimasi harga beserta interval ketidakpastiannya.

Rencana ini mengasumsikan seluruh notebook terbaru sudah dijalankan ulang tanpa error. Keluaran dari run tersebut menjadi baseline eksperimen berikutnya.

## Kondisi proyek saat ini

- Alur pengumpulan data, pembersihan, training, inference, dan evaluasi tersedia dalam notebook 00–05.
- Eksperimen notebook membandingkan horizon langsung 1, 5, dan 20 hari kerja. Horizon 5 dan 20 dilatih sebagai target tersendiri, bukan hasil penjumlahan prediksi satu hari.
- Training default menjalankan lima model pada horizon 1 hari dan empat model pada horizon 5 serta 20 hari. LSTM bersifat opsional.
- Evaluasi mencakup akurasi prediksi titik, kualitas interval, sensitivity, evaluasi provinsi, dan periode ekstrem.
- Hasil notebook merupakan backtest historis. Prototipe lokal sekarang tersedia; belum di-deploy sebagai layanan operasional.
- Notebook 06–10, artefak Joblib campuran per komoditas, backend lokal, dan antarmuka prototipe sudah dibuat; artefak mengikuti batas snapshot.

## Tahapan kerja

### Status saat ini

| Tahap | Status |
|---|---|
| 1. Baseline hasil notebook | Selesai berdasarkan konfirmasi run dari pengguna dan artefak yang tersedia; provenance rinci disimpan sebagian |
| 2. Prediksi satu hari berulang sampai horizon tujuan | Selesai untuk evaluasi titik 1–365 hari |
| 3. Evaluasi interval multi-langkah | Selesai; interval 1–5 hari mendekati coverage nominal, tetapi sampel/coverage saat gejolak terbatas |
| 4. Pemilihan strategi model untuk aplikasi | Selesai sementara dengan pemilihan per komoditas dan holdout temporal |
| 5. Pembuatan dan validasi artefak Joblib | Selesai; `10_final_joblib.ipynb` membangun serta memvalidasi artefak campuran |
| 6. Backend prediksi dan web interaktif | Selesai untuk prototipe lokal dengan strategi final per komoditas |
| 7. Validasi alur pengguna dan pemeliharaan | Validasi 10 kombinasi komoditas/horizon dan input invalid lulus; update tetap manual per snapshot |

Status ini membedakan pipeline riset lama dari eksperimen dan prototipe aplikasi lanjutan. Evaluasi 09/10 memilih strategi per komoditas dan memvalidasi artefak di aplikasi. Hasil tetap eksperimental karena jumlah origin terbatas dan interval per komoditas belum selalu mencapai coverage nominal.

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
- Fingerprint data, versi environment, dan hash keluaran di `outputs/experiments/baseline_manifest.json`

**Selesai jika:** Baseline bisa ditelusuri ke konfigurasi, data, dan run notebook yang jelas.

**Catatan provenance:** Pengguna mengonfirmasi run notebook telah dilakukan. Manifest merekam snapshot data dan hash artefak yang tersedia; log eksekusi asli notebook tidak tersimpan, sehingga identitas run historis masih mengandalkan konfirmasi pengguna.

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

**Hasil awal (backtest 60 hari kerja antar-origin):** Notebook `06_recursive_horizon.ipynb` menjalankan lima komoditas dengan 24 origin per komoditas. Prediksi berulang dibandingkan dengan Naive pada horizon 1–365 dan dengan direct LightGBM-Bagging pada horizon 5/20, pada origin serta tanggal target yang sama. Ringkasan ada di `outputs/experiments/recursive/recursive_metrics_summary.csv`; hasil per komoditas dan ramalan per origin ada di folder yang sama. Pada agregat setara komoditas, recursive LightGBM unggul tipis dari Naive di horizon 5 (MAE perubahan log 0,0332 vs 0,0378), tetapi kalah di horizon 20 (0,1138 vs 0,0873) dan error recursive meningkat tajam pada horizon lebih panjang. Pada perbandingan berpasangan gabungan, recursive sedikit unggul dari direct LightGBM-Bagging di horizon 5 (MAE 0,03342 vs 0,03405); direct unggul di horizon 20 (0,10574 vs 0,11383). Hasil ini hanya mengevaluasi prediksi titik; keputusan cakupan aplikasi menunggu evaluasi interval Tahap 3.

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

**Hasil:** Notebook `07_multi_step_intervals.ipynb` membentuk kuantil residual hanya dari prediksi yang target aktualnya telah diketahui sebelum origin. Ambang minimum 10 residual digunakan. Pada evaluasi empiris, coverage rata-rata setara komoditas adalah 0,892 (h=1) dan 0,891 (h=5), dengan rata-rata lebar interval 3,9% dan 21,1% dari harga. Coverage h=1 dan h=5 pada jendela El Niño hanya 0,85. Horizon 20 memiliki coverage 0,964 tetapi lebar interval 95,7%; horizon panjang menghasilkan interval yang sangat lebar (h=365 sekitar 399.001%). Sampel interval hanya 10–13 origin evaluasi per komoditas pada horizon pendek, saling tumpang tindih, sehingga coverage bukan jaminan formal. Rincian ada di `outputs/experiments/recursive/recursive_interval_metrics_*.csv`.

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

**Keputusan:** Artefak final dibatasi ke 1–5 hari kerja dan memakai strategi per komoditas yang dipilih pada origin sebelum 2024-01-01 lalu diperiksa pada origin setelahnya. Strategi yang tersimpan: Naive untuk beras, ARIMA untuk bawang dan cabai merah keriting, LightGBM-BlockBagging untuk cabai rawit, serta LightGBM-Bagging untuk minyak goreng. Pemilihan minyak memakai Bagging karena MAE-nya sangat dekat dengan ARIMA dan menghindari risiko konvergensi ARIMA. LSTM satu seed hanya kandidat pembanding, tidak dipilih.

**Hasil evaluasi enam model (origin sama, h=1–5):** Rata-rata MAE setara komoditas ARIMA 1,529% perubahan log; LSTM 1,601%; BlockBagging 1,603%; Bagging 1,642%; LightGBM tunggal 1,697%; Naive 1,987%. ARIMA terendah secara agregat, tetapi hanya konvergen pada 122 dari 150 origin; 51 origin menghasilkan peringatan. Hasil stabilitas per komoditas disimpan dalam `recursive_model_comparison_arima_convergence.csv`. Pemenang berdasarkan rata-rata horizon 1–5 per komoditas: ARIMA untuk bawang merah, cabai merah keriting, dan minyak; Naive untuk beras; BlockBagging untuk cabai rawit. MAE terkecil belum cukup untuk memilih ARIMA sebagai default karena konvergensi dan perbedaan antar-komoditas. Angka LSTM bersifat eksploratif (satu seed), dan Bagging memakai 10 anggota.

`10_final_joblib.ipynb` memilih strategi memakai origin sebelum 2024-01-01 dan memeriksa 13 origin setelah cutoff. Pada holdout, hasil interval gabungan memberi coverage 90,8% dari 325 interval; jumlah sampel tetap kecil dan model ARIMA/BlockBagging berbeda antar-komoditas. Hasil itu dicatat sebagai validasi temporal awal, bukan jaminan coverage masa depan. Pilihan final yang disimpan: Naive (beras), ARIMA (bawang dan cabai merah keriting), BlockBagging (cabai rawit), Bagging (minyak goreng).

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

**Hasil:** `10_final_joblib.ipynb` membuat `artifacts/food_price_model.joblib` dengan model per komoditas, sejarah fitur, urutan fitur, metadata versi, dan kuantil kalibrasi horizon 1–5. Reload menghasilkan prediksi identik untuk semua komoditas pada horizon 1 dan 5.

### 6. Bangun backend prediksi dan web interaktif

**Tujuan:** Memungkinkan pengguna meminta prediksi tanpa membuka atau menjalankan notebook.

Repo sekarang berisi pipeline notebook, artefak Joblib, backend prediksi lokal, dan antarmuka web prototipe. Backend memuat artefak dan menghubungkan permintaan antarmuka ke model.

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

**Hasil:** `app.py` menyediakan backend HTTP lokal, sedangkan `web/` menyediakan antarmuka responsif dengan pilihan komoditas/horizon, grafik, estimasi rupiah/kg, rentang interval, tanggal data, dan batas cakupan. Jalankan dengan `python app.py` setelah memasang dependency. Aplikasi hanya menerima horizon 1–5 hari kerja.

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

**Hasil:** Endpoint menolak komoditas dan horizon yang tidak didukung; alur pembaruan model, kalibrasi, validasi, dan penggantian artefak dijelaskan di `MODEL_MAINTENANCE.md`.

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
