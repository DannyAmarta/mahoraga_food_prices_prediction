const plot = { left: 72, right: 22, top: 18, bottom: 48 };
const width = 1200;
const height = 430;

const rupiah = (value) => `Rp ${Math.round(value / 1000)}k`;

function pathFor(values, periods, min, max) {
  const innerWidth = width - plot.left - plot.right;
  const innerHeight = height - plot.top - plot.bottom;
  let path = "";
  let penDown = false;
  values.forEach((value, index) => {
    if (!Number.isFinite(value)) { penDown = false; return; }
    const x = plot.left + (periods.length <= 1 ? 0 : (index / (periods.length - 1)) * innerWidth);
    const y = plot.top + innerHeight - ((value - min) / (max - min || 1)) * innerHeight;
    path += `${penDown ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)} `;
    penDown = true;
  });
  return path.trim();
}

export default function PriceHistoryChart({ periods, series, highlightedName, label }) {
  const values = series.flatMap((item) => item.values).filter(Number.isFinite);
  if (!periods?.length || !values.length) return <div className="grid min-h-52 place-items-center text-sm text-ink/50">Riwayat harga belum tersedia.</div>;

  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const step = Math.max(1000, Math.ceil((rawMax - rawMin || rawMax * 0.2) / 4 / 1000) * 1000);
  const min = Math.max(0, Math.floor(rawMin / step) * step);
  const max = Math.ceil(rawMax / step) * step || step;
  const ticks = Array.from({ length: 5 }, (_, index) => min + ((max - min) * index) / 4);
  const yearTicks = periods.reduce((items, period, index) => {
    if (!period.endsWith("-01")) return items;
    const year = Number(period.slice(0, 4));
    if (year % 2 === 0 || index === 0) items.push({ year, index });
    return items;
  }, []);
  const lastPeriod = periods.at(-1);
  if (lastPeriod && !yearTicks.some((tick) => tick.year === Number(lastPeriod.slice(0, 4)))) yearTicks.push({ year: Number(lastPeriod.slice(0, 4)), index: periods.length - 1 });
  const innerHeight = height - plot.top - plot.bottom;
  const innerWidth = width - plot.left - plot.right;
  const orderedSeries = highlightedName
    ? [...series.filter((item) => item.name !== highlightedName), ...series.filter((item) => item.name === highlightedName)]
    : series;

  return (
    <svg className="price-history-chart chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      {ticks.map((tick, index) => {
        const y = plot.top + innerHeight - (index / 4) * innerHeight;
        return <g key={tick}><line x1={plot.left} y1={y} x2={width - plot.right} y2={y} stroke="#d8d6cd" strokeWidth="1" /><text x={plot.left - 12} y={y + 4} textAnchor="end" fill="#89877e" fontSize="11">{rupiah(tick)}</text></g>;
      })}
      {orderedSeries.map((item, index) => {
        const highlighted = item.name === highlightedName;
        return <path key={item.name} d={pathFor(item.values, periods, min, max)} fill="none" stroke={highlighted ? "#294936" : item.color} strokeWidth={highlighted ? 2.8 : series.length > 10 ? 1 : 1.8} strokeOpacity={highlighted ? 1 : series.length > 10 ? 0.16 : 0.82} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
      })}
      {yearTicks.map(({ year, index }) => {
        const x = plot.left + (periods.length <= 1 ? 0 : (index / (periods.length - 1)) * innerWidth);
        return <g key={year}><line x1={x} y1={height - plot.bottom} x2={x} y2={height - plot.bottom + 5} stroke="#aaa79d" /><text x={x} y={height - 12} textAnchor="middle" fill="#77756e" fontSize="12">{year}</text></g>;
      })}
    </svg>
  );
}
