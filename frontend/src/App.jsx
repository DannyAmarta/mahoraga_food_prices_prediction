import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import ForecastPanel from "./components/ForecastPanel.jsx";
import ResearchMap from "./components/ResearchMap.jsx";
import PriceHistorySection from "./components/PriceHistorySection.jsx";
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
    if (activeChoice) gsap.fromTo(activeChoice, { scale: 0.78, rotate: -9 }, { scale: 1, rotate: 0, duration: 0.42, ease: "back.out(2.4)" });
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
        <section className="hero relative isolate flex min-h-[760px] items-center overflow-hidden bg-paper text-ink md:min-h-[100svh]" data-hero>
          <div className="hero-media absolute inset-0 z-0" data-hero-media>
            <video className="hero-video relative z-0 size-full object-cover" data-video-ready={heroVideoReady} autoPlay muted loop playsInline preload="auto" poster="/assets/hero-valley.jpg" aria-hidden="true" onPlaying={(event) => { setHeroVideoReady(true); event.currentTarget.dataset.videoReady = "true"; }} onError={() => setHeroVideoReady(false)}>
              <source src="https://framerusercontent.com/assets/cjmphipBPztybhHxWvQnnaRBK4.mp4" type="video/mp4" />
            </video>
            <img src="/assets/hero-valley.jpg" alt="" className="hero-image absolute inset-0 z-10 size-full object-cover" aria-hidden="true" />
            <div className="absolute inset-0 z-20 bg-paper/38" />
            <div className="hero-shade absolute inset-0 z-30" />
          </div>
          <div className="hero-grain pointer-events-none absolute inset-0 z-[1] opacity-[.06]" />
            <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 pb-16 pt-32 text-center md:px-10 md:pb-20 md:pt-36" data-hero-content>
            <div className="mb-7 flex items-center justify-center gap-3 text-[10px] uppercase tracking-[.28em] text-forest/70" data-hero-kicker>
              <span className="size-2 rounded-full bg-forest/70" />
              Catatan harga pangan · Indonesia
            </div>
            <h1 className="hero-title mx-auto max-w-[1100px] font-editorial text-[clamp(3.35rem,9vw,9.6rem)] leading-[.86] tracking-[-.055em]" data-hero-title>
              <span className="hero-line block">Harga bergerak,</span>
              <span className="hero-line block">baca arahnya<span className="text-forest/60 italic">.</span></span>
            </h1>
            <p className="mx-auto mt-7 max-w-[620px] text-sm leading-6 text-ink/70 md:text-base">Pantau riwayat harga pangan dan baca proyeksi jangka pendek dari data PIHPS.</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3" data-hero-bottom>
              <a href="#hasil-horizon" className="hero-primary rounded-full bg-forest px-6 py-3 text-xs font-semibold text-white">Mulai dari temuan <span className="ml-3">↗</span></a>
              <a href="#joblib" className="hero-secondary rounded-full border border-ink/20 bg-paper/65 px-6 py-3 text-xs">Coba proyeksi <span className="ml-3">↓</span></a>
            </div>
            <div className="hero-stats mx-auto mt-14 grid max-w-[1040px] grid-cols-3 rounded-2xl border border-white/75 bg-paper/90 px-2 py-5 shadow-[0_16px_60px_rgba(50,54,38,.12)] backdrop-blur-md md:mt-16 md:px-8 md:py-6" data-hero-bottom>
              <div className="px-2 md:px-5"><strong className="block font-editorial text-2xl font-normal leading-none md:text-4xl">{meta ? Object.keys(meta.commodities).length : "—"}</strong><span className="mt-2 block text-[8px] uppercase tracking-[.13em] text-ink/55 md:text-[10px]">Komoditas</span></div>
              <div className="border-x border-ink/15 px-2 md:px-5"><strong className="block font-editorial text-2xl font-normal leading-none md:text-4xl">1–N</strong><span className="mt-2 block text-[8px] uppercase tracking-[.13em] text-ink/55 md:text-[10px]">Hari proyeksi</span></div>
              <div className="px-2 md:px-5"><strong className="block whitespace-nowrap font-editorial text-sm font-normal leading-none md:text-3xl">{meta ? formatShortDate(meta.last_data_date) : "Memuat…"}</strong><span className="mt-2 block text-[8px] uppercase tracking-[.13em] text-ink/55 md:text-[10px]">Data terakhir</span></div>
            </div>
            {metaError && <p className="mt-4 text-xs text-ink/65">Joblib belum tersambung: {metaError}</p>}
          </div>
          <div className="hero-index absolute right-5 top-1/2 z-10 hidden -translate-y-1/2 rotate-90 text-[9px] uppercase tracking-[.3em] text-forest/55 md:block">01 · Amati pergerakan</div>
        </section>

        <section id="hasil-horizon" className="relative bg-gradient-to-b from-paper via-[#f7f6f0] to-[#f7f6f0]">
          <ResearchMap province={selectedProvince} onProvinceChange={setSelectedProvince} activeCommodityId={mapCommodityId} onCommodityChange={setMapCommodityId} />
        </section>
        <section className="transition-section relative isolate overflow-hidden bg-paper" data-image-transition>
          <div className="transition-copy-wrap relative z-10 mx-auto flex min-h-[100svh] max-w-[1440px] items-center px-5 py-20 text-ink md:px-10 md:py-24">
            <p className="transition-copy font-editorial" aria-label="Harga pangan berubah dari hari ke hari. Catatan harga membantu kita membaca pergerakan beras, cabai, dan kebutuhan pokok di berbagai daerah.">
              {"Harga pangan berubah dari hari ke hari. Catatan harga membantu kita membaca pergerakan beras, cabai, dan kebutuhan pokok di berbagai daerah."
                .split(" ")
                .map((word, index, words) => (
                  <span className="transition-word" data-transition-word key={`${word}-${index}`}>
                    {word}{index < words.length - 1 ? " " : ""}
                  </span>
                ))}
            </p>
          </div>
        </section>

        <section id="konteks" className="event-section relative isolate overflow-hidden bg-[#050607] px-5 py-24 text-[#f2efe7] md:px-10 md:py-36" data-event-section>
          <div className="relative z-10 mx-auto max-w-[1440px]">
            <div className="event-section-intro grid gap-10 md:grid-cols-[1fr_.55fr] md:items-end" data-event-intro>
              <div><p className="eyebrow" data-event-intro-kicker>03 — Harga melewati banyak musim</p><h2 className="font-editorial text-[clamp(2.8rem,6vw,6.4rem)] leading-[.92] tracking-[-.05em]" aria-label="Pasar bergerak bersama peristiwa."><span className="event-typography-mask"><span data-event-intro-line>Pasar bergerak</span></span><span className="event-typography-mask"><em className="text-white/55"><span data-event-intro-line>bersama peristiwa.</span></em></span></h2></div>
              <p className="max-w-md pb-2 text-sm leading-6 text-white/60" data-event-intro-copy>Lima jendela waktu yang dianalisis, lalu lima lensa untuk membaca hasil evaluasinya. Perbandingan ini menunjukkan konteks ketidakpastian—bukan klaim bahwa satu peristiwa sendirian menyebabkan perubahan harga.</p>
            </div>
            <div className="event-ribbon mt-14" data-event-ribbon>
              <div className="event-engine-stage" data-event-stage aria-label="Ruang tiga dimensi berisi jendela peristiwa dan lensa evaluasi">
                <div className="event-engine-world" data-event-world>
                {Array.from({ length: 3 }, (_, copy) => eventSpatialType.map((label, index) => (
                  <div key={`${copy}-${label.word}`} className="event-spatial-type" data-event-spatial-type data-spatial-index={index} data-spatial-depth={label.depth} data-spatial-x={label.x} data-spatial-y={label.y} data-spatial-rotation={label.rotate} data-spatial-word={label.word} data-event-copy={copy} aria-hidden="true">{label.word}</div>
                ))) }
                {Array.from({ length: 3 }, (_, copy) => eventCards.map((card, index) => (
                  <article key={`${copy}-${card.kind}-${card.marker}`} className="event-card" data-event-card data-event-kind={card.kind} data-event-index={index} data-event-copy={copy} aria-hidden={copy > 0}>
                    <div className="event-card-top"><span className="event-card-type">{card.kind === "window" ? "Peristiwa yang dianalisis" : "Lensa evaluasi"}</span><span className="event-card-number">{String(index + 1).padStart(2, "0")} / 10</span></div>
                    <div className="event-card-main"><span className="event-card-marker">{card.marker}</span><h3 className="event-card-title">{card.title}</h3><p className="event-card-period">{card.period}</p></div>
                    <div className="event-card-bottom"><p className="event-card-detail">{card.detail}</p><span className="event-index">{card.index}</span></div>
                  </article>
                ))) }
                </div>
                <div className="event-engine-caption" aria-hidden="true">
                  <span className="event-engine-readout"><span data-event-depth>KEDALAMAN 0000</span><span data-event-velocity>KECEPATAN 0.0</span><span data-event-fov>FOV 1000</span></span>
                  <i className="event-engine-progress"><i data-event-progress /></i>
                </div>
              </div>
            </div>
            <div className="event-section-coda mx-auto mt-24 max-w-5xl border-t border-white/20 pt-8 md:mt-36 md:pt-12" data-event-coda>
              <p className="eyebrow text-white/45" data-event-outro-kicker>Berikutnya · Cara kerja model</p>
              <h3 className="mt-5 max-w-5xl font-editorial text-[clamp(2.8rem,6vw,6rem)] leading-[.92] tracking-[-.055em]" aria-label="Konteksnya terlihat. Kini, kita telusuri cara model membaca harga."><span className="event-typography-mask"><span data-event-outro-line>Konteksnya terlihat.</span></span><span className="event-typography-mask"><em className="text-white/55"><span data-event-outro-line>Kini, kita telusuri</span></em></span><span className="event-typography-mask"><em className="text-white/55"><span data-event-outro-line>cara model membaca</span></em></span><span className="event-typography-mask"><em className="text-white/55"><span data-event-outro-line>harga.</span></em></span></h3>
              <p className="mt-8 max-w-2xl text-sm leading-6 text-white/55" data-event-outro-copy>Dari pilihan komoditas dan horizon hingga jalur proyeksi dan interval ketidakpastian.</p>
            </div>
          </div>
        </section>
        <div className="event-wave-curtain" data-event-exit-wash aria-hidden="true">
          <svg viewBox="0 0 1440 1000" preserveAspectRatio="none" focusable="false">
            <path d="M0 0 C190 26 252 19 390 8 C570 -7 658 30 820 19 C1002 7 1100 -8 1252 8 C1334 17 1380 18 1440 5 L1440 1000 L0 1000 Z" fill="#f7f6f0" />
          </svg>
        </div>

        <section id="metode" className="bg-[#f7f6f0] px-5 py-24 md:px-10 md:py-36">
          <div className="mx-auto max-w-[1440px]">
            <div className="grid gap-10 md:grid-cols-[.72fr_1.28fr]">
              <div className="method-heading" data-reveal><p className="eyebrow">04 — Transparansi</p><h2 className="font-editorial text-[clamp(2.7rem,5.8vw,6.3rem)] leading-[.92] tracking-[-.05em]">Dari data<br />menuju <em>arah.</em></h2></div>
              <div className="method-track" data-method-track>
                {[
                  ["01", "Pilih komoditas", "Setiap komoditas memakai strategi yang dipilih dari hasil pengembangan notebook 09–10."],
                  ["02", "Tentukan horizon", "Horizon 5 menjalankan prediksi satu hari berurutan lima kali; tiap harga proyeksi menjadi input langkah berikutnya. Kalender melewati akhir pekan, belum hari libur nasional."],
                  ["03", "Baca jalur dan rentang", "Jalur menampilkan harga proyeksi tiap hari; interval nominal 90% hanya ditampilkan pada tanggal sasaran. Coverage aktual dapat berbeda dari level nominal."],
                ].map(([number, title, copy]) => (
                  <article key={number} className="method-row grid grid-cols-[3.5rem_1fr] gap-4 border-t border-ink/20 py-7 md:grid-cols-[5rem_1fr_1fr] md:gap-8" data-method-row>
                    <span className="font-editorial text-xl text-forest/50">{number}</span><h3 className="font-editorial text-3xl tracking-[-.03em] md:text-4xl">{title}</h3><p className="col-start-2 max-w-sm text-sm leading-6 text-ink/60 md:col-start-3">{copy}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="cakupan" className="bg-[#e8ebdf] px-5 py-24 text-ink md:px-10 md:py-32">
          <div className="mx-auto max-w-[1440px]">
            <div className="grid gap-10 border-b border-ink/20 pb-12 md:grid-cols-[1fr_.6fr] md:items-end" data-reveal>
              <div><p className="eyebrow text-forest">05 — Strategi dalam Joblib final</p><h2 className="font-editorial text-[clamp(3rem,7vw,7.4rem)] leading-[.9] tracking-[-.05em]">Lima bahan.<br /><em className="text-forest/65">Pilihan modelnya.</em></h2></div>
              <div className="md:pb-2"><p className="max-w-sm text-sm leading-6 text-ink/65">Notebook 10 memilih strategi per komoditas pada data development sebelum 1 Januari 2024; holdout dipakai terpisah untuk pemeriksaan. Snapshot data: {meta ? formatDate(meta.last_data_date) : "memuat…"}.</p><div className="mt-7 flex items-baseline gap-3"><span className="coverage-number font-editorial text-6xl text-forest">{meta ? Object.keys(meta.commodities).length : "—"}</span><span className="text-xs uppercase tracking-[.2em] text-ink/55">komoditas</span><span className="mx-3 h-8 w-px bg-ink/25" /><span className="coverage-number font-editorial text-6xl text-forest">1–N</span><span className="text-xs uppercase tracking-[.2em] text-ink/55">hari kerja</span></div></div>
            </div>
            <div className="commodity-grid grid gap-px overflow-hidden rounded-2xl border border-forest/15 bg-forest/15 sm:grid-cols-2 lg:grid-cols-5" data-commodity-grid>
              {Object.entries(meta?.commodities || {}).map(([commodityId, name], index) => {
                const modelName = meta?.strategy_by_commodity?.[name] || "Strategi tidak tercatat";
                const arimaConverged = meta?.arima_convergence?.[name];
                return (
                  <button key={commodityId} type="button" onClick={() => { changeCommodity(commodityId); document.getElementById("joblib")?.scrollIntoView({ behavior: "smooth" }); }} className="commodity-tile group flex min-h-48 flex-col justify-between bg-[#f3f1e9] p-5 text-left transition-colors hover:bg-[#dde4d4]">
                    <span className="font-editorial text-lg text-forest/60">0{index + 1}</span><span className="font-editorial text-xl leading-tight text-ink md:text-2xl">{name}</span><span className="mt-5 border-t border-ink/10 pt-3 text-[9px] uppercase tracking-[.12em] text-ink/50">Model joblib</span><strong className="font-editorial text-lg font-normal leading-tight text-forest">{modelName}</strong>{modelName === "ARIMA" && <span className="text-[9px] text-ink/45">Fit final {arimaConverged === true ? "konvergen" : arimaConverged === false ? "perlu ditinjau" : "status tidak tersedia"}</span>}<span className="self-end translate-y-1 text-lg text-forest opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100">↗</span>
                  </button>
                );
              })}
              {!meta && <div className="col-span-full p-8 text-sm text-ink/60">Daftar komoditas dan strategi muncul setelah backend memuat Joblib final.</div>}
            </div>
            <p className="mt-6 text-[10px] leading-5 text-ink/55">Rentang nominal {meta ? `${Math.round((1 - meta.alpha) * 100)}%` : "90%"} hanya terkalibrasi untuk horizon 1–5 hari; coverage aktual dapat berbeda. Proyeksi di atas 5 hari menampilkan jalur titik, tanpa interval tervalidasi. Kalender menghitung Senin–Jumat dan belum mengecualikan hari libur nasional.</p>
          </div>
        </section>

        <section className="px-5 py-24 md:px-10 md:py-36" id="joblib">
          <div className="mx-auto max-w-[1440px]">
            <div className="section-intro grid gap-10 md:grid-cols-[1fr_.55fr] md:items-end" data-reveal>
              <div><p className="eyebrow">06 — Prediksi langsung dari Joblib</p><h2 className="section-title font-editorial text-[clamp(2.8rem,6.3vw,6.8rem)] leading-[.92] tracking-[-.045em]">Bawa satu<br /><em className="text-forest/55">keingintahuan.</em></h2></div>
              <p className="max-w-md pb-2 text-sm leading-6 text-ink/65">Pilih satu dari lima komoditas dan masukkan horizon berapa pun. Model menghitung harga satu hari demi satu hari; horizon riset 1/5/20 hari di atas berasal dari eksperimen notebook yang berbeda.</p>
            </div>

            <div className="forecast-layout mt-14 grid items-start gap-5 xl:grid-cols-[.62fr_1.38fr]" data-reveal>
              <form onSubmit={requestForecast} className="forecast-controls flex h-fit flex-col gap-12 rounded-[1.7rem] bg-forest p-6 text-white md:p-8">
                <div>
                  <span className="text-[10px] uppercase tracking-[.22em] text-white/55">Atur pembacaan</span>
                  <label htmlFor="commodity" className="mt-9 block text-xs text-white/65">Komoditas</label>
                  <select id="commodity" value={commodity} onChange={(event) => changeCommodity(event.target.value)} disabled={!meta} className="mt-2 w-full appearance-none border-b border-white/35 bg-transparent py-3 font-editorial text-2xl outline-none focus:border-lime disabled:opacity-50">
                    {Object.entries(meta?.commodities || {}).map(([id, name]) => <option className="bg-forest" key={id} value={id}>{name}</option>)}
                    {!meta && <option value="">Menunggu API…</option>}
                  </select>
                  <label htmlFor="horizon-days" className="mt-8 block text-xs text-white/65">Jarak proyeksi</label>
                  <div className="mt-3 flex flex-wrap items-center gap-2" id="horizon">
                    {[1, 5, 20].map((days) => <button type="button" onClick={() => changeHorizon(days)} key={days} className={`horizon-choice grid size-9 place-items-center rounded-full border text-[11px] ${horizon === days ? "border-lime bg-lime text-forest" : "border-white/30 text-white"}`} aria-pressed={horizon === days}>{days}</button>)}
                    <span className="px-1 text-[11px] text-white/60">atau</span>
                    <input id="horizon-days" type="number" min="1" step="1" required value={horizon} onChange={(event) => changeHorizon(event.target.value === "" ? "" : Number(event.target.value))} className="w-24 rounded-xl border border-white/35 bg-white/10 px-3 py-2 text-lg text-white outline-none focus:border-lime" />
                    <span className="text-[11px] text-white/60">hari kerja</span>
                  </div>
                </div>
                <div className="mt-12">
                  <button type="submit" disabled={!meta || loading || !Number.isSafeInteger(Number(horizon)) || Number(horizon) < 1} className="forecast-submit group flex w-full items-center justify-between rounded-full bg-lime px-5 py-4 text-sm font-semibold text-forest transition-transform hover:scale-[1.02] disabled:cursor-wait disabled:opacity-60">
                    <span>{loading ? "Sedang membaca…" : "Lihat proyeksi"}</span><span className="text-lg transition-transform group-hover:translate-x-1">↗</span>
                  </button>
                  <p className="mt-4 text-[10px] leading-5 text-white/50">Prediksi dihitung rekursif satu langkah per hari kerja. Interval nominal 90% hanya tersedia sampai 5 hari; kalender belum mengecualikan hari libur nasional.</p>
                  {error && <p role="alert" className="mt-3 text-xs text-[#ffd2be]">{error}</p>}
                  {!error && metaError && <p className="mt-3 text-xs text-[#ffd2be]">Backend lokal belum tersambung; prediksi Joblib belum tersedia.</p>}
                </div>
              </form>

              <ForecastPanel forecast={forecast} loading={loading} commodityName={chosenName} modelName={forecast?.selected_model || selectedStrategy} horizon={horizon} intervalLevel={1 - (meta?.alpha ?? 0.1)} formatMoney={formatMoney} formatDate={formatDate} />
            </div>
          </div>
        </section>

        <PriceHistorySection province={selectedProvince} activeCommodityId={mapCommodityId} />

        <section className="closing-section relative overflow-hidden px-5 py-28 md:px-10 md:py-40" data-closing>
          <div className="closing-orbit absolute -right-24 -top-20 size-[32rem] rounded-full border border-forest/10 md:right-10 md:top-0" />
          <div className="relative mx-auto max-w-[1440px]" data-reveal>
            <p className="eyebrow">Akhir catatan · awal pembacaanmu</p>
            <h2 className="max-w-5xl font-editorial text-[clamp(3.3rem,8vw,8rem)] leading-[.88] tracking-[-.055em]">Lihat perubahan.<br /><em className="pl-[8vw] text-forest/55">Baca kemungkinan.</em></h2>
            <a href="#joblib" className="closing-button mt-10 inline-flex items-center gap-6 rounded-full bg-forest px-7 py-4 text-sm text-white transition-colors hover:bg-[#315941]">Pilih komoditas <span className="text-lime">↗</span></a>
          </div>
          {point && <p className="absolute bottom-8 right-8 hidden text-right text-[10px] uppercase tracking-[.16em] text-ink/50 md:block">Pembacaan terakhir<br /><span className="font-editorial text-xl normal-case tracking-normal text-ink">{chosenName} · Rp {formatMoney(point)}/kg</span></p>}
        </section>
      </main>
      <SiteFooter lastDataDate={meta?.last_data_date} formatDate={formatDate} />
    </div>
  );
}
