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
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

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
  const [activeChapter, setActiveChapter] = useState("peta");
  const [chapterMenuOpen, setChapterMenuOpen] = useState(false);

  const chapters = [
    { id: "peta", href: "#peta", number: "02", label: "Peta" },
    { id: "konteks", href: "#konteks", number: "03", label: "Peristiwa" },
    { id: "metode", href: "#metode", number: "04", label: "Metode" },
    { id: "cakupan", href: "#cakupan", number: "05", label: "Evaluasi" },
    { id: "joblib", href: "#joblib", number: "06", label: "Prediksi" },
    { id: "riwayat", href: "#riwayat", number: "07", label: "Provinsi" },
  ];

  useEffect(() => {
    const sections = chapters.map(({ id }) => document.getElementById(id)).filter(Boolean);
    if (!sections.length || !("IntersectionObserver" in window)) return undefined;

    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting);
      if (!visible.length) return;
      const center = window.innerHeight / 2;
      const nearest = visible.sort((a, b) =>
        Math.abs(a.boundingClientRect.top + a.boundingClientRect.height / 2 - center)
        - Math.abs(b.boundingClientRect.top + b.boundingClientRect.height / 2 - center),
      )[0];
      setActiveChapter(nearest.target.id);
    }, { rootMargin: "-30% 0px -55% 0px", threshold: 0 });

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!chapterMenuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setChapterMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [chapterMenuOpen]);

  usePageMotion(pageRef);

  useGSAP(() => {
    const activeChoice = pageRef.current?.querySelector(".horizon-choice[aria-pressed='true']");
    if (activeChoice) gsap.fromTo(activeChoice, { scale: 0.94 }, { scale: 1, duration: 0.28, ease: "power2.out", overwrite: true });
  }, { scope: pageRef, dependencies: [horizon] });

  useEffect(() => {
    let active = true;
    fetch(`${apiBaseUrl}/api/meta`)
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
      const response = await fetch(`${apiBaseUrl}/api/predict`, {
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

  return (
    <div ref={pageRef} className="overflow-x-clip bg-paper text-ink selection:bg-lime selection:text-forest">
      <div className="intro-curtain" data-intro-curtain aria-hidden="true">
        <span className="font-editorial text-5xl italic">Ruang Pangan</span>
        <span className="mt-3 text-[10px] uppercase tracking-[.35em]">membaca arah harga</span>
      </div>

      <header className={`site-nav fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-4 md:px-10 ${activeChapter === "konteks" ? "is-inverse" : ""}`} data-nav>
        <a href="#atas" className="group flex shrink-0 items-center gap-3" aria-label="Mahoraga — Ruang Pangan, ke awal halaman">
          <img src="/assets/Mahoraga.webp" alt="Mahoraga" className="h-10 w-auto object-contain" />
          <span className="hidden text-[11px] font-semibold uppercase tracking-[.18em] sm:inline">Ruang Pangan</span>
        </a>
        <nav className="hidden items-center gap-4 text-[11px] lg:flex" aria-label="Navigasi bab">
          {chapters.map((chapter) => (
            <a key={chapter.id} className="nav-link" href={chapter.href} aria-current={activeChapter === chapter.id ? "location" : undefined}>{chapter.label}</a>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button type="button" className="chapter-menu-toggle inline-flex min-h-10 items-center gap-2 rounded-full border border-current/25 px-3 text-[10px] uppercase tracking-[.12em] lg:hidden" aria-expanded={chapterMenuOpen} aria-controls="chapter-menu" onClick={() => setChapterMenuOpen((open) => !open)}>
            <span aria-hidden="true">{chapterMenuOpen ? "×" : "☰"}</span> Bab
          </button>
          <a href="#joblib" className="nav-cta rounded-full border border-current/25 px-3 py-2 text-[10px] sm:px-4 sm:text-[11px]"><span className="sm:hidden">Model</span><span className="hidden sm:inline">Jelajahi model</span> <span aria-hidden="true">↗</span></a>
        </div>
        <nav id="chapter-menu" className={`chapter-menu absolute right-4 top-[calc(100%+0.25rem)] w-[min(340px,calc(100vw-2rem))] rounded-2xl border border-ink/10 bg-paper p-2 shadow-xl lg:hidden ${chapterMenuOpen ? "is-open" : ""}`} aria-label="Navigasi bab" aria-hidden={!chapterMenuOpen}>
          {chapters.map((chapter) => (
            <a key={chapter.id} className="chapter-menu-link flex items-center justify-between rounded-xl px-4 py-3 text-[12px]" href={chapter.href} aria-current={activeChapter === chapter.id ? "location" : undefined} tabIndex={chapterMenuOpen ? 0 : -1} onClick={() => setChapterMenuOpen(false)}>
              <span>{chapter.label}</span><span className="font-editorial text-sm text-ink/40">{chapter.number}</span>
            </a>
          ))}
        </nav>
      </header>

      <main id="atas">
        <HeroSection heroVideoReady={heroVideoReady} setHeroVideoReady={setHeroVideoReady} meta={meta} metaError={metaError} formatShortDate={formatShortDate}/>

        <FindingsSection selectedProvince={selectedProvince} setSelectedProvince={setSelectedProvince} mapCommodityId={mapCommodityId} setMapCommodityId={setMapCommodityId}/>
        <TransitionSection />

        <EventSection eventCards={eventCards} eventSpatialType={eventSpatialType}/>
        <MethodSection />

        <CoverageSection meta={meta} formatDate={formatDate} changeCommodity={changeCommodity}/>

        <JoblibSection meta={meta} commodity={commodity} horizon={horizon} forecast={forecast} loading={loading} error={error} metaError={metaError} requestForecast={requestForecast} changeCommodity={changeCommodity} changeHorizon={changeHorizon} chosenName={chosenName} selectedStrategy={selectedStrategy} formatMoney={formatMoney} formatDate={formatDate}/>

        <PriceHistorySection />

        <ClosingSection />
      </main>
      <SiteFooter lastDataDate={meta?.last_data_date} formatDate={formatDate} />
    </div>
  );
}
