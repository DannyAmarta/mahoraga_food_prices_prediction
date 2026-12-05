import { useRef } from "react";
import { useMethodMotion } from "../motion/useMethodMotion.js";

export default function MethodSection() {
  const sectionRef = useRef(null);
  useMethodMotion(sectionRef);

  return (
<section ref={sectionRef} id="metode" className="method-section relative isolate bg-[#f7f6f0] px-5 pt-40 pb-40 md:px-10 md:pt-60 md:pb-64">
          <div className="method-wave-divider" data-method-wave aria-hidden="true">
            <svg viewBox="0 0 1440 140" preserveAspectRatio="none" focusable="false">
              <path d="M0 72 C105 56 132 13 250 22 C368 31 376 105 510 94 C634 84 635 28 765 35 C901 42 894 108 1037 97 C1173 87 1182 31 1310 38 C1367 41 1404 64 1440 59 L1440 140 L0 140 Z" fill="#f7f6f0" />
            </svg>
          </div>
          <div className="relative z-10 mx-auto max-w-[1440px]">
            <div className="grid gap-10 md:grid-cols-[.72fr_1.28fr]">
              <div className="method-heading"><p className="eyebrow" data-method-kicker>04 — Cara kerja model</p><h2 className="font-editorial text-[clamp(2.7rem,5.8vw,6.3rem)] leading-[.92] tracking-[-.05em]" aria-label="Dari data ke proyeksi."><span className="method-title-line"><span data-method-title-line>Dari data</span></span><span className="method-title-line"><span data-method-title-line>ke <em>proyeksi.</em></span></span></h2></div>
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
  );
}
