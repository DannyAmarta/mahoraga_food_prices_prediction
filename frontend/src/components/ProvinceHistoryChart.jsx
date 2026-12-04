import historical from "../data/provinceHistoricalMonthly.json";
import PriceHistoryChart from "./PriceHistoryChart.jsx";

const colors = ["#294936", "#c77551", "#9a7656", "#8e9958", "#738a7c"];

export default function ProvinceHistoryChart({ province = "DKI Jakarta" }) {
  const series = Object.entries(historical.commodities).map(([id, name], index) => ({ name, color: colors[index], values: historical.series[id]?.[province] || [] }));
  return (
    <section className="province-history-section mt-16 border-t border-ink/15 pt-8 md:mt-20 md:pt-10" id="riwayat-provinsi" aria-labelledby="province-history-title">
      <p className="eyebrow">Riwayat provinsi</p>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><h3 id="province-history-title" className="font-editorial text-2xl tracking-[-.035em] md:text-4xl">Lima komoditas · {province}</h3><span className="text-[10px] text-ink/45">Pergerakan bulanan · 2018–2025</span></div>
      <PriceHistoryChart periods={historical.periods} series={series} label={`Riwayat harga lima komoditas di ${province}, 2018 sampai 2025`} />
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-[10px] text-ink/55">{series.map((item) => <span key={item.name} className="inline-flex items-center gap-2"><i className="size-2 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span>)}</div>
      <p className="mt-3 text-[10px] leading-5 text-ink/45">Setiap titik menunjukkan catatan terakhir pada bulan tersebut. Bulan tanpa catatan tidak dihubungkan.</p>
    </section>
  );
}
