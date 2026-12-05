import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import PriceHistorySection from "./components/PriceHistorySection.jsx";
import HeroSection from "./sections/HeroSection.jsx";
import FindingsSection from "./sections/FindingsSection.jsx";
import TransitionSection from "./sections/TransitionSection.jsx";
import EventSection from "./sections/EventSection.jsx";
import MethodSection from "./sections/MethodSection.jsx";
import CoverageSection from "./sections/CoverageSection.jsx";
import JoblibSection from "./sections/JoblibSection.jsx";
import ClosingSection from "./sections/ClosingSection.jsx";
import SiteFooter from "./components/SiteFooter.jsx";
import { usePageMotion } from "./motion/usePageMotion.js";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const formatDate = (value) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(`${value}T00:00:00`));
};
const formatShortDate = (value) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" })
    .format(new Date(`${value}T00:00:00`));
};

const formatMoney = (value) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(value);

const eventCards = [
  { kind: "window", marker: "2020", title: "Pandemi", period: "Mar – Agu 2020", index: "Jendela 01", detail: "Periode pandemi yang masuk dalam analisis jendela peristiwa." },
  { kind: "window", marker: "2021—22", title: "Krisis minyak goreng", period: "Nov 2021 – Jul 2022", index: "Jendela 02", detail: "Periode krisis minyak goreng dan perubahan kebijakan harga eceran tertinggi." },
  { kind: "window", marker: "2022", title: "Perubahan BBM", period: "Sep – Des 2022", index: "Jendela 03", detail: "Periode setelah perubahan harga BBM yang dicakup dalam evaluasi." },
  { kind: "window", marker: "2023—24", title: "El Niño", period: "Jul 2023 – Apr 2024", index: "Jendela 04", detail: "Jendela El Niño yang dibandingkan sebagai periode khusus." },
  { kind: "window", marker: "Setiap tahun", title: "Ramadan—Lebaran", period: "Sekitar ± 2 minggu", index: "Jendela 05", detail: "Jendela musiman Ramadan dan Lebaran yang dianalisis terpisah." },
  { kind: "lens", marker: "Lensa 01", title: "Di dalam jendela peristiwa", period: "Coverage · skor interval", index: "Cara membaca", detail: "Notebook mengevaluasi coverage dan skor interval pada tanggal-tanggal dalam periode peristiwa." },
  { kind: "lens", marker: "Lensa 02", title: "Dibandingkan dengan periode tenang", period: "Periode khusus · periode tenang", index: "Cara membaca", detail: "Hasil pada jendela peristiwa dibaca berdampingan dengan hasil pada periode yang relatif tenang." },
  { kind: "lens", marker: "Lensa 03", title: "Coverage aktual", period: "Rentang prediksi · harga aktual", index: "Cara membaca", detail: "Coverage aktual dapat berbeda dari level nominal; rentang 90% bukan jaminan setiap harga aktual berada di dalamnya." },
  { kind: "lens", marker: "Lensa 04", title: "Skor mengikuti metode", period: "Komoditas · model · interval", index: "Cara membaca", detail: "Nilai evaluasi berubah menurut komoditas, model, dan metode interval yang digunakan." },
  { kind: "lens", marker: "Lensa 05", title: "Konteks, bukan sebab-akibat", period: "Pembacaan historis", index: "Batas interpretasi", detail: "Kehadiran peristiwa dalam jendela analisis tidak membuktikan bahwa peristiwa itu sendirian menyebabkan perubahan harga." },
];

const eventSpatialType = [
  { word: "SCROLL", depth: 2.7, x: 0, y: 0, rotate: 0 },
  { word: "3D", depth: 5.4, x: 0, y: 0, rotate: 0 },
  { word: "DEPTH", depth: 8.25, x: 0, y: 0, rotate: 0 },
];

export default function App() {
  const pageRef = useRef(null);
  const [meta, setMeta] = useState(null);
  const [selectedProvince, setSelectedProvince] = useState("DKI Jakarta");
  const [mapCommodityId, setMapCommodityId] = useState("com_3");
  const [heroVideoReady, setHeroVideoReady] = useState(false);
  const [metaError, setMetaError] = useState("");
  const [commodity, setCommodity] = useState("");
  const [horizon, setHorizon] = useState(5);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  usePageMotion(pageRef);

  useGSAP(() => {
    const activeChoice = pageRef.current?.querySelector(".horizon-choice[aria-pressed='true']");
    if (activeChoice) gsap.fromTo(activeChoice, { scale: 0.94 }, { scale: 1, duration: 0.28, ease: "power2.out", overwrite: true });
  }, { scope: pageRef, dependencies: [horizon] });

  useEffect(() => {
    let active = true;
    fetch("/api/meta")
      .then(async (response) => {
        const raw = await response.text();
        let body = null;
        try { body = raw ? JSON.parse(raw) : null; } catch { /* handled as an unavailable API response below */ }
        if (!response.ok) throw new Error(body?.error || `Backend model belum merespons (HTTP ${response.status}).`);
        if (!body) throw new Error("Backend model mengirim respons kosong.");
        return body;
      })
      .then((body) => {
        if (!active) return;
        setMeta(body);
        const firstCommodity = Object.keys(body.commodities)[0];
        setCommodity(firstCommodity || "");
        setHorizon(5);
        requestAnimationFrame(() => ScrollTrigger.refresh());
      })
      .catch((cause) => active && setMetaError(cause.message));
    return () => { active = false; };
  }, []);

  const requestForecast = async (event) => {
    event?.preventDefault();
    if (!commodity) return;
    setLoading(true);
    setError("");
    setForecast(null);
    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commodity, horizon: Number(horizon) }),
      });
      const raw = await response.text();
      let body = null;
      try { body = raw ? JSON.parse(raw) : null; } catch { /* show a clear API status instead of a JSON parser error */ }
      if (!response.ok) throw new Error(body?.error || `Backend model belum merespons (HTTP ${response.status}).`);
      if (!body) throw new Error("Backend model mengirim respons prediksi kosong.");
      setForecast(body);
      requestAnimationFrame(() => document.getElementById("joblib")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setLoading(false);
    }
  };

  const changeCommodity = (nextCommodity) => {
    setCommodity(nextCommodity);
    setForecast(null);
    setError("");
  };

  const changeHorizon = (nextHorizon) => {
    setHorizon(nextHorizon);
    setForecast(null);
    setError("");
  };

  const chosenName = meta?.commodities?.[commodity] || "Komoditas";
  const selectedStrategy = meta?.strategy_by_commodity?.[chosenName] || "Menunggu metadata model";
  const point = forecast?.price_point_rupiah_per_kg;

  return (
    <div ref={pageRef} className="overflow-x-clip bg-paper text-ink selection:bg-lime selection:text-forest">
      <div className="intro-curtain" data-intro-curtain aria-hidden="true">
        <span className="font-editorial text-5xl italic">Ruang Pangan</span>
        <span className="mt-3 text-[10px] uppercase tracking-[.35em]">membaca arah harga</span>
      </div>

      <header className="site-nav fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-4 text-ink md:px-10" data-nav>
        <a href="#atas" className="group flex items-center gap-3" aria-label="Ruang Pangan, ke awal halaman">
          <span className="grid size-9 place-items-center rounded-full border border-ink/25 font-editorial text-lg">R</span>
          <span className="text-[11px] font-semibold uppercase tracking-[.18em]">Ruang Pangan</span>
        </a>
        <nav className="hidden items-center gap-8 text-[11px] uppercase tracking-[.16em] md:flex" aria-label="Navigasi halaman">
          <a className="nav-link" href="#hasil-horizon">Temuan</a>
          <a className="nav-link" href="#peta">Peta</a>
          <a className="nav-link" href="#joblib">Prediksi</a>
        </nav>
        <a href="#joblib" className="nav-cta rounded-full border border-ink/25 px-4 py-2 text-[11px]">Jelajahi model <span aria-hidden="true">↗</span></a>
      </header>

      <main id="atas">
        <HeroSection heroVideoReady={heroVideoReady} setHeroVideoReady={setHeroVideoReady} meta={meta} metaError={metaError} formatShortDate={formatShortDate}/>

        <FindingsSection selectedProvince={selectedProvince} setSelectedProvince={setSelectedProvince} mapCommodityId={mapCommodityId} setMapCommodityId={setMapCommodityId}/>
        <TransitionSection />

        <EventSection eventCards={eventCards} eventSpatialType={eventSpatialType}/>
        <MethodSection />

        <CoverageSection meta={meta} formatDate={formatDate} changeCommodity={changeCommodity}/>

        <JoblibSection meta={meta} commodity={commodity} horizon={horizon} forecast={forecast} loading={loading} error={error} metaError={metaError} requestForecast={requestForecast} changeCommodity={changeCommodity} changeHorizon={changeHorizon} chosenName={chosenName} selectedStrategy={selectedStrategy} formatMoney={formatMoney} formatDate={formatDate}/>

        <PriceHistorySection province={selectedProvince} activeCommodityId={mapCommodityId} />

        <ClosingSection point={point} chosenName={chosenName} formatMoney={formatMoney}/>
      </main>
      <SiteFooter lastDataDate={meta?.last_data_date} formatDate={formatDate} />
    </div>
  );
}
