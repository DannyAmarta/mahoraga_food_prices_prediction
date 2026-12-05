import { useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import provinceShapes from "../data/indonesiaProvinceShapes.json";
import provincePrices from "../data/provincePriceSnapshots.json";
import ProvinceHistoryChart from "./ProvinceHistoryChart.jsx";

const horizonResults = {
  1: { model: "LightGBM-Bagging", mae: 0.6705, rmse: 1.0933, observations: "8.597" },
  5: { model: "LightGBM-Bagging", mae: 2.8479, rmse: 3.8455, observations: "8.229" },
  20: { model: "Naive", mae: 9.1654, rmse: 11.8244, observations: "8.201" },
};

const horizons = [1, 5, 20];
const maxMetric = Math.max(...Object.values(horizonResults).flatMap(({ mae, rmse }) => [mae, rmse]));
const commodityOptions = Object.entries(provincePrices.commodities);
const formatRupiah = (value) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(value);
const formatDate = (value) => value ? new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`)) : "Tidak tersedia";
const provinceSeries = (commodityId, provinceName) => {
  const entries = Object.entries(provincePrices.series[commodityId] || {});
  return entries.find(([name]) => name.toLowerCase() === provinceName.toLowerCase())?.[1] || [];
};
const canonicalProvinceName = (name) => ({ "Di Yogyakarta": "DI Yogyakarta", "Dki Jakarta": "DKI Jakarta" }[name] || name);

function lineFor(values) {
  if (values.length < 2) return "";
  const prices = values.map((item) => item.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const spread = max - min || 1;
  return prices.map((price, index) => {
    const x = 4 + (332 * index) / (prices.length - 1);
    const y = 43 - (34 * (price - min)) / spread;
    return `${index ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

function blendColor(amount) {
  const stops = [[222, 233, 220], [229, 196, 113], [207, 112, 77]];
  const scaled = Math.max(0, Math.min(0.999, amount)) * (stops.length - 1);
  const index = Math.floor(scaled);
  const mix = scaled - index;
  const rgb = stops[index].map((value, channel) => Math.round(value + (stops[index + 1][channel] - value) * mix));
  return `rgb(${rgb.join(",")})`;
}

function OdometerPrice({ value }) {
  const digitsRef = useRef(null);
  const firstPaintRef = useRef(true);
  const formatted = formatRupiah(value);

  useEffect(() => {
    const columns = gsap.utils.toArray("[data-odometer-digit]", digitsRef.current);
    if (!columns.length) return undefined;
    const positions = columns.map((column) => -Number(column.dataset.odometerDigit) * 10);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (firstPaintRef.current || reduceMotion) {
      gsap.set(columns, { yPercent: (index) => positions[index] });
      firstPaintRef.current = false;
      return undefined;
    }
    const tween = gsap.to(columns, { yPercent: (index) => positions[index], duration: 0.64, stagger: { each: 0.025, from: "end" }, ease: "power3.inOut", overwrite: true });
    return () => tween.kill();
  }, [formatted]);

  return (
    <strong className="mt-4 block whitespace-nowrap font-editorial text-[clamp(2.2rem,3.5vw,3.2rem)] font-normal tracking-[-.045em] text-forest" data-inspector-reveal>
      <span className="sr-only">Rp {formatted} per kilogram</span>
      <span aria-hidden="true">Rp </span>
      <span ref={digitsRef} className="odometer-digits" aria-hidden="true">
        {Array.from(formatted).map((character, index) => /\d/.test(character) ? (
          <span className="odometer-window" key={index}>
            <span className="odometer-column" data-odometer-digit={character}>
              {Array.from({ length: 10 }, (_, digit) => <i key={digit}>{digit}</i>)}
            </span>
          </span>
        ) : <span className="odometer-separator" key={index}>{character}</span>)}
      </span>
      <span className="ml-2 font-sans text-xs tracking-normal text-ink/45" aria-hidden="true">/ kg</span>
    </strong>
  );
}

export default function ResearchMap({ province: selectedProvince, onProvinceChange, activeCommodityId, onCommodityChange } = {}) {
  const [localCommodityId, setLocalCommodityId] = useState(commodityOptions[0]?.[0] || "");
  const [localProvince, setLocalProvince] = useState("DKI Jakarta");
  const commodityId = activeCommodityId || localCommodityId;
  const province = selectedProvince || localProvince;
  const changeProvince = (name) => {
    setLocalProvince(name);
    onProvinceChange?.(name);
  };
  const changeCommodity = (id) => {
    setLocalCommodityId(id);
    onCommodityChange?.(id);
  };
  const [isFocused, setIsFocused] = useState(false);
  const [activeHorizon, setActiveHorizon] = useState(5);
  const mapGroupRef = useRef(null);
  const mapRevealRectRef = useRef(null);
  const historyPathRef = useRef(null);
  const hasInspectorSelectionRef = useRef(false);
  const hasHorizonChangedRef = useRef(false);
  const horizonIndicatorRef = useRef(null);
  const horizonTabsRef = useRef(null);
  const cameraRef = useRef({ x: 0, y: 0, scale: 1 });
  const cameraTweenRef = useRef(null);

  useEffect(() => {
    const rect = mapRevealRectRef.current;
    if (!rect || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const reveal = gsap.fromTo(rect, { attr: { width: 0 } }, {
      attr: { width: 680 },
      ease: "none",
      scrollTrigger: { trigger: rect.ownerSVGElement, start: "top 82%", end: "top 38%", scrub: 0.75, invalidateOnRefresh: true },
    });
    return () => reveal.kill();
  }, []);

  useEffect(() => {
    if (!hasInspectorSelectionRef.current) {
      hasInspectorSelectionRef.current = true;
      return undefined;
    }
    const scope = document.querySelector("[data-map-inspector]");
    const entries = scope ? gsap.utils.toArray("[data-inspector-reveal]", scope) : [];
    if (entries.length && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.fromTo(entries, { y: 12, autoAlpha: 0, filter: "blur(2px)" }, { y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.46, stagger: 0.045, ease: "power3.out", overwrite: true, clearProps: "filter,transform" });
    }
    const path = historyPathRef.current;
    if (path && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const length = path.getTotalLength();
      gsap.fromTo(path, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: 0.7, ease: "power2.out", overwrite: true });
    }
    return undefined;
  }, [province, commodityId]);

  useEffect(() => {
    const activeButton = horizonTabsRef.current?.querySelector("[aria-pressed='true']");
    const indicator = horizonIndicatorRef.current;
    if (!activeButton || !indicator) return undefined;
    const positionIndicator = (animate) => {
      const next = { x: activeButton.offsetLeft, width: activeButton.offsetWidth };
      if (animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.to(indicator, { ...next, duration: 0.42, ease: "power3.inOut", overwrite: true });
      else gsap.set(indicator, next);
    };
    positionIndicator(indicator.dataset.initialized === "true");
    indicator.dataset.initialized = "true";
    const handleResize = () => positionIndicator(false);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [activeHorizon]);

  useEffect(() => {
    if (!hasHorizonChangedRef.current) {
      hasHorizonChangedRef.current = true;
      return undefined;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const values = gsap.utils.toArray("[data-horizon-value]", document.querySelector("[data-horizon-readout]"));
    const tween = gsap.fromTo(values, { y: 12, autoAlpha: 0.25, filter: "blur(2px)" }, { y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.42, stagger: 0.05, ease: "power3.out", overwrite: true, clearProps: "filter,transform" });
    return () => tween.kill();
  }, [activeHorizon]);

  useEffect(() => () => cameraTweenRef.current?.kill(), []);

  const currentProvinceData = provinceSeries(commodityId, province);
  const latest = currentProvinceData.at(-1);
  const recent = currentProvinceData.slice(-35);
  const mapValues = useMemo(() => provinceShapes.map((shape) => {
    const name = canonicalProvinceName(shape.name);
    const series = provinceSeries(commodityId, name);
    return { ...shape, name, series, latest: series.at(-1) };
  }), [commodityId]);
  const newestDate = mapValues.map((item) => item.latest?.date).filter(Boolean).sort().at(-1);
  const cutoff = newestDate ? new Date(`${newestDate}T00:00:00Z`) : null;
  if (cutoff) cutoff.setUTCDate(cutoff.getUTCDate() - 90);
  const freshValues = mapValues.filter((item) => item.latest && new Date(`${item.latest.date}T00:00:00Z`) >= cutoff);
  const numericPrices = freshValues.map((item) => item.latest.price);
  const minPrice = numericPrices.length ? Math.min(...numericPrices) : 0;
  const maxPrice = numericPrices.length ? Math.max(...numericPrices) : 0;
  const freshProvinceCount = freshValues.length;
  const selectedDateIsFresh = latest && cutoff && new Date(`${latest.date}T00:00:00Z`) >= cutoff;
  const priceRank = selectedDateIsFresh ? [...freshValues].sort((a, b) => b.latest.price - a.latest.price).findIndex((item) => item.name.toLowerCase() === province.toLowerCase()) + 1 : null;
  const selectedDelta = recent.length > 1 ? ((latest.price / recent[0].price) - 1) * 100 : null;
  const selectedCommodity = provincePrices.commodities[commodityId] || "Komoditas";
  const selectedHorizon = horizonResults[activeHorizon];
  const shapeByProvince = Object.fromEntries(mapValues.map((item) => [item.name.toLowerCase(), item]));

  const getFill = (shape) => {
    const item = shapeByProvince[shape.name.toLowerCase()];
    if (!item?.latest) return "#e7e5de";
    if (!cutoff || new Date(`${item.latest.date}T00:00:00Z`) < cutoff) return "#b9c1bc";
    const range = maxPrice - minPrice || 1;
    return blendColor((item.latest.price - minPrice) / range);
  };

  const animateCamera = (next) => {
    cameraTweenRef.current?.kill();
    cameraTweenRef.current = gsap.to(cameraRef.current, {
      ...next,
      duration: 0.82,
      ease: "power3.inOut",
      overwrite: true,
      onUpdate: () => {
        const { x, y, scale } = cameraRef.current;
        mapGroupRef.current?.setAttribute("transform", `translate(${x} ${y}) scale(${scale})`);
      },
    });
  };

  const focusProvince = (name, event) => {
    changeProvince(name);
    const bounds = event.currentTarget.getBBox();
    if (!bounds.width || !bounds.height) return;

    const scale = Math.max(1.7, Math.min(3.6, 252 / bounds.width, 170 / bounds.height));
    animateCamera({
      x: 340 - (bounds.x + bounds.width / 2) * scale,
      y: 225 - (bounds.y + bounds.height / 2) * scale,
      scale,
    });
    setIsFocused(true);
  };

  const adjustZoom = (amount) => {
    const current = cameraRef.current;
    const scale = Math.max(1, Math.min(4, Number((current.scale + amount).toFixed(2))));
    const ratio = scale / current.scale;
    animateCamera({
      x: 340 - (340 - current.x) * ratio,
      y: 225 - (225 - current.y) * ratio,
      scale,
    });
    setIsFocused(scale > 1);
  };

  const resetCamera = () => {
    animateCamera({ x: 0, y: 0, scale: 1 });
    setIsFocused(false);
  };

  return (
    <section id="peta" className="research-map-section px-5 pb-24 pt-8 md:px-10 md:pb-32 md:pt-10" data-map-section>
      <div className="mx-auto max-w-[1440px]">
        <div className="grid gap-8 md:grid-cols-[1fr_.55fr] md:items-end" data-map-intro>
          <div>
            <p className="eyebrow map-kicker" data-map-kicker><span className="map-kicker-line" data-map-kicker-line /><span data-map-kicker-text>02 — Sebaran harga</span></p>
            <h2 className="map-title font-editorial text-[clamp(2.8rem,6.5vw,6.8rem)] leading-[.92] tracking-[-.05em]" data-map-title>
              <span className="map-title-line"><span data-map-title-first>Satu komoditas,</span></span>
              <span className="map-title-line map-title-line-accent"><em className="text-forest/55"><span data-map-title-second>banyak harga.</span></em></span>
            </h2>
          </div>
          <p className="map-description max-w-md pb-2 text-sm leading-6 text-ink/65" data-map-description>
            <span className="map-copy-line"><span data-map-copy-first>Telusuri catatan harga terakhir antarprovinsi.</span></span>
            <span className="map-copy-line"><span data-map-copy-second>Pilih wilayah untuk melihat harga, tanggal pencatatan, dan riwayatnya.</span></span>
          </p>
        </div>

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(250px,300px)] lg:gap-9" data-map-layout>
          <div data-map-visual>
            <div className="map-canvas relative overflow-hidden bg-[#dce4e2]">
              <div className="absolute right-3 top-3 z-10 flex items-center gap-1 border border-ink/15 bg-paper/85 p-1 backdrop-blur-sm md:right-5 md:top-5">
                {isFocused && <button type="button" onClick={resetCamera} className="map-reset-button px-2 text-[10px] uppercase tracking-[.1em]" aria-label="Tampilkan seluruh peta">Seluruh peta</button>}
                <button type="button" onClick={() => adjustZoom(0.25)} disabled={cameraRef.current.scale >= 4} className="map-zoom-button" aria-label="Perbesar peta">+</button>
                <button type="button" onClick={() => adjustZoom(-0.25)} disabled={cameraRef.current.scale <= 1} className="map-zoom-button" aria-label="Perkecil peta">−</button>
              </div>
              <div className="map-artwork aspect-[1.52] overflow-hidden">
                <svg viewBox="0 0 680 450" className="province-map h-full w-full" role="group" aria-label={`Peta harga ${selectedCommodity} di Indonesia`}>
                  <defs><clipPath id="map-meridian-clip"><rect ref={mapRevealRectRef} data-map-reveal-rect="true" x="0" y="0" width="680" height="450" /></clipPath></defs>
                  <g ref={mapGroupRef} clipPath="url(#map-meridian-clip)" transform="translate(0 0) scale(1)">
                    {mapValues.map((shape) => {
                      const selected = shape.name.toLowerCase() === province.toLowerCase();
                      const price = shape.latest?.price;
                      const dateLabel = shape.latest ? formatDate(shape.latest.date) : "Data tidak tersedia";
                      const chooseProvince = (event) => focusProvince(shape.name, event);
                      return <path key={shape.name} d={shape.path} fill={getFill(shape)} stroke={selected ? "#405d49" : "#fff"} strokeWidth={selected ? 1.55 : 1.05} vectorEffect="non-scaling-stroke" className={`province-shape ${selected ? "is-selected" : ""}`} role="button" tabIndex="0" aria-pressed={selected} aria-label={`${shape.name}, ${price ? `Rp ${formatRupiah(price)} per kilogram pada ${dateLabel}` : dateLabel}`} onClick={chooseProvince} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); chooseProvince(event); } }}><title>{shape.name}{price ? ` · Rp ${formatRupiah(price)}/kg · ${dateLabel}` : " · Data tidak tersedia"}</title></path>;
                    })}
                  </g>
                </svg>
              </div>
              <div className="map-legend flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 px-4 py-3 text-[10px] text-ink/60 md:px-6" data-map-legend>
                <div className="flex items-center gap-2"><span data-map-legend-label>Lebih rendah</span><span className="map-price-gradient h-2 w-24" data-map-price-gradient /><span data-map-legend-label>Lebih tinggi</span></div>
                <span data-map-count>{freshProvinceCount} wilayah · catatan ≤ 90 hari</span>
              </div>
            </div>
            <p className="map-data-note mt-3 max-w-3xl text-[10px] leading-5 text-ink/50" data-map-note>Warna menunjukkan harga terakhir yang tercatat. Abu-abu menandakan data lebih lama dari 90 hari atau belum tersedia; tanggal observasi provinsi dapat berbeda.</p>
            <ProvinceHistoryChart province={province} />
          </div>

          <aside className="map-inspector border-t border-ink/15 pt-5 lg:sticky lg:top-24 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0" aria-live="polite" data-map-inspector>
            <p id="map-commodity-label" className="block text-[10px] uppercase tracking-[.16em] text-ink/50" data-inspector-label>Komoditas</p>
            <details className="map-commodity-control map-commodity-dropdown mt-1">
              <summary className="map-commodity-summary">
                <span className="min-w-0 truncate font-editorial text-lg text-ink">{selectedCommodity}</span>
                <span className="map-commodity-chevron shrink-0" aria-hidden="true">⌄</span>
              </summary>
              <div className="map-commodity-options mt-2" role="listbox" aria-labelledby="map-commodity-label">
                {commodityOptions.map(([id, name], index) => {
                  const selected = id === commodityId;
                  return <button key={id} type="button" role="option" aria-selected={selected} className={`map-commodity-option ${selected ? "is-selected" : ""}`} onClick={(event) => {
                    changeCommodity(id);
                    event.currentTarget.closest("details")?.removeAttribute("open");
                  }}>
                    <span className="map-commodity-number">{String(index + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1">{name}</span>
                    <span className="map-commodity-check" aria-hidden="true">{selected ? "✓" : ""}</span>
                  </button>;
                })}
              </div>
            </details>

            <div className="mt-7" data-inspector-content>
              <span className="text-[10px] uppercase tracking-[.16em] text-ink/50" data-inspector-reveal>Provinsi terpilih</span>
              <h3 className="mt-1 font-editorial text-3xl leading-[1.05] md:text-4xl" data-inspector-reveal>{province}</h3>
              {latest ? <>
                <span className="inspector-meridian" aria-hidden="true" data-inspector-reveal />
                <OdometerPrice value={latest.price} />
                <p className="mt-1 text-xs text-ink/55" data-inspector-reveal>Tercatat {formatDate(latest.date)}{!selectedDateIsFresh && <span className="ml-2 text-[#87533c]">· data lebih lama</span>}</p>

                <div className="mt-5 grid grid-cols-2 gap-3 border-y border-ink/15 py-3" data-inspector-reveal>
                  <div><span className="block text-[9px] uppercase tracking-[.12em] text-ink/45">Peringkat harga*</span><strong className="mt-1 block font-editorial text-2xl font-normal">{priceRank ? `${priceRank} / ${freshProvinceCount}` : "—"}</strong></div>
                  <div><span className="block text-[9px] uppercase tracking-[.12em] text-ink/45">Awal ke akhir*</span><strong className="mt-1 block font-editorial text-2xl font-normal">{selectedDelta === null ? "—" : `${selectedDelta > 0 ? "+" : ""}${selectedDelta.toFixed(1)}%`}</strong></div>
                </div>

                <div className="mt-4" data-inspector-reveal>
                  <div className="mb-1 flex items-baseline justify-between gap-2"><h4 className="font-editorial text-lg">Riwayat harga</h4><span className="text-[9px] text-ink/45">{recent.length} observasi</span></div>
                  <svg viewBox="0 0 340 50" className="h-auto w-full overflow-visible" role="img" aria-label={`Riwayat harga ${selectedCommodity} di ${province}`}>
                    <line x1="4" y1="43" x2="336" y2="43" stroke="#d9d8d0" strokeWidth="1" />
                    {recent.length > 1 && <path ref={historyPathRef} data-history-line d={lineFor(recent)} fill="none" stroke="#52725c" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />}
                    {latest && <circle cx="336" cy={recent.length > 1 ? Number(lineFor(recent).split(" ").at(-1).split(",")[1]) : 24} r="3" fill="#c77551" />}
                  </svg>
                  <div className="mt-1 flex justify-between text-[9px] text-ink/45"><span>{formatDate(recent[0]?.date)}</span><span>{formatDate(latest.date)}</span></div>
                </div>
                <p className="mt-4 text-[9px] leading-4 text-ink/45" data-inspector-reveal>*Peringkat memakai provinsi dengan data ≤ 90 hari. Perubahan membandingkan observasi pertama dan terakhir pada grafik.</p>
              </> : <p className="mt-4 text-sm leading-6 text-ink/55" data-inspector-reveal>Belum ada catatan harga untuk {selectedCommodity} di {province}.</p>}
            </div>
          </aside>
        </div>

        <section className="horizon-research relative mt-20 border-t border-ink/15 pt-10 md:mt-28 md:pt-14" aria-labelledby="horizon-title" data-horizon-results>
          <span className="meridian-bridge" aria-hidden="true" data-meridian-bridge />
          <div className="grid gap-8 md:grid-cols-[.9fr_1.1fr] md:items-end">
            <div>
              <p className="eyebrow horizon-kicker" data-horizon-kicker>Evaluasi riset · nasional</p>
              <h3 id="horizon-title" className="horizon-title font-editorial text-[clamp(2.5rem,5vw,4.5rem)] leading-[.95] tracking-[-.04em]" data-horizon-title>
                <span className="horizon-title-line"><span data-horizon-title-first>Tiga jarak</span></span>
                <span className="horizon-title-line"><em className="text-forest/55"><span data-horizon-title-second>pandang.</span></em></span>
              </h3>
            </div>
            <p className="horizon-description max-w-xl text-sm leading-6 text-ink/60" data-horizon-description>Perbandingan eksperimen direct forecast pada lima komoditas. Pilih horizon untuk membaca metrik dan model terbaiknya.</p>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(250px,.75fr)] lg:items-center">
            <div>
              <div className="horizon-chart-legend mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] text-ink/55" aria-hidden="true" data-horizon-legend><span className="flex items-center gap-2"><i className="size-2.5 bg-forest" />MAE</span><span className="flex items-center gap-2"><i className="size-2.5 bg-[#c77551]" />RMSE</span><span>Perubahan log kumulatif · %</span></div>
              <svg viewBox="0 0 720 230" className="h-auto w-full" data-horizon-chart role="img" aria-label={`Perbandingan MAE dan RMSE untuk horizon 1, 5, dan 20 hari. Horizon aktif ${activeHorizon} hari.`}>
                {[0, 6, 12].map((tick) => {
                  const y = 174 - (tick / 12) * 142;
                  return <g key={tick}><line className="horizon-gridline" x1="54" y1={y} x2="698" y2={y} stroke="#d8d6cd" strokeWidth="1" /><text x="42" y={y + 4} textAnchor="end" fill="#89877e" fontSize="10">{tick}%</text></g>;
                })}
                {horizons.map((days, index) => {
                  const result = horizonResults[days];
                  const center = 155 + index * 220;
                  const maeHeight = (result.mae / 12) * 142;
                  const rmseHeight = (result.rmse / 12) * 142;
                  const active = activeHorizon === days;
                  return <g key={days} className="horizon-chart-group" opacity={active ? 1 : 0.55}>
                    <rect className="horizon-bar" x={center - 31} y={174 - maeHeight} width="26" height={maeHeight} fill="#294936" />
                    <rect className="horizon-bar" x={center + 5} y={174 - rmseHeight} width="26" height={rmseHeight} fill="#c77551" />
                    <text x={center} y="198" textAnchor="middle" fill={active ? "#294936" : "#65645d"} fontSize="13" fontFamily="Georgia, serif">{days} hari</text>
                    <text x={center} y="216" textAnchor="middle" fill="#89877e" fontSize="9">{result.model}</text>
                  </g>;
                })}
              </svg>
              <div ref={horizonTabsRef} className="horizon-tabs relative mt-1 flex flex-wrap gap-2" role="group" aria-label="Pilih horizon evaluasi">
                {horizons.map((days) => <button key={days} type="button" data-horizon-option onClick={() => setActiveHorizon(days)} aria-pressed={activeHorizon === days} className={`horizon-tab ${activeHorizon === days ? "is-active" : ""}`}>{days} hari</button>)}
                <span ref={horizonIndicatorRef} className="horizon-indicator" aria-hidden="true" />
              </div>
            </div>

            <div className="horizon-readout border-t border-ink/15 pt-5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0" aria-live="polite" data-horizon-readout>
              <div className="flex items-baseline justify-between gap-4"><span className="text-[10px] uppercase tracking-[.16em] text-ink/45">Horizon terpilih</span><strong className="font-editorial text-3xl font-normal text-forest" data-horizon-value>{activeHorizon} hari</strong></div>
              <div className="mt-5 grid grid-cols-2 gap-4 border-y border-ink/15 py-4">
                <div><span className="block text-[10px] uppercase tracking-[.13em] text-ink/45">MAE</span><strong className="mt-1 block font-editorial text-3xl font-normal" data-horizon-value>{selectedHorizon.mae.toFixed(2)}%</strong></div>
                <div><span className="block text-[10px] uppercase tracking-[.13em] text-ink/45">RMSE</span><strong className="mt-1 block font-editorial text-3xl font-normal" data-horizon-value>{selectedHorizon.rmse.toFixed(2)}%</strong></div>
              </div>
              <p className="mt-4 text-xs leading-5 text-ink/60" data-horizon-value>Model terbaik rata-rata <strong className="font-medium text-forest">{selectedHorizon.model}</strong><br />{selectedHorizon.observations} prediksi historis</p>
            </div>
          </div>
          <p className="mt-5 max-w-4xl text-[10px] leading-5 text-ink/45">MAE/RMSE adalah persentase perubahan log kumulatif, bukan rupiah. Ringkasan mencakup lima komoditas. Evaluasi nasional ini berbeda dari prediksi Joblib langsung dan bukan ramalan harga per provinsi.</p>
        </section>
      </div>
    </section>
  );
}
