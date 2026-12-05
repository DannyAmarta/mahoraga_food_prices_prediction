import { useRef } from "react";
import ForecastPanel from "../components/ForecastPanel.jsx";
import CommoditySelect from "../components/CommoditySelect.jsx";
import { useJoblibMotion } from "../motion/useJoblibMotion.js";
export default function JoblibSection({ meta, commodity, horizon, forecast, loading, error, metaError, requestForecast, changeCommodity, changeHorizon, chosenName, selectedStrategy, formatMoney, formatDate }) {
  const sectionRef = useRef(null);
  useJoblibMotion(sectionRef);
  const numericHorizon = Number(horizon);
  const validHorizon = Number.isSafeInteger(numericHorizon) && numericHorizon > 0;
  const horizonKind = !validHorizon ? "invalid" : numericHorizon <= 5 ? "calibrated" : "point-only";
  const horizonGuidance = horizonKind === "invalid"
    ? "Masukkan jumlah hari kerja untuk melihat ketersediaan rentang."
    : horizonKind === "calibrated"
      ? "Rentang kalibrasi 90% tersedia untuk horizon ini."
      : "Di atas 5 hari, hasil berupa jalur titik tanpa rentang kalibrasi.";
  const commodityOptions = Object.entries(meta?.commodities || {}).map(([id, name], index) => ({
    id,
    name,
    number: index + 1,
    model: meta?.strategy_by_commodity?.[name],
  }));
  return (
<section ref={sectionRef} className="joblib-section relative isolate overflow-hidden px-5 pb-24 pt-32 text-ink md:px-10 md:pb-32 md:pt-44" id="joblib">
          <div className="joblib-wave-divider" data-joblib-wave aria-hidden="true"><svg viewBox="0 0 1440 72" preserveAspectRatio="none" focusable="false"><path d="M0 0H1440V40C1320 27 1264 16 1137 31C1005 47 959 60 833 43C700 24 632 17 504 36C375 55 312 62 192 43C108 30 58 25 0 39Z" fill="#e8ebdf" /></svg></div>
          <div className="joblib-inner relative z-10 mx-auto max-w-[1440px]">
            <div className="joblib-heading grid gap-8 border-b border-ink/20 pb-10 md:grid-cols-[1.1fr_.55fr] md:items-end md:pb-14">
              <div><p className="eyebrow" data-joblib-kicker>06 — Prediksi langsung dari Joblib</p><h2 className="joblib-title font-editorial text-[clamp(3.2rem,7.5vw,8.5rem)] leading-[.86] tracking-[-.055em] text-ink" aria-label="Bawa satu keingintahuan."><span className="joblib-title-line"><span data-joblib-title-line>Bawa satu</span></span><span className="joblib-title-line"><span data-joblib-title-line><em className="text-forest/65">keingintahuan.</em></span></span></h2></div>
              <div className="joblib-intro-side"><p className="joblib-copy max-w-md pb-2 text-sm leading-6 text-ink/65" data-joblib-copy>Pilih satu dari lima komoditas dan masukkan horizon berapa pun. Model menghitung harga satu hari demi satu hari; horizon riset 1/5/20 hari di atas berasal dari eksperimen notebook yang berbeda.</p><div className="joblib-mode-line mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[9px] uppercase tracking-[.18em] text-ink/45"><span>Mode · Rekursif</span><span>Unit · Hari kerja</span><span>Interval · Maks. 5 hari</span></div></div>
            </div>

            <div className="forecast-layout mt-10 md:mt-12">
              <form onSubmit={requestForecast} className="forecast-controls grid items-end gap-5 border-y border-ink/20 py-5 md:grid-cols-[minmax(15rem,1fr)_minmax(18rem,1.25fr)_auto] md:gap-8 md:py-6">
                <div className="forecast-control-group">
                  <label id="commodity-label" className="block text-[9px] uppercase tracking-[.18em] text-ink/50">Komoditas</label>
                  <CommoditySelect id="commodity" labelId="commodity-label" value={commodity} options={commodityOptions} onChange={changeCommodity} disabled={!meta} />
                </div>
                <div className="forecast-control-group">
                  <span className="block text-[9px] uppercase tracking-[.18em] text-ink/50">Horizon · hari kerja</span>
                  <div className="mt-2 flex flex-wrap items-center gap-2" id="horizon">
                    {[1, 5, 20].map((days) => <button type="button" onClick={() => changeHorizon(days)} key={days} className={`horizon-choice flex min-h-12 min-w-[4.35rem] flex-col items-center justify-center gap-0.5 border px-2 py-1 transition-colors ${horizon === days ? "is-active" : ""}`} aria-pressed={horizon === days} aria-label={`${days} hari kerja, ${days <= 5 ? "rentang tersedia" : "tanpa rentang kalibrasi"}`}><span className="text-[11px] leading-none">{days} hari</span><span className="horizon-choice-note text-[7px] leading-none">{days <= 5 ? "Rentang 90%" : "Jalur titik"}</span></button>)}
                    <span className="px-1 text-[10px] text-ink/45">atau</span>
                    <input id="horizon-days" aria-label="Horizon kustom dalam hari kerja" type="number" min="1" step="1" required value={horizon} onChange={(event) => changeHorizon(event.target.value === "" ? "" : Number(event.target.value))} className="w-20 border-b border-ink/30 bg-transparent px-2 py-1 text-sm text-ink outline-none focus:border-forest" />
                  </div>
                  <p key={horizonKind} className={`horizon-guidance mt-2 text-[9px] leading-4 ${horizonKind === "point-only" ? "is-point-only" : ""}`} aria-live="polite">{horizonGuidance}</p>
                </div>
                <div className="flex flex-col gap-2 md:items-end">
                  <button type="submit" disabled={!meta || loading || !Number.isSafeInteger(Number(horizon)) || Number(horizon) < 1} className="forecast-submit group inline-flex min-w-48 items-center justify-between gap-8 bg-ink px-5 py-3 text-xs font-medium text-paper transition-colors hover:bg-forest disabled:cursor-wait disabled:opacity-60">
                    <span>{loading ? "Sedang membaca…" : "Jalankan proyeksi"}</span><span className="transition-transform group-hover:translate-x-1">↗</span>
                  </button>
                </div>
                <div className="forecast-form-feedback md:col-span-3"><p className="text-[10px] leading-5 text-ink/50">Prediksi dihitung rekursif satu langkah per hari kerja; kalender belum mengecualikan hari libur nasional.</p>{error && <p role="alert" className="mt-2 text-xs text-[#9d4e32]">{error}</p>}{!error && metaError && <p className="mt-2 text-xs text-[#9d4e32]">Backend lokal belum tersambung; prediksi Joblib belum tersedia.</p>}</div>
              </form>

              <ForecastPanel forecast={forecast} loading={loading} commodityName={chosenName} modelName={forecast?.selected_model || selectedStrategy} horizon={horizon} intervalLevel={1 - (meta?.alpha ?? 0.1)} formatMoney={formatMoney} formatDate={formatDate} />
            </div>
          </div>
        </section>
  );
}
