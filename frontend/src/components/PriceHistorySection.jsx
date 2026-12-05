import { useState } from "react";
import historical from "../data/provinceHistoricalMonthly.json";
import CommoditySelect from "./CommoditySelect.jsx";
import PriceHistoryChart from "./PriceHistoryChart.jsx";

const commodityOptions = Object.entries(historical.commodities).map(([id, name], index) => ({ id, name, number: index + 1 }));
const provincesInDataset = Object.keys(historical.series.com_3 || {});

export default function PriceHistorySection() {
  const [commodityId, setCommodityId] = useState("com_3");
  const commodityName = historical.commodities[commodityId] || historical.commodities.com_3;
  const selectedSeries = historical.series[commodityId] || {};
  const provinces = provincesInDataset.map((name) => ({
    name,
    values: selectedSeries[name] || Array(historical.periods.length).fill(null),
  }));
  return (
    <section id="riwayat" className="price-history-panel px-5 py-20 md:px-10 md:py-28" aria-labelledby="province-comparison-title">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid gap-8 border-b border-ink/15 pb-8 md:grid-cols-[1fr_.55fr] md:items-end md:pb-12">
          <div><p className="eyebrow">07 — Perbandingan antardaerah</p><h2 className="font-editorial text-[clamp(2.8rem,6.3vw,6.4rem)] leading-[.92] tracking-[-.05em]">Satu komoditas,<br /><em className="text-forest/55">34 provinsi.</em></h2></div>
          <p className="max-w-md pb-1 text-sm leading-6 text-ink/60">Pilih komoditas untuk membandingkan riwayat harganya di seluruh 34 provinsi.</p>
        </div>
        <div className="pt-8 md:pt-10">
          <div className="mb-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(15rem,.42fr)] md:items-end">
            <div><p className="eyebrow mb-2">Perbandingan antardaerah</p><h3 id="province-comparison-title" className="font-editorial text-2xl tracking-[-.035em] md:text-4xl">{commodityName} · {provinces.length} provinsi</h3></div>
            <div><label id="province-commodity-label" className="block text-[9px] uppercase tracking-[.18em] text-ink/50">Komoditas yang dibandingkan</label><CommoditySelect id="province-commodity" labelId="province-commodity-label" value={commodityId} options={commodityOptions} onChange={setCommodityId} /></div>
          </div>
          <div className="mb-4 flex items-center gap-2 text-[10px] text-ink/55"><span className="h-[2px] w-7 bg-forest/55" /><span>Satu garis mewakili satu provinsi</span></div>
          <PriceHistoryChart key={commodityId} periods={historical.periods} series={provinces} label={`Perbandingan riwayat ${commodityName} untuk ${provinces.length} provinsi`} />
          <p className="mt-3 text-[10px] leading-5 text-ink/45">Sumber: catatan harga provinsi. Nilai bulanan memakai observasi terakhir yang tersedia pada bulan itu; titik kosong tidak diinterpolasi.</p>
        </div>
      </div>
    </section>
  );
}
