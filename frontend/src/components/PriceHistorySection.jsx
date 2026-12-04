import historical from "../data/provinceHistoricalMonthly.json";
import PriceHistoryChart from "./PriceHistoryChart.jsx";

const colors = ["#294936", "#c77551", "#9a7656", "#8e9958", "#738a7c"];

export default function PriceHistorySection({ province = "DKI Jakarta", activeCommodityId = "com_3" }) {
  const commodityName = historical.commodities[activeCommodityId] || historical.commodities.com_3;
  const provinces = Object.entries(historical.series[activeCommodityId] || {}).map(([name, values], index) => ({ name, values, color: colors[index % colors.length] }));
  return (
    <section id="riwayat" className="price-history-panel px-5 py-20 md:px-10 md:py-28" aria-labelledby="province-comparison-title">
      <div className="mx-auto max-w-[1440px]">
        <div className="grid gap-8 border-b border-ink/15 pb-8 md:grid-cols-[1fr_.55fr] md:items-end md:pb-12">
          <div><p className="eyebrow">08 — Perbandingan antardaerah</p><h2 className="font-editorial text-[clamp(2.8rem,6.3vw,6.4rem)] leading-[.92] tracking-[-.05em]">Satu komoditas,<br /><em className="text-forest/55">34 provinsi.</em></h2></div>
          <p className="max-w-md pb-1 text-sm leading-6 text-ink/60">Bandingkan riwayat harga {commodityName.toLowerCase()} di seluruh provinsi. Provinsi pilihan pada peta tetap disorot.</p>
        </div>
        <div className="pt-8 md:pt-10">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow mb-2">Perbandingan antardaerah</p><h3 id="province-comparison-title" className="font-editorial text-2xl tracking-[-.035em] md:text-4xl">{commodityName} · {provinces.length} provinsi</h3></div><span className="text-[10px] text-ink/45">Provinsi disorot · {province}</span></div>
          <div className="mb-4 flex items-center gap-2 text-[10px] text-ink/55"><span>Lebih rendah</span><span className="h-2 w-24 bg-gradient-to-r from-[#e5d38c] to-[#c77551]" /><span>Lebih tinggi</span></div>
          <PriceHistoryChart periods={historical.periods} series={provinces} highlightedName={province} label={`Perbandingan riwayat ${commodityName} untuk ${provinces.length} provinsi; ${province} disorot`} />
          <p className="mt-3 text-[10px] leading-5 text-ink/45">Sumber: catatan harga provinsi. Nilai bulanan memakai observasi terakhir yang tersedia pada bulan itu; titik kosong tidak diinterpolasi.</p>
        </div>
      </div>
    </section>
  );
}
