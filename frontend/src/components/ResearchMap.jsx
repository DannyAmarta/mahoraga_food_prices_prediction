import { useMemo, useState } from "react";
import provinceShapes from "../data/indonesiaProvinceShapes.json";
import provincePrices from "../data/provincePriceSnapshots.json";

const horizonResults = {
  1: { model: "LightGBM-Bagging", mae: 0.6705, rmse: 1.0933, observations: "8.597" },
  5: { model: "LightGBM-Bagging", mae: 2.8479, rmse: 3.8455, observations: "8.229" },
  20: { model: "Naive", mae: 9.1654, rmse: 11.8244, observations: "8.201" },
};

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
    const x = 8 + (324 * index) / (prices.length - 1);
    const y = 88 - (72 * (price - min)) / spread;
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

export default function ResearchMap() {
  const [commodityId, setCommodityId] = useState(commodityOptions[0]?.[0] || "");
  const [province, setProvince] = useState("DKI Jakarta");
  const [zoom, setZoom] = useState(1);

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
  const shapeByProvince = Object.fromEntries(mapValues.map((item) => [item.name.toLowerCase(), item]));
  const getFill = (shape) => {
    const item = shapeByProvince[shape.name.toLowerCase()];
    if (!item?.latest) return "#e7e5de";
    if (!cutoff || new Date(`${item.latest.date}T00:00:00Z`) < cutoff) return "#b9c1bc";
    const range = maxPrice - minPrice || 1;
    return blendColor((item.latest.price - minPrice) / range);
  };

  return (
    <section id="peta" className="research-map-section px-5 py-24 md:px-10 md:py-36" data-map-section>
      <div className="mx-auto max-w-[1440px]">
        <div className="grid gap-10 md:grid-cols-[1fr_.55fr] md:items-end">
          <div><p className="eyebrow">02 — Peta harga · 34 provinsi</p><h2 className="font-editorial text-[clamp(2.8rem,6.5vw,6.8rem)] leading-[.92] tracking-[-.05em]">Baca harga<br /><em className="text-forest/55">antarwilayah.</em></h2></div>
          <p className="max-w-md pb-2 text-sm leading-6 text-ink/65">Pilih komoditas, lalu klik satu provinsi untuk melihat harga terakhir tercatat dan riwayat pengamatan. Warna membandingkan data yang masih berdekatan tanggalnya.</p>
        </div>

        <div className="mt-12 grid gap-5 xl:grid-cols-[1.35fr_.65fr]">
          <div className="overflow-hidden rounded-[1.8rem] border border-ink/10 bg-white shadow-[0_18px_50px_rgba(32,47,40,.08)]" data-map-visual>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/10 px-5 py-5 md:px-7">
              <label className="block min-w-52 flex-1"><span className="block text-[9px] uppercase tracking-[.17em] text-ink/45">Pilih komoditas</span><select value={commodityId} onChange={(event) => setCommodityId(event.target.value)} className="mt-2 w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm outline-none focus:border-forest">{commodityOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
              <div className="flex items-center gap-2 text-[10px] text-ink/50"><span className="size-2 rounded-full bg-forest" />{freshProvinceCount} wilayah dengan catatan ≤ 90 hari dari tanggal terbaru</div>
            </div>

            <div className="relative overflow-hidden bg-[#dce4e2] p-3 md:p-5">
              <div className="absolute right-6 top-6 z-10 flex flex-col overflow-hidden rounded-lg border border-ink/15 bg-white shadow-sm">
                <button type="button" onClick={() => setZoom((value) => Math.min(2.6, Number((value + 0.25).toFixed(2))))} disabled={zoom >= 2.6} className="map-zoom-button" aria-label="Perbesar peta">+</button>
                <button type="button" onClick={() => setZoom((value) => Math.max(1, Number((value - 0.25).toFixed(2))))} disabled={zoom <= 1} className="map-zoom-button border-t border-ink/10" aria-label="Perkecil peta">−</button>
              </div>
              <div className="aspect-[1.52] overflow-hidden rounded-[1.2rem]">
                <svg viewBox="0 0 680 450" className="province-map h-full w-full" role="group" aria-label={`Peta harga ${selectedCommodity} di Indonesia`}>
                  <g style={{ transform: `scale(${zoom})`, transformOrigin: "340px 225px", transition: "transform .25s ease" }}>
                    {mapValues.map((shape) => {
                      const selected = shape.name.toLowerCase() === province.toLowerCase();
                      const price = shape.latest?.price;
                      const dateLabel = shape.latest ? formatDate(shape.latest.date) : "Data tidak tersedia";
                      return <path key={shape.name} d={shape.path} fill={getFill(shape)} stroke={selected ? "#244a39" : "#fff"} strokeWidth={selected ? 2.4 : 1.1} vectorEffect="non-scaling-stroke" className={`province-shape ${selected ? "is-selected" : ""}`} role="button" tabIndex="0" aria-pressed={selected} aria-label={`${shape.name}, ${price ? `Rp ${formatRupiah(price)} per kilogram pada ${dateLabel}` : dateLabel}`} onClick={() => setProvince(shape.name)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setProvince(shape.name); } }}><title>{shape.name}{price ? ` · Rp ${formatRupiah(price)}/kg · ${dateLabel}` : " · Data tidak tersedia"}</title></path>;
                    })}
                  </g>
                </svg>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1 text-[10px] text-ink/55">
                <div className="flex items-center gap-2"><span>Lebih rendah</span><span className="map-price-gradient h-2 w-28 rounded-full" /><span>Lebih tinggi</span></div>
                <div className="flex flex-wrap gap-x-4 gap-y-1"><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#b9c1bc]" />Data lebih lama</span><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[#e7e5de]" />Belum ada data</span></div>
              </div>
            </div>
            <p className="px-5 pb-5 text-[10px] leading-5 text-ink/45 md:px-7">Warna menunjukkan harga terakhir yang tercatat. Untuk menjaga perbandingan, warna abu-abu menandakan pembaruan lebih dari 90 hari dari tanggal terbaru pada komoditas ini. Tanggal observasi provinsi dapat berbeda.</p>
          </div>

          <aside className="overflow-hidden rounded-[1.8rem] border border-ink/10 bg-[#f1f0e9]">
            <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5"><div><span className="text-[9px] uppercase tracking-[.18em] text-ink/45">Analisis provinsi</span><h3 className="mt-1 font-editorial text-3xl leading-none">{province}</h3></div><span className="grid size-10 place-items-center rounded-full bg-forest/10 text-forest" aria-hidden="true">↗</span></div>
            <div className="p-6">
              {latest ? <>
                <span className="text-[9px] uppercase tracking-[.16em] text-ink/45">{selectedCommodity}</span>
                <strong className="mt-2 block font-editorial text-5xl font-normal tracking-[-.04em] text-forest">Rp {formatRupiah(latest.price)}<span className="ml-2 font-sans text-xs tracking-normal text-ink/45">/ kg</span></strong>
                <p className="mt-2 text-xs text-ink/55">Terakhir tercatat {formatDate(latest.date)}{!selectedDateIsFresh && <span className="ml-2 rounded-full bg-[#ead7c8] px-2 py-1 text-[9px] text-[#87533c]">data lebih lama</span>}</p>
                <div className="mt-5 grid grid-cols-2 gap-3 border-y border-ink/10 py-4">
                  <div><span className="block text-[9px] uppercase tracking-[.14em] text-ink/45">Urutan harga*</span><strong className="mt-1 block font-editorial text-2xl font-normal">{priceRank ? `${priceRank} / ${freshProvinceCount}` : "—"}</strong></div>
                  <div><span className="block text-[9px] uppercase tracking-[.14em] text-ink/45">Perubahan grafik*</span><strong className="mt-1 block font-editorial text-2xl font-normal">{selectedDelta === null ? "—" : `${selectedDelta > 0 ? "+" : ""}${selectedDelta.toFixed(1)}%`}</strong></div>
                </div>
                <div className="mt-5"><div className="mb-2 flex items-center justify-between"><h4 className="font-editorial text-xl">Riwayat harga</h4><span className="text-[9px] uppercase tracking-[.12em] text-ink/45">35 observasi terakhir</span></div>
                  <svg viewBox="0 0 340 100" className="h-auto w-full overflow-visible rounded-xl bg-white p-3" role="img" aria-label={`Riwayat harga ${selectedCommodity} di ${province}`}>
                    {[22, 50, 78].map((y) => <line key={y} x1="8" y1={y} x2="332" y2={y} stroke="#e8e7df" strokeWidth="1" />)}
                    {recent.length > 1 && <path d={lineFor(recent)} fill="none" stroke="#477052" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
                    {latest && <circle cx="332" cy={recent.length > 1 ? Number(lineFor(recent).split(" ").at(-1).split(",")[1]) : 50} r="4" fill="#d07852" />}
                  </svg>
                  <div className="mt-2 flex justify-between text-[9px] text-ink/45"><span>{formatDate(recent[0]?.date)}</span><span>{formatDate(latest.date)}</span></div>
                </div>
              </> : <div className="grid min-h-72 place-items-center text-center text-sm text-ink/55">Belum ada catatan harga untuk {selectedCommodity} di {province}.</div>}
              <p className="mt-5 text-[9px] leading-5 text-ink/45">*Urutan membandingkan wilayah dengan data ≤ 90 hari. Perubahan grafik membandingkan observasi pertama dan terakhir yang ditampilkan; jarak waktunya mengikuti ketersediaan data.</p>
            </div>
          </aside>
        </div>

        <div className="mt-16 border-t border-ink/15 pt-10">
          <div className="grid gap-8 md:grid-cols-[.8fr_1.2fr] md:items-end"><div><p className="eyebrow">Evaluasi riset · nasional</p><h3 className="font-editorial text-4xl leading-[.98] md:text-5xl">Tiga jarak pandang.</h3></div><p className="max-w-xl text-xs leading-6 text-ink/60">MAE dan RMSE di bawah merangkum lima komoditas pada eksperimen direct forecast. Angka ini bukan ramalan provinsi dan berbeda dari prediksi Joblib 1–5 hari di bagian berikutnya.</p></div>
          <div className="mt-7 grid gap-3 md:grid-cols-3" data-horizon-results>
            {[1, 5, 20].map((days) => {
              const result = horizonResults[days];
              return <article key={days} className="horizon-result-card rounded-[1.35rem] border border-ink/10 bg-white p-5 md:p-6"><div className="flex items-baseline justify-between"><span className="text-[9px] uppercase tracking-[.18em] text-ink/45">Direct forecast</span><strong className="font-editorial text-3xl font-normal text-forest">{days} hari</strong></div><div className="mt-6 grid grid-cols-2 gap-3"><div><span className="block text-[9px] uppercase tracking-[.12em] text-ink/45">MAE</span><strong className="mt-1 block font-editorial text-2xl font-normal">{result.mae.toFixed(2)}%</strong></div><div><span className="block text-[9px] uppercase tracking-[.12em] text-ink/45">RMSE</span><strong className="mt-1 block font-editorial text-2xl font-normal">{result.rmse.toFixed(2)}%</strong></div></div><p className="mt-5 border-t border-ink/10 pt-3 text-[10px] leading-5 text-ink/55">Model terbaik rata-rata: <span className="font-medium text-forest">{result.model}</span></p></article>;
            })}
          </div>
          <p className="mt-4 text-[9px] leading-5 text-ink/45">MAE/RMSE adalah persentase perubahan log kumulatif, bukan rupiah. Ringkasan mencakup lima komoditas; jumlah prediksi total masing-masing: h1 8.597, h5 8.229, h20 8.201.</p>
        </div>
      </div>
    </section>
  );
}
