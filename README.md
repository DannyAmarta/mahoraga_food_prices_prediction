# Adaptive Conformal Prediction for Indonesian Food Prices

Code and data for the article *Evaluating Adaptive Conformal Prediction for Indonesian Food Price
Forecasting under Distribution Shift*, submitted to the Journal of Information Systems and Informatics.

Eka Fatmasari, Muhamad Chaerul Anwar, Diah Puspitasari, Sumanto
Master of Information Technology Study Program, Faculty of Engineering and Informatics,
Universitas Bina Sarana Informatika, Jakarta, Indonesia

Corresponding author: Eka Fatmasari (ekafs449@gmail.com)

## Summary

The study compares prediction-interval methods for daily retail prices of five strategic food commodities in
Indonesia (medium rice, shallot, curly red chili, bird's eye chili and bulk cooking oil) between January 2018 and
November 2026. Point forecasts from five base models are converted into 90% prediction intervals by eight
methods: a Gaussian interval, the native ARIMA interval, split conformal prediction, rolling conformal prediction,
ACI, DtACI, EnbPI and SPCI. Two modifications are proposed and evaluated: a volatility-scaled version of ACI and
DtACI (ACI-VS, DtACI-VS) and a block-bootstrap version of EnbPI (EnbPI-Block). Intervals are assessed on overall
coverage, interval score, coverage within documented shift episodes (COVID-19, the 2021-2022 cooking-oil crisis
and price ceiling, the September 2022 fuel price increase, El Niño 2023-2024 and Ramadan), formal coverage and
accuracy tests, sensitivity to hyperparameters, forecast horizons of 1, 5 and 20 business days, and three
provincial series.

## Repository layout

```
01_collecting_data.ipynb   pengambilan data PIHPS
02_cleaning.ipynb          pembersihan, EDA, dan seri siap olah
03_training.ipynb         pelatihan prediksi titik (horizon 1, 5, 20)
04_inference.ipynb        inferensi historis dan interval prediksi
05_evaluation.ipynb       evaluasi, uji, analisis, grafik, dan tabel
06_extereme_case.ipynb    evaluasi khusus periode ekstrem
data/                      data mentah dan data olahan
outputs/                   ramalan, metrik, grafik, dan tabel
references/                verifikasi tanggal peristiwa
```

## Data

Prices were obtained from the National Strategic Food Price Information Center (Pusat Informasi Harga Pangan
Strategis, PIHPS) of Bank Indonesia, <https://www.bi.go.id/hargapangan>, using the traditional-market daily
table. The data are published by Bank Indonesia; users should cite the source and follow its terms of use.

The uncompressed raw file (about 105 MB) exceeds the GitHub file-size limit, so only the gzip copy is tracked.
The collection notebook can rebuild the raw file from the PIHPS web service; it issues about 190 requests and took roughly two hours in our runs because of server response times.

Cleaning steps applied in `02_cleaning.ipynb`:

1. National averages on days with fewer than 20 reporting provinces (mostly public holidays) are set to missing.
2. Single-day spikes are removed when the log price differs by more than 0.05 from both neighbouring valid values
   in the same direction while the neighbours differ by less than 0.025 (input errors, e.g. a provincial
   cooking-oil price of IDR 65,500/kg on 7 November 2019).
3. Series are placed on a business-day calendar and forward-filled; imputed days are flagged and excluded from
   evaluation.

## Software

Python 3.12 and the packages in `requirements.txt`. Node.js 22 is optional and is used only to regenerate the DOCX tables from `05_evaluation.ipynb`.

```bash
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
cd scripts/tables && npm install && cd ../..
```

On macOS, LightGBM and PyTorch can deadlock when they share a process because both load an OpenMP runtime. If that occurs, run the LSTM model separately from the other models. Ensemble members use `n_jobs=1`.

## Menjalankan notebook

Enam notebook menjadi alur utama proyek. Jalankan berurutan dari root repositori dengan kernel Python 3.12 dan dependensi pada `requirements.txt`:

1. `01_collecting_data.ipynb` — mengambil data PIHPS (opsional; proses dapat memakan waktu lama).
2. `02_cleaning.ipynb` — membersihkan data dan menghasilkan seri nasional/provinsi.
3. `03_training.ipynb` — melatih model prediksi titik untuk horizon 1, 5, dan 20 hari.
4. `04_inference.ipynb` — menjalankan metode interval pada prediksi.
5. `05_evaluation.ipynb` — metrik, uji statistik, sensitivitas, provinsi, horizon, grafik, serta tabel.
6. `06_extereme_case.ipynb` — metrik interval untuk periode extreme case yang terdokumentasi.

Kode Python kini berada langsung di sel notebook dan dijalankan oleh kernel Jupyter. Tidak ada skrip Python yang perlu dibuat saat runtime. Data dan artefak hasil tetap disimpan pada folder `data/` dan `outputs/`.

## Outputs for the article

The evaluation notebook regenerates experiment summaries, statistical test results, figures, and table data. It creates the DOCX tables when the optional Node.js dependencies are installed. Existing outputs are stored in `outputs/`.

## Implementation notes

- Forecasts use a rolling origin with an expanding window. Models are refitted every 60 business days with data
  available at the forecast origin only. 2018 is the initial training year, 2019 is the calibration year for split
  conformal prediction, and January 2020 to November 2026 is the test period.
- For horizons longer than one day, every online interval method uses only residuals observed up to `t - h`
  (delay handled by the interval methods in `04_inference.ipynb`). With `delay=1` the code reproduces the one-day results exactly.
- ACI-VS and DtACI-VS divide the absolute residual by an exponentially weighted volatility estimate
  (lambda = 0.94) and rescale the interval (ACI-VS and DtACI-VS methods in `04_inference.ipynb`).
- EnbPI-Block uses a moving-block bootstrap with block length `max(20, 2h)` and treats an observation as
  out-of-bag only if no observation within `h - 1` days of it was sampled (block bootstrap in `03_training.ipynb`).
- SPCI uses a quantile random forest refitted every 20 days on the latest 500 residuals.
- Random seeds are fixed: bootstrap seed 0 and LSTM seeds 0-4. LightGBM results are deterministic with
  `n_jobs=1`; small differences in LSTM forecasts can occur across PyTorch versions and hardware.
- Ramadan and Eid al-Fitr dates follow the determinations of the Ministry of Religious Affairs; event-window dates
  and their sources are listed in `references/VERIFIKASI_TANGGAL.md`.

## Citation

If you use this code or the processed data, please cite the article:

```bibtex
@article{fatmasari_adaptive_conformal_food_prices,
  author  = {Fatmasari, Eka and Anwar, Muhamad Chaerul and Puspitasari, Diah and Sumanto},
  title   = {Evaluating Adaptive Conformal Prediction for Indonesian Food Price Forecasting under Distribution Shift},
  journal = {Journal of Information Systems and Informatics},
  note    = {Submitted}
}
```

## License

The code is released under the MIT License. The price data remain the property of Bank Indonesia and are
redistributed here, in processed form, for research reproducibility only.
