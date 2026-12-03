import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

function pointFor(index, value, bounds) {
  const x = bounds.left + (bounds.right - bounds.left) * index / Math.max(1, bounds.count - 1);
  const y = bounds.bottom - (bounds.bottom - bounds.top) * (value - bounds.min) / Math.max(1, bounds.max - bounds.min);
  return [x, y];
}

function makePath(values, bounds, offset = 0) {
  const maxPoints = 800;
  const indexes = values.length <= maxPoints
    ? Array.from({ length: values.length }, (_, index) => index)
    : Array.from({ length: maxPoints }, (_, index) => Math.round(index * (values.length - 1) / (maxPoints - 1)));
  return indexes.map((index, pointIndex) => {
    const item = values[index];
    const [x, y] = pointFor(offset + index, item.price, bounds);
    return `${pointIndex === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

export default function ForecastPanel({ forecast, loading, commodityName, modelName, horizon, intervalLevel, formatMoney, formatDate }) {
  const panelRef = useRef(null);
  const lineRef = useRef(null);
  const [visiblePathCount, setVisiblePathCount] = useState(40);

  useGSAP(() => {
    if (!forecast || !lineRef.current) return;
    const length = lineRef.current.getTotalLength();
    gsap.fromTo(lineRef.current, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: 1.35, ease: "power2.out" });
    gsap.fromTo(".forecast-result h3, .forecast-result .rounded-2xl", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.65, stagger: 0.08, ease: "power3.out" });
    ScrollTrigger.refresh();
  }, { scope: panelRef, dependencies: [forecast] });

  useEffect(() => {
    if (loading && panelRef.current) gsap.to(panelRef.current, { scale: 0.995, duration: 0.3, ease: "power2.out" });
    if (!loading && panelRef.current) gsap.to(panelRef.current, { scale: 1, duration: 0.55, ease: "back.out(1.8)" });
  }, [loading]);

  useEffect(() => setVisiblePathCount(40), [forecast]);

  if (!forecast) {
    return (
        <div ref={panelRef} className="forecast-result flex min-h-[430px] flex-col justify-between overflow-hidden rounded-[1.7rem] border border-ink/10 bg-[#eeece3] p-6 md:p-8" data-forecast-panel>
        <div className="flex items-center justify-between text-[10px] uppercase tracking-[.2em] text-ink/50"><span>Output Joblib</span><span className="flex items-center gap-2"><i className="size-2 rounded-full bg-forest/60" />Horizon {horizon} hari kerja</span></div>
        <div>
          <div className={`chart-placeholder ${loading ? "is-loading" : ""}`} aria-hidden="true">
            <svg viewBox="0 0 720 250" className="h-auto w-full" preserveAspectRatio="none">
              {[55, 110, 165, 220].map((y) => <line key={y} x1="0" y1={y} x2="720" y2={y} stroke="#c9c8be" strokeWidth="1" strokeDasharray="2 7" />)}
              <path d="M0 166 C110 150 155 184 250 137 S390 160 475 113 S600 126 720 76" fill="none" stroke="#a9b59b" strokeWidth="2" strokeDasharray="5 9" />
              <circle cx="545" cy="101" r="7" fill="#d8ed68" stroke="#183d2b" strokeWidth="2" />
            </svg>
          </div>
          <div className="mt-4 flex justify-between text-[10px] text-ink/50"><span>Chart akan membaca data model</span><span>Proyeksi · {horizon} hari kerja</span></div>
        </div>
        <div className="flex items-end justify-between gap-5 border-t border-ink/15 pt-5">
          <div><span className="block text-[9px] uppercase tracking-[.18em] text-ink/50">Strategi terpilih · {commodityName}</span><strong className="mt-1 block font-editorial text-2xl font-normal">{loading ? "Joblib sedang menghitung…" : modelName}</strong><p className="mt-2 max-w-lg text-xs leading-5 text-ink/55">Masukkan horizon berapa pun. Jalur dihitung satu hari per langkah; rentang kalibrasi empiris tersedia sampai 5 hari.</p></div>
          <span className="font-editorial text-5xl text-forest/25">↗</span>
        </div>
      </div>
    );
  }

  const history = forecast.history || [];
  const path = forecast.path || [];
  const isNaiveForecast = forecast.selected_model === "Naive";
  const allPoints = [...history, ...path];
  const interval = forecast.interval_90_rupiah_per_kg;
  const prices = allPoints.map((item) => item.price);
  if (interval) prices.push(interval.lower, interval.upper);
  const min = prices.reduce((value, price) => Math.min(value, price), Infinity);
  const max = prices.reduce((value, price) => Math.max(value, price), -Infinity);
  const pad = (max - min) * 0.13 || 1;
  const bounds = { left: 8, right: 712, top: 18, bottom: 220, min: min - pad, max: max + pad, count: allPoints.length };
  const historyPath = makePath(history, bounds);
  const forecastStart = history.length - 1;
  const forecastValues = [history.at(-1), ...path].filter(Boolean);
  const forecastPath = makePath(forecastValues, bounds, forecastStart);
  const [targetX, targetY] = pointFor(allPoints.length - 1, path.at(-1)?.price ?? 0, bounds);
  const [lowerX, lowerY] = pointFor(allPoints.length - 1, interval?.lower ?? 0, bounds);
  const [, upperY] = pointFor(allPoints.length - 1, interval?.upper ?? 0, bounds);

  return (
    <div ref={panelRef} className="forecast-result overflow-hidden rounded-[1.7rem] border border-ink/10 bg-[#eeece3] p-6 md:p-8" data-forecast-panel>
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div><span className="text-[10px] uppercase tracking-[.2em] text-ink/50">{forecast.commodity || commodityName} · {forecast.horizon_business_days || horizon} hari kerja</span><h3 className="mt-4 font-editorial text-4xl tracking-[-.04em] md:text-5xl">Rp {formatMoney(forecast.price_point_rupiah_per_kg)}<span className="ml-2 font-sans text-xs tracking-normal text-ink/50">/ kg</span></h3><p className="mt-2 text-xs text-ink/55">Target {formatDate(forecast.target_date)}</p><p className="mt-3 inline-flex rounded-full bg-forest/10 px-3 py-1 text-[10px] uppercase tracking-[.12em] text-forest">Model · {forecast.selected_model || modelName}</p></div>
        {interval ? <div className="rounded-2xl bg-[#dfe7d5] px-4 py-3"><span className="block text-[9px] uppercase tracking-[.15em] text-ink/50">Rentang kalibrasi · nominal {Math.round(intervalLevel * 100)}%</span><strong className="mt-1 block font-editorial text-lg font-normal">Rp {formatMoney(interval.lower)} – {formatMoney(interval.upper)}</strong></div> : <div className="max-w-sm rounded-2xl border border-amber-800/20 bg-amber-100/60 px-4 py-3"><span className="block text-[9px] uppercase tracking-[.15em] text-amber-900/65">Rentang kalibrasi</span><strong className="mt-1 block text-sm font-medium text-amber-950">Belum tersedia untuk horizon ini</strong><p className="mt-1 text-[10px] leading-4 text-amber-950/70">Artefak hanya mengkalibrasi interval sampai 5 hari.</p></div>}
      </div>
      {isNaiveForecast && <p className="mt-4 rounded-xl border border-ink/10 bg-white/60 px-4 py-3 text-[10px] leading-5 text-ink/70">Model Naive memakai asumsi harga tidak berubah dari catatan terakhir. Karena itu, proyeksi {forecast.horizon_business_days} hari ini datar di Rp {formatMoney(forecast.price_point_rupiah_per_kg)}/kg. Ini keluaran model yang dipilih dari evaluasi, bukan grafik yang gagal memuat prediksi.</p>}
      {forecast.evaluation?.mae_log_change_pct != null ? <div className="mt-6 rounded-2xl border border-ink/10 bg-white/70 p-4 md:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3"><div><span className="text-[9px] uppercase tracking-[.18em] text-ink/45">Metrik backtest · {forecast.evaluation.model}</span><p className="mt-1 text-[10px] text-ink/55">Horizon sama · {forecast.evaluation.sample_count} origin historis</p></div><span className="text-[9px] text-ink/45">Perubahan log kumulatif</span></div>
        <div className="mt-4 grid grid-cols-2 gap-3"><div><span className="block text-[9px] uppercase tracking-[.12em] text-ink/45">MAE</span><strong className="font-editorial text-2xl font-normal">{forecast.evaluation.mae_log_change_pct.toFixed(2)}%</strong></div><div><span className="block text-[9px] uppercase tracking-[.12em] text-ink/45">RMSE</span><strong className="font-editorial text-2xl font-normal">{forecast.evaluation.rmse_log_change_pct.toFixed(2)}%</strong></div>{forecast.evaluation.mae_rupiah_per_kg != null && <div className="col-span-2 text-xs text-ink/60">MAE harga acuan: Rp {formatMoney(forecast.evaluation.mae_rupiah_per_kg)}/kg</div>}</div>
        <p className="mt-3 text-[10px] leading-5 text-amber-900/80">{forecast.evaluation.warning}</p>
      </div> : <div className="mt-6 rounded-2xl border border-amber-800/20 bg-amber-100/60 p-4 text-[10px] leading-5 text-amber-950/80">{forecast.evaluation?.warning || "Metrik historis untuk horizon ini belum tersedia."}</div>}
      {forecast.warning && <p className="mt-3 rounded-xl bg-amber-100/60 px-4 py-3 text-[10px] leading-5 text-amber-950/80">{forecast.warning}</p>}
      <div className="mt-8 rounded-2xl border border-ink/10 bg-[#f7f6f0] p-4 md:p-6">
        <div className="mb-4 flex items-center justify-between"><div><span className="text-[9px] uppercase tracking-[.18em] text-ink/45">Harga nasional</span><h4 className="font-editorial text-2xl">Riwayat & kemungkinan</h4></div><div className="flex flex-wrap gap-4 text-[9px] text-ink/55"><span className="flex items-center gap-2"><i className="h-[2px] w-5 bg-forest" />Aktual</span><span className="flex items-center gap-2"><i className="h-[2px] w-5 border-t-2 border-dashed border-forest" />Proyeksi</span></div></div>
        <div className="relative">
          <svg viewBox="0 0 720 250" className="chart-svg h-auto w-full" role="img" aria-label={`Riwayat dan proyeksi harga ${forecast.commodity || commodityName}`}>
            {[55, 110, 165, 220].map((y) => <line key={y} x1="0" y1={y} x2="720" y2={y} stroke="#dddcd2" strokeWidth="1" />)}
            {interval && <line x1={lowerX} y1={Math.min(lowerY, upperY)} x2={lowerX} y2={Math.max(lowerY, upperY)} stroke="#bbcb9e" strokeWidth="14" strokeLinecap="round" />}
            <line x1={pointFor(forecastStart, history.at(-1)?.price ?? 0, bounds)[0]} y1="10" x2={pointFor(forecastStart, history.at(-1)?.price ?? 0, bounds)[0]} y2="230" stroke="#9a9e91" strokeWidth="1" strokeDasharray="4 7" />
            <path d={historyPath} fill="none" stroke="#477052" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path ref={lineRef} d={forecastPath} fill="none" stroke="#214b35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="8 7" />
            <circle cx={targetX} cy={targetY} r="6" fill="#d5ed66" stroke="#214b35" strokeWidth="3" />
            {interval && <><circle cx={lowerX} cy={upperY} r="3" fill="#789447" /><circle cx={lowerX} cy={lowerY} r="3" fill="#789447" /></>}
          </svg>
        </div>
        <div className="mt-3 flex justify-between gap-4 text-[9px] text-ink/50"><span>{formatDate(history[0]?.date)}</span><span>Mulai proyeksi</span><span>{formatDate(path.at(-1)?.date)}</span></div>
      </div>
      <div className="mt-6">
        <div className="mb-3 flex items-baseline justify-between gap-4"><h4 className="font-editorial text-2xl">Jalur per hari</h4><span className="text-[9px] uppercase tracking-[.14em] text-ink/45">Harga proyeksi · Rp/kg</span></div>
        <div className="grid max-h-[28rem] grid-cols-2 gap-2 overflow-y-auto pr-2 sm:grid-cols-3 lg:grid-cols-5">
          {path.slice(0, visiblePathCount).map((item, index) => (
            <div key={item.date} className="rounded-xl border border-ink/10 bg-[#f7f6f0] px-3 py-3">
              <span className="block text-[9px] uppercase tracking-[.12em] text-ink/45">Hari {index + 1} · {formatDate(item.date)}</span>
              <strong className="mt-1 block font-editorial text-lg font-normal">{formatMoney(item.price)}</strong>
            </div>
          ))}
        </div>
        {visiblePathCount < path.length && <button type="button" onClick={() => setVisiblePathCount((count) => count + 40)} className="mt-3 rounded-full border border-ink/20 px-4 py-2 text-[10px] text-ink/70">Tampilkan 40 hari berikutnya ({path.length - visiblePathCount} tersisa)</button>}
      </div>
      <p className="mt-4 text-[10px] leading-5 text-ink/50">{interval ? "Rentang ditampilkan pada tanggal sasaran. Ini interval empiris dari backtest, bukan jaminan harga." : "Untuk horizon di atas 5 hari, hasil adalah jalur titik tanpa rentang interval yang tervalidasi."}</p>
    </div>
  );
}
