export default function HeroSection({ heroVideoReady, setHeroVideoReady, meta, metaError, formatShortDate }) {
  return (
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
  );
}
