export default function EventSection({ eventCards, eventSpatialType }) {
  return (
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
  );
}
