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
    const panel = panelRef.current;
    if (!panel) return;

    if (!forecast) {
      const placeholderPath = panel.querySelector("[data-placeholder-trajectory]");
      const placeholderPoint = panel.querySelector("[data-placeholder-point]");
      const placeholderCursor = panel.querySelector("[data-placeholder-cursor]");
      const placeholderCopy = panel.querySelector(".forecast-placeholder-copy");
      if (!placeholderPath) return;
      const length = placeholderPath.getTotalLength();
      const reveal = gsap.timeline({ paused: true });
      reveal.fromTo(placeholderPath, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: 1.65, ease: "none" }, 0);
      let cursorMotion;
      if (placeholderCursor) {
        const cursorProgress = { length: 0 };
        const moveCursor = () => {
          const point = placeholderPath.getPointAtLength(cursorProgress.length);
          placeholderCursor.setAttribute("cx", point.x);
          placeholderCursor.setAttribute("cy", point.y);
        };
        moveCursor();
        gsap.set(placeholderCursor, { autoAlpha: 0, scale: 0.6, transformOrigin: "center center" });
        reveal.to(placeholderCursor, { autoAlpha: 1, scale: 1, duration: 0.3, ease: "power2.out" }, 0.05);
        cursorMotion = gsap.to(cursorProgress, { length, duration: 1.65, ease: "none", repeat: -1, yoyo: true, paused: true, onUpdate: moveCursor });
      }
      if (placeholderPoint) {
        reveal.fromTo(placeholderPoint, { scale: 0.55, autoAlpha: 0, transformOrigin: "center center" }, { scale: 1, autoAlpha: 1, duration: 0.42, ease: "back.out(2.2)" }, 1.42);
        reveal.to(placeholderPoint, { scale: 1.35, duration: 0.4, repeat: 2, yoyo: true, ease: "sine.inOut" }, "<+0.1");
      }
      if (placeholderCopy) reveal.from(placeholderCopy, { y: 24, autoAlpha: 0, filter: "blur(8px)", duration: 0.68, ease: "power3.out" }, 0.24);
      const enter = () => { reveal.restart(); cursorMotion?.restart(); };
      const leave = () => { reveal.pause(0); cursorMotion?.pause(0); };
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? enter() : leave()));
      }, { threshold: 0.08, rootMargin: "0px 0px -12% 0px" });
      observer.observe(panel);
      return () => observer.disconnect();
    }

    if (!lineRef.current) return;
    const length = lineRef.current.getTotalLength();
    gsap.fromTo(lineRef.current, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: 1.55, ease: "none" });
    gsap.fromTo(".forecast-chart-stage", { y: 30, autoAlpha: 0, filter: "blur(7px)" }, { y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.72, ease: "power3.out" });
    gsap.fromTo(".forecast-insights > *", { y: 24, autoAlpha: 0, filter: "blur(5px)" }, { y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.66, stagger: 0.12, ease: "power3.out" });
    ScrollTrigger.refresh();
  }, { scope: panelRef, dependencies: [forecast] });

  useEffect(() => {
    if (loading && panelRef.current) gsap.to(panelRef.current, { scale: 0.997, duration: 0.25, ease: "power2.out" });
    if (!loading && panelRef.current) gsap.to(panelRef.current, { scale: 1, duration: 0.4, ease: "power2.out" });
  }, [loading]);

  useEffect(() => setVisiblePathCount(40), [forecast]);

  if (!forecast) {
    return (
      <div ref={panelRef} className="forecast-result forecast-placeholder" data-forecast-panel>
        <div className="forecast-panel-topline"><span>Pratinjau pembacaan</span><span>{commodityName || "Komoditas"} <i /> {horizon} hari kerja</span></div>
        <div className="forecast-placeholder-chart">
          <svg viewBox="0 0 900 300" className="chart-svg h-auto w-full" preserveAspectRatio="none" aria-hidden="true">
            {[60, 120, 180, 240].map((y) => <line key={y} x1="0" y1={y} x2="900" y2={y} stroke="#d7d5ca" strokeWidth="1" strokeDasharray="2 8" />)}
            <path d="M0 202 C110 198 145 151 250 168 S400 127 510 147 S660 92 760 116 S845 78 900 63" fill="none" stroke="#9aa28d" strokeWidth="3" strokeDasharray="7 10" opacity=".32" />
            <path data-placeholder-trajectory d="M0 202 C110 198 145 151 250 168 S400 127 510 147 S660 92 760 116 S845 78 900 63" fill="none" stroke="#52725c" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle data-placeholder-cursor cx="0" cy="202" r="10" fill="#b9ca8b" stroke="#294936" strokeWidth="2" />
            <circle data-placeholder-point cx="760" cy="116" r="7" fill="#294936" stroke="#f5f2ea" strokeWidth="3" />
          </svg>
          <div className="forecast-placeholder-copy"><span className="font-editorial text-3xl">Siap membaca jalur harga.</span><p>{loading ? "Model sedang menghitung proyeksi…" : "Jalankan proyeksi untuk melihat riwayat, sasaran harga, dan rentang kalibrasinya."}</p></div>
        </div>
        <div className="forecast-placeholder-foot"><span>Strategi Joblib terpilih</span><strong>{loading ? "Sedang menghitung…" : modelName}</strong><span className="forecast-placeholder-mark">↗</span></div>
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
  const bounds = { left: 8, right: 892, top: 18, bottom: 270, min: min - pad, max: max + pad, count: allPoints.length };
  const historyPath = makePath(history, bounds);
  const forecastStart = history.length - 1;
  const forecastValues = [history.at(-1), ...path].filter(Boolean);
  const forecastPath = makePath(forecastValues, bounds, forecastStart);
  const [targetX, targetY] = pointFor(allPoints.length - 1, path.at(-1)?.price ?? 0, bounds);
  const [lowerX, lowerY] = pointFor(allPoints.length - 1, interval?.lower ?? 0, bounds);
  const [, upperY] = pointFor(allPoints.length - 1, interval?.upper ?? 0, bounds);

  return (
    <div ref={panelRef} className="forecast-result" data-forecast-panel>
      <div className="forecast-panel-topline"><span>Hasil proyeksi</span><span>{forecast.commodity || commodityName} <i /> {forecast.horizon_business_days || horizon} hari kerja</span></div>
      <div className="forecast-result-grid">
        <section className="forecast-chart-stage" aria-label="Grafik riwayat dan proyeksi harga">
          <div className="forecast-chart-heading"><div><span className="forecast-overline">Harga nasional · Rp/kg</span><h3 className="font-editorial text-2xl md:text-3xl">Riwayat & kemungkinan</h3></div><div className="forecast-chart-legend"><span><i className="actual-line" />Aktual</span><span><i className="projected-line" />Proyeksi</span>{interval && <span><i className="interval-mark" />Rentang</span>}</div></div>
          <div className="relative">
            <svg viewBox="0 0 900 300" className="chart-svg h-auto w-full" role="img" aria-label={`Riwayat dan proyeksi harga ${forecast.commodity || commodityName}`}>
              {[60, 120, 180, 240].map((y) => <line key={y} x1="0" y1={y} x2="900" y2={y} stroke="#d7d5ca" strokeWidth="1" strokeDasharray="2 8" />)}
              {interval && <line x1={lowerX} y1={Math.min(lowerY, upperY)} x2={lowerX} y2={Math.max(lowerY, upperY)} stroke="#bfc8ad" strokeWidth="16" strokeLinecap="round" />}
              {history.length > 1 && <line x1={pointFor(forecastStart, history.at(-1)?.price ?? 0, bounds)[0]} y1="12" x2={pointFor(forecastStart, history.at(-1)?.price ?? 0, bounds)[0]} y2="280" stroke="#b8b5aa" strokeWidth="1" strokeDasharray="4 7" />}
              <path d={historyPath} fill="none" stroke="#819078" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <path ref={lineRef} d={forecastPath} fill="none" stroke="#294936" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="9 7" />
              <circle cx={targetX} cy={targetY} r="7" fill="#294936" stroke="#f5f2ea" strokeWidth="3" />
              {interval && <><circle cx={lowerX} cy={upperY} r="3.5" fill="#75836a" /><circle cx={lowerX} cy={lowerY} r="3.5" fill="#75836a" /></>}
            </svg>
          </div>
          <div className="forecast-chart-dates"><span>{formatDate(history[0]?.date)}</span><span>Mulai proyeksi</span><span>{formatDate(path.at(-1)?.date)}</span></div>
        </section>

        <aside className="forecast-insights">
          <div className="forecast-price-block"><span className="forecast-overline">Harga sasaran · {formatDate(forecast.target_date)}</span><h3 className="font-editorial text-4xl tracking-[-.045em] md:text-5xl">Rp {formatMoney(forecast.price_point_rupiah_per_kg)}</h3><span className="forecast-model-tag">Model · {forecast.selected_model || modelName}</span></div>
          {interval ? <div className="forecast-interval"><span className="forecast-overline">Rentang kalibrasi · nominal {Math.round(intervalLevel * 100)}%</span><strong>Rp {formatMoney(interval.lower)} – {formatMoney(interval.upper)}</strong><p>Interval empiris pada tanggal sasaran, bukan jaminan harga.</p></div> : <div className="forecast-warning"><span className="forecast-overline">Rentang kalibrasi</span><strong>Belum tersedia untuk horizon ini</strong><p>Artefak hanya mengkalibrasi interval sampai 5 hari.</p></div>}
          {forecast.evaluation?.mae_log_change_pct != null ? <div className="forecast-evaluation">
            <div><span className="forecast-overline">Backtest · {forecast.evaluation.model}</span><p className="forecast-evaluation-note">{forecast.evaluation.sample_count} origin historis · horizon sama</p></div>
            <div className="forecast-metric-pair"><div><span>MAE</span><strong>{forecast.evaluation.mae_log_change_pct.toFixed(2)}%</strong></div><div><span>RMSE</span><strong>{forecast.evaluation.rmse_log_change_pct.toFixed(2)}%</strong></div></div>
            {forecast.evaluation.mae_rupiah_per_kg != null && <p className="forecast-eval-rupiah">MAE harga acuan · Rp {formatMoney(forecast.evaluation.mae_rupiah_per_kg)}/kg</p>}
            {forecast.evaluation.warning && <p className="forecast-eval-warning">{forecast.evaluation.warning}</p>}
          </div> : <div className="forecast-warning">{forecast.evaluation?.warning || "Metrik historis untuk horizon ini belum tersedia."}</div>}
        </aside>
      </div>

      {isNaiveForecast && <p className="forecast-warning mt-5">Model Naive memakai asumsi harga tidak berubah dari catatan terakhir. Karena itu, proyeksi {forecast.horizon_business_days} hari ini datar di Rp {formatMoney(forecast.price_point_rupiah_per_kg)}/kg.</p>}
      {forecast.warning && <p className="forecast-warning mt-3">{forecast.warning}</p>}
      <details className="forecast-path-details">
        <summary><span>Jalur harga per hari</span><span>{path.length} hari <i>＋</i></span></summary>
        <div className="grid max-h-[28rem] grid-cols-2 gap-2 overflow-y-auto pt-4 pr-2 sm:grid-cols-3 lg:grid-cols-5">
          {path.slice(0, visiblePathCount).map((item, index) => <div key={item.date} className="joblib-day-cell"><span>Hari {index + 1} · {formatDate(item.date)}</span><strong>{formatMoney(item.price)}</strong></div>)}
        </div>
        {visiblePathCount < path.length && <button type="button" onClick={() => setVisiblePathCount((count) => count + 40)} className="forecast-more-days">Tampilkan 40 hari berikutnya ({path.length - visiblePathCount} tersisa)</button>}
      </details>
      <p className="forecast-method-note">Prediksi dihitung rekursif satu langkah per hari kerja. {interval ? "Rentang ditampilkan pada tanggal sasaran dan berasal dari backtest." : "Untuk horizon di atas 5 hari, hasil adalah jalur titik tanpa rentang interval tervalidasi."}</p>
    </div>
  );
}
