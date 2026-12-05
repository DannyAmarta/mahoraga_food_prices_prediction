import { useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import performance from "../data/modelPerformance.json";
import { useCoverageMotion } from "../motion/useCoverageMotion.js";

gsap.registerPlugin(useGSAP);

const modelColors = {
  Naive: "#8a8c78",
  ARIMA: "#294936",
  LightGBM: "#c77551",
  "LightGBM-Bagging": "#9a7656",
  "LightGBM-BlockBagging": "#82925e",
  LSTM: "#587987",
};
const metricOptions = [
  ["mae", "MAE"],
  ["rmse", "RMSE"],
  ["bias", "Bias"],
  ["mae_rupiah", "MAE rupiah"],
];
const percentMetrics = new Set(["mae", "rmse", "bias"]);

function formatMoney(value) {
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(value);
}

function formatMetric(value, metric, compact = false) {
  if (metric === "mae_rupiah") return `Rp ${formatMoney(value)}`;
  const precision = compact ? 2 : 3;
  return `${value.toFixed(precision)}%`;
}

function getMetricValue(row, metric) {
  if (!row) return null;
  if (metric === "mean_mae_pct") return row.mean_mae_pct;
  const value = row[metric];
  return value == null ? null : percentMetrics.has(metric) ? value * 100 : value;
}

function PerformanceChart({ commodity, metric, view, models }) {
  const chartRef = useRef(null);
  useGSAP(() => {
    const chart = chartRef.current;
    if (!chart || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const grid = chart.querySelectorAll(".coverage-gridline");
    const lines = chart.querySelectorAll("[data-coverage-line]");
    const points = chart.querySelectorAll(".coverage-point");
    gsap.set(grid, { scaleX: 0, transformOrigin: "left center" });
    gsap.set(lines, { autoAlpha: 0.08, attr: { "stroke-dasharray": "1", "stroke-dashoffset": "1" } });
    gsap.set(points, { scale: 0, autoAlpha: 0, transformOrigin: "center center" });
    const sequence = gsap.timeline({ paused: true, defaults: { ease: "power2.out" } });
    sequence.to(grid, { scaleX: 1, duration: 0.48, stagger: 0.07, ease: "power1.inOut" }, 0);
    sequence.to(lines, { autoAlpha: (index, line) => Number(line.getAttribute("opacity") || 1), attr: { "stroke-dashoffset": "0" }, duration: 1.08, stagger: 0.15, ease: "power2.inOut" }, ">-0.2");
    sequence.to(points, { scale: 1, autoAlpha: 1, duration: 0.28, stagger: { each: 0.018, from: "start" }, ease: "back.out(1.8)" }, ">");
    if (!("IntersectionObserver" in window)) {
      sequence.restart();
      return undefined;
    }
    let hasEntered = false;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          hasEntered = true;
          sequence.restart();
        } else if (hasEntered) sequence.pause(0);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.04 });
    observer.observe(chart);
    return () => observer.disconnect();
  }, { scope: chartRef, dependencies: [commodity, metric, view], revertOnUpdate: true });
  const categoryLabels = view === "horizon" ? [1, 2, 3, 4, 5] : performance.evaluation.periods;
  const rows = view === "horizon"
    ? performance.metrics.filter((row) => row.commodity === commodity)
    : performance.periods.filter((row) => row.commodity === commodity);
  const metricKey = view === "period" ? "mean_mae_pct" : metric;
  const allValues = rows.map((row) => getMetricValue(row, metricKey)).filter(Number.isFinite);
  const absoluteLimit = Math.max(0.001, ...allValues.map(Math.abs));
  const minValue = metricKey === "bias" ? -absoluteLimit * 1.12 : 0;
  const maxValue = metricKey === "bias" ? absoluteLimit * 1.12 : Math.max(...allValues, 0.001) * 1.14;
  const width = 780;
  const height = 318;
  const plot = { left: 84, right: 760, top: 24, bottom: 256 };
  const x = (index) => plot.left + ((plot.right - plot.left) * index) / Math.max(1, categoryLabels.length - 1);
  const y = (value) => plot.bottom - ((value - minValue) / (maxValue - minValue)) * (plot.bottom - plot.top);
  const ticks = Array.from({ length: 5 }, (_, index) => minValue + ((maxValue - minValue) * index) / 4);

  return (
    <div className="coverage-chart-visual min-w-0" ref={chartRef}>
      <div className="flex items-center justify-between gap-4 px-1">
        <div>
          <p className="eyebrow mb-1">{view === "horizon" ? "Kinerja menurut horizon" : "Kinerja menurut periode"}</p>
          <p className="text-xs text-ink/55">{view === "horizon" ? "Rata-rata galat untuk setiap jarak proyeksi." : "Rata-rata MAE pada tiap periode evaluasi."}</p>
        </div>
        <span className="hidden text-[9px] uppercase tracking-[.15em] text-ink/40 sm:inline">{view === "horizon" && metricKey === "bias" ? "Garis nol = tanpa bias" : "Lebih rendah = galat lebih kecil"}</span>
      </div>
      <svg className="mt-5 block h-auto w-full overflow-visible" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Grafik ${view === "horizon" ? metricOptions.find(([key]) => key === metric)?.[1] : "MAE"} untuk ${commodity}; membandingkan ${models.length} model.`}>
        {ticks.map((tick, index) => (
          <g key={`tick-${index}`}>
            <line className="coverage-gridline" x1={plot.left} x2={plot.right} y1={y(tick)} y2={y(tick)} stroke={metricKey === "bias" && Math.abs(tick) < absoluteLimit * .01 ? "#87957d" : "#d7d6cb"} strokeWidth={metricKey === "bias" && Math.abs(tick) < absoluteLimit * .01 ? 1.5 : 1} strokeDasharray={metricKey === "bias" && Math.abs(tick) < absoluteLimit * .01 ? undefined : "3 7"} />
            <text x={plot.left - 12} y={y(tick) + 4} textAnchor="end" fill="#77786d" fontSize="11">{formatMetric(tick, metricKey, true)}</text>
          </g>
        ))}
        {categoryLabels.map((label, index) => (
          <g key={label}>
            <line x1={x(index)} x2={x(index)} y1={plot.bottom} y2={plot.bottom + 5} stroke="#aaa99d" />
            <text x={x(index)} y={plot.bottom + 24} textAnchor="middle" fill="#77786d" fontSize="11">{view === "horizon" ? `H${label}` : label}</text>
          </g>
        ))}
        <line x1={plot.left} x2={plot.right} y1={plot.bottom} y2={plot.bottom} stroke="#aaa99d" />
        {models.map((model) => {
          const modelRows = categoryLabels.map((label) => rows.find((row) => row.model === model && (view === "horizon" ? Number(row.horizon) === label : row.period === label)));
          const points = modelRows.map((row, index) => {
            const value = getMetricValue(row, metricKey);
            return Number.isFinite(value) ? `${x(index)},${y(value)}` : null;
          }).filter(Boolean).join(" ");
          const isAverageWinner = view === "horizon" && performance.meanByCommodity
            .filter((row) => row.commodity === commodity)
            .sort((a, b) => a.mean_mae_1_5 - b.mean_mae_1_5)[0]?.model === model;
          return (
            <g key={model}>
              <polyline data-coverage-line="true" pathLength="1" points={points} fill="none" stroke={modelColors[model] || "#777"} strokeWidth={isAverageWinner ? 4 : 2.3} strokeLinecap="round" strokeLinejoin="round" opacity={isAverageWinner ? 1 : 0.72} />
              {modelRows.map((row, index) => {
                const value = getMetricValue(row, metricKey);
                if (!Number.isFinite(value)) return null;
                const category = view === "horizon" ? `horizon ${row.horizon}` : row.period;
                const count = row.n ? ` · ${row.n} prediksi` : "";
                return <circle className="coverage-point" key={`${model}-${category}`} cx={x(index)} cy={y(value)} r={isAverageWinner ? 5 : 3.5} fill={modelColors[model] || "#777"} stroke="#f3f1e9" strokeWidth="2"><title>{`${model} · ${category}: ${formatMetric(value, metricKey)}${count}`}</title></circle>;
              })}
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-2 border-t border-ink/10 pt-4">
        {models.map((model) => (
          <span key={model} className="inline-flex items-center gap-2 text-[10px] text-ink/60">
            <i className="size-2 rounded-full" style={{ backgroundColor: modelColors[model] || "#777" }} />{model}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function CoverageSection({ meta, formatDate, changeCommodity }) {
  const sectionRef = useRef(null);
  useCoverageMotion(sectionRef);
  const commodities = [...new Set(performance.metrics.map((row) => row.commodity))];
  const models = performance.metadata.candidates;
  const [selectedCommodity, setSelectedCommodity] = useState("Beras Medium I");
  const [view, setView] = useState("horizon");
  const [metric, setMetric] = useState("mae");

  const averageScores = performance.meanByCommodity
    .filter((row) => row.commodity === selectedCommodity)
    .sort((a, b) => a.mean_mae_1_5 - b.mean_mae_1_5);
  const averageWinner = averageScores[0];
  const stability = performance.stability
    .filter((row) => row.commodity === selectedCommodity)
    .sort((a, b) => a.model.localeCompare(b.model));
  const mostWins = Math.max(0, ...stability.map((row) => row.origin_wins));
  const frequentWinners = stability.filter((row) => row.origin_wins === mostWins);
  const arimaFits = performance.convergence.filter((row) => row.commodity === selectedCommodity);
  const arimaConverged = arimaFits.filter((row) => row.converged).length;
  const arimaWarnings = arimaFits.reduce((sum, row) => sum + row.warning_count, 0);
  const finalStrategy = meta?.strategy_by_commodity?.[selectedCommodity];

  const strategyEntries = useMemo(() => Object.entries(meta?.commodities || {}), [meta]);

  return (
    <section ref={sectionRef} id="cakupan" className="coverage-section relative bg-[#e8ebdf] px-5 py-24 text-ink md:px-10 md:py-32">
      <div className="coverage-gradient-bridge" data-coverage-gradient aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-[1440px]">
        <div className="coverage-heading grid gap-10 border-b border-ink/20 pb-12 md:grid-cols-[1fr_.6fr] md:items-end">
          <div><p className="eyebrow text-forest" data-coverage-kicker>05 — Evaluasi kandidat model</p><h2 className="font-editorial text-[clamp(3rem,7vw,7.4rem)] leading-[.9] tracking-[-.05em]" aria-label="Lima bahan. Pilihan modelnya."><span className="coverage-title-line"><span data-coverage-title-line>Lima bahan.</span></span><span className="coverage-title-line"><span data-coverage-title-line><em className="text-forest/65">Pilihan modelnya.</em></span></span></h2></div>
          <div className="coverage-summary md:pb-2"><p className="max-w-sm text-sm leading-6 text-ink/65">Enam kandidat diuji pada lima komoditas. Pilih bahan dan metrik untuk melihat galat menurut jarak proyeksi atau periode evaluasi.</p><div className="mt-7 flex items-baseline gap-3"><span className="coverage-number font-editorial text-6xl text-forest">{commodities.length}</span><span className="text-xs uppercase tracking-[.2em] text-ink/55">komoditas</span><span className="mx-3 h-8 w-px bg-ink/25" /><span className="coverage-number font-editorial text-6xl text-forest">{models.length}</span><span className="text-xs uppercase tracking-[.2em] text-ink/55">kandidat model</span></div></div>
        </div>

        <div className="coverage-controls mt-8 border-b border-ink/15 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Pilih komoditas untuk dibandingkan">
              {commodities.map((commodity) => <button key={commodity} type="button" onClick={() => setSelectedCommodity(commodity)} aria-pressed={selectedCommodity === commodity} className={`coverage-tab ${selectedCommodity === commodity ? "is-active" : ""}`}>{commodity}</button>)}
            </div>
            <div className="flex gap-5" aria-label="Pilih bentuk perbandingan">
              <button type="button" onClick={() => setView("horizon")} aria-pressed={view === "horizon"} className={`coverage-tab ${view === "horizon" ? "is-active" : ""}`}>Horizon 1–5</button>
              <button type="button" onClick={() => { setView("period"); setMetric("mae"); }} aria-pressed={view === "period"} className={`coverage-tab ${view === "period" ? "is-active" : ""}`}>Periode</button>
            </div>
          </div>
        </div>

        <div className="mt-7 grid gap-10 lg:grid-cols-[minmax(0,1.8fr)_minmax(18rem,.72fr)] lg:gap-12">
          <div className="coverage-chart min-w-0">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Pilih metrik">
                {(view === "horizon" ? metricOptions : [["mae", "MAE"]]).map(([key, label]) => <button key={key} type="button" onClick={() => setMetric(key)} aria-pressed={metric === key} className={`coverage-metric ${metric === key ? "is-active" : ""}`}>{label}</button>)}
              </div>
              <span className="text-[9px] uppercase tracking-[.15em] text-ink/40">{view === "horizon" ? "29 origin bergulir · 2020–26" : "Empat periode evaluasi · 2020–26"}</span>
            </div>
            <PerformanceChart commodity={selectedCommodity} metric={metric} view={view} models={models} />
            <p className="mt-4 max-w-3xl text-[10px] leading-5 text-ink/45">MAE/RMSE/Bias dinyatakan sebagai perubahan log kumulatif (%); MAE rupiah memakai Rp/kg. Periode hanya menyediakan MAE (%). Ini eksperimen rolling-origin kandidat, terpisah dari skor holdout strategi Joblib final.</p>
          </div>

          <aside className="coverage-insights">
            <div className="coverage-winner">
              <p className="eyebrow mb-3">MAE terendah · rerata horizon 1–5</p>
              <p className="font-editorial text-4xl leading-none tracking-[-.04em] text-forest">{averageWinner?.model || "—"}</p>
              <p className="mt-2 text-xs text-ink/55">{averageWinner ? formatMetric(averageWinner.mean_mae_1_5 * 100, "mae") : "—"}</p>
              <p className="mt-5 border-t border-ink/15 pt-4 text-[10px] leading-5 text-ink/55"><span className="block text-[9px] uppercase tracking-[.16em] text-ink/40">Terbanyak menang</span><strong className="mr-2 font-medium text-ink">{frequentWinners.map((row) => row.model).join(" · ") || "—"}</strong>{mostWins} dari {frequentWinners[0]?.origins || 0} origin{frequentWinners.length === 1 ? "" : " masing-masing"}</p>
            </div>

            <div className="coverage-win-share">
              <div className="flex items-baseline justify-between gap-3"><p className="eyebrow mb-0">Win share</p><span className="text-[9px] text-ink/40">per origin · h1–5</span></div>
              <div className="mt-4 space-y-3">
                {stability.map((row) => (
                  <div key={row.model}>
                    <div className="mb-1 flex justify-between gap-3 text-[10px]"><span className="text-ink/70">{row.model}</span><span className="tabular-nums text-ink/45">{row.origin_wins}/{row.origins} · {(row.win_share * 100).toFixed(1)}%</span></div>
                    <div className="coverage-share-track h-[3px] bg-ink/10"><div data-share-fill="true" className="coverage-share-fill h-full" style={{ width: `${Math.max(0, row.win_share * 100)}%`, backgroundColor: modelColors[row.model] || "#777" }} /></div>
                  </div>
                ))}
              </div>
            </div>

            <div className="coverage-arima">
              <p className="eyebrow mb-2">Catatan ARIMA · {selectedCommodity}</p>
              <div className="flex items-baseline gap-2"><strong className="font-editorial text-2xl font-normal text-forest">{arimaConverged}/{arimaFits.length}</strong><span className="text-[10px] text-ink/55">fit konvergen</span></div>
              <p className="mt-1 text-[10px] leading-5 text-ink/50">{arimaWarnings} peringatan tercatat; status konvergensi dan peringatan adalah catatan terpisah.</p>
            </div>
          </aside>
        </div>

        <div className="coverage-deployment mt-10 border-t border-ink/20 pt-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3"><div><p className="eyebrow mb-1">Pilihan deployment</p><h3 className="font-editorial text-2xl">Strategi Joblib final</h3></div><p className="max-w-lg text-[10px] leading-5 text-ink/50">Ditetapkan dari data development sebelum 1 Januari 2024. Hasil ini berbeda dari pemenang rata-rata pada eksperimen kandidat di atas. Snapshot data: {meta ? formatDate(meta.last_data_date) : "memuat…"}.</p></div>
          <div className="commodity-grid grid gap-px overflow-hidden rounded-2xl border border-forest/15 bg-forest/15 sm:grid-cols-2 lg:grid-cols-5" data-commodity-grid>
            {strategyEntries.map(([commodityId, name], index) => {
              const modelName = meta?.strategy_by_commodity?.[name] || "Strategi tidak tercatat";
              const arimaConvergedFinal = meta?.arima_convergence?.[name];
              return (
                <button key={commodityId} type="button" onClick={() => { changeCommodity(commodityId); document.getElementById("joblib")?.scrollIntoView({ behavior: "smooth" }); }} className="commodity-tile group flex min-h-48 flex-col justify-between bg-[#f3f1e9] p-5 text-left transition-colors hover:bg-[#dde4d4]">
                  <span className="font-editorial text-lg text-forest/60">0{index + 1}</span><span className="font-editorial text-xl leading-tight text-ink md:text-2xl">{name}</span><span className="mt-5 border-t border-ink/10 pt-3 text-[9px] uppercase tracking-[.12em] text-ink/50">Model joblib</span><strong className="font-editorial text-lg font-normal leading-tight text-forest">{modelName}</strong>{modelName === "ARIMA" && <span className="text-[9px] text-ink/45">Fit final {arimaConvergedFinal === true ? "konvergen" : arimaConvergedFinal === false ? "perlu ditinjau" : "status tidak tersedia"}</span>}<span className="self-end translate-y-1 text-lg text-forest opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100">↗</span>
                </button>
              );
            })}
            {!meta && <div className="col-span-full p-8 text-sm text-ink/60">Daftar model Joblib final muncul setelah backend memuat metadata.</div>}
          </div>
        </div>
      </div>
    </section>
  );
}
