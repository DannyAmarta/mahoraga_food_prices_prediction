import { useRef, useState } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const plot = { left: 72, right: 22, top: 18, bottom: 48 };
const width = 1200;
const height = 430;
const provinceColor = (index) => `hsl(${Math.round((index * 137.508 + 156) % 360)} 42% ${[38, 44, 48][index % 3]}%)`;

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

export default function PriceHistoryChart({ periods, series, label }) {
  const chartRef = useRef(null);
  const [hoveredProvince, setHoveredProvince] = useState("");
  useGSAP(() => {
    const paths = gsap.utils.toArray("[data-province-series]", chartRef.current);
    const draw = gsap.timeline();
    draw.fromTo(chartRef.current, { autoAlpha: 0.45, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power2.out" }, 0);
    paths.forEach((path, index) => {
      const length = path.getTotalLength();
      if (!length) return;
      draw.fromTo(path,
        { strokeDasharray: length, strokeDashoffset: length, strokeOpacity: 0.035 },
        { strokeDashoffset: 0, strokeOpacity: 0.36, duration: 1.7, ease: "power1.out" },
        index * 0.025);
    });
  }, { scope: chartRef, dependencies: [series] });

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
  const seriesOrder = new Map(series.map((item, index) => [item.name, index]));
  const handlePointerMove = (event) => {
    const svg = chartRef.current;
    const matrix = svg?.getScreenCTM();
    if (!svg || !matrix) return;
    const screenPoint = svg.createSVGPoint();
    screenPoint.x = event.clientX;
    screenPoint.y = event.clientY;
    const pointer = screenPoint.matrixTransform(matrix.inverse());
    const paths = svg.querySelectorAll("[data-province-series]");
    const distanceFromPath = (path) => {
      const length = path.getTotalLength();
      if (!length) return Infinity;
      let nearest = Infinity;
      for (let sample = 0; sample <= 48; sample += 1) {
        const point = path.getPointAtLength(length * sample / 48);
        nearest = Math.min(nearest, Math.hypot(pointer.x - point.x, pointer.y - point.y));
      }
      return nearest;
    };

    let nearestPath = null;
    let nearestDistance = Infinity;
    paths.forEach((path) => {
      const distance = distanceFromPath(path);
      if (distance < nearestDistance) {
        nearestPath = path;
        nearestDistance = distance;
      }
    });

    const scale = svg.getBoundingClientRect().width / width || 1;
    const hoverLimit = 16 / scale;
    if (!nearestPath || nearestDistance > hoverLimit) {
      setHoveredProvince("");
      return;
    }

    if (hoveredProvince && nearestPath.dataset.province !== hoveredProvince) {
      const currentPath = svg.querySelector(`[data-province="${CSS.escape(hoveredProvince)}"]`);
      if (currentPath && distanceFromPath(currentPath) <= nearestDistance + 7 / scale) return;
    }
    setHoveredProvince((active) => active === nearestPath.dataset.province ? active : nearestPath.dataset.province);
  };

  return (
    <div className="province-chart-wrap">
      <div className={`province-chart-tooltip ${hoveredProvince ? "is-visible" : ""}`} role="status" aria-live="polite">
        {hoveredProvince && <><span className="province-chart-tooltip-swatch" style={{ backgroundColor: provinceColor(seriesOrder.get(hoveredProvince) ?? 0) }} /><span>{hoveredProvince}</span></>}
      </div>
      <svg ref={chartRef} className="price-history-chart chart-svg" viewBox={`0 0 ${width} ${height}`} role="group" aria-label={label} onPointerMove={handlePointerMove} onPointerLeave={() => setHoveredProvince("")} onFocusCapture={(event) => { const province = event.target.dataset?.province; if (province) setHoveredProvince(province); }} onBlurCapture={(event) => { if (!chartRef.current?.contains(event.relatedTarget)) setHoveredProvince(""); }}>
      {ticks.map((tick, index) => {
        const y = plot.top + innerHeight - (index / 4) * innerHeight;
        return <g key={tick}><line x1={plot.left} y1={y} x2={width - plot.right} y2={y} stroke="#d8d6cd" strokeWidth="1" /><text x={plot.left - 12} y={y + 4} textAnchor="end" fill="#89877e" fontSize="11">{rupiah(tick)}</text></g>;
      })}
      {series.map((item) => {
        const index = seriesOrder.get(item.name) ?? 0;
        const isHovered = item.name === hoveredProvince;
        return <path key={item.name} data-province-series data-province={item.name} d={pathFor(item.values, periods, min, max)} fill="none" stroke={provinceColor(index)} strokeWidth={isHovered ? 3.2 : 1.35} strokeOpacity=".36" style={{ opacity: hoveredProvince && !isHovered ? 0.14 : 1, transition: "opacity .2s ease, stroke-width .2s ease" }} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" tabIndex={0} role="img" aria-label={`Provinsi ${item.name}`}><title>{item.name}</title></path>;
      })}
      {yearTicks.map(({ year, index }) => {
        const x = plot.left + (periods.length <= 1 ? 0 : (index / (periods.length - 1)) * innerWidth);
        return <g key={year}><line x1={x} y1={height - plot.bottom} x2={x} y2={height - plot.bottom + 5} stroke="#aaa79d" /><text x={x} y={height - 12} textAnchor="middle" fill="#77756e" fontSize="12">{year}</text></g>;
      })}
      </svg>
    </div>
  );
}
