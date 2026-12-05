import { useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export default function ClosingSection() {
  const sectionRef = useRef(null);

  useGSAP(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const titleLines = gsap.utils.toArray("[data-closing-line]", section);
    const goals = gsap.utils.toArray("[data-closing-goal]", section);
    let sectionIsVisible = false;
    const timeline = gsap.timeline({
      paused: true,
      defaults: { ease: "power2.out" },
    });

    timeline.fromTo("[data-closing-kicker]", { y: 12, autoAlpha: 0, letterSpacing: ".34em" }, {
      y: 0, autoAlpha: 1, letterSpacing: ".2em", duration: 1.05,
    });
    timeline.fromTo(titleLines, { yPercent: 112, autoAlpha: 0, filter: "blur(7px)" }, {
      yPercent: 0, autoAlpha: 1, filter: "blur(0px)", duration: 1.55, stagger: 0.3,
    }, "-=0.12");
    timeline.fromTo("[data-closing-copy]", { y: 20, autoAlpha: 0, filter: "blur(4px)" }, {
      y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 1.15,
    }, "-=0.38");
    timeline.fromTo(goals, { y: 18, autoAlpha: 0 }, {
      y: 0, autoAlpha: 1, duration: 0.95, stagger: 0.2,
    }, "-=0.42");
    timeline.fromTo("[data-closing-thanks]", { autoAlpha: 0, letterSpacing: ".2em" }, {
      autoAlpha: 1, letterSpacing: ".12em", duration: 1.25,
    }, "-=0.18");
    timeline.fromTo("[data-closing-mahoraga]", { y: 30, autoAlpha: 0 }, {
      y: 0, autoAlpha: 1, duration: 1.5, ease: "power2.out",
    }, "-=0.7");

    gsap.set("[data-closing-kicker]", { y: 12, autoAlpha: 0, letterSpacing: ".34em" });
    gsap.set(titleLines, { yPercent: 112, autoAlpha: 0, filter: "blur(7px)" });
    gsap.set("[data-closing-copy]", { y: 20, autoAlpha: 0, filter: "blur(4px)" });
    gsap.set(goals, { y: 18, autoAlpha: 0 });
    gsap.set("[data-closing-thanks]", { autoAlpha: 0, letterSpacing: ".2em" });
    gsap.set("[data-closing-mahoraga]", { y: 30, autoAlpha: 0 });

    const sourceStamp = section.querySelector("[data-closing-source]");
    const stampTimeline = gsap.timeline({ paused: true });
    stampTimeline.fromTo(sourceStamp, { y: -92, rotate: -7, scale: 1.05, autoAlpha: 0, filter: "blur(4px)" }, {
      y: 7, rotate: 1.6, scale: 0.985, autoAlpha: 1, filter: "blur(0px)", duration: 0.9, ease: "power3.in",
    });
    stampTimeline.to(sourceStamp, { y: 0, rotate: 0, scale: 1, duration: 0.75, ease: "back.out(1.5)" });
    stampTimeline.fromTo("[data-stamp-echo]", { scale: 0.68, autoAlpha: 0.55 }, {
      scale: 1.35, autoAlpha: 0, duration: 0.9, ease: "power2.out",
    }, "-=0.72");
    gsap.set(sourceStamp, { y: -92, rotate: -7, scale: 1.05, autoAlpha: 0, filter: "blur(4px)" });
    const stampObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) stampTimeline.restart();
      else stampTimeline.pause(0);
    }, { threshold: 0.15 });
    stampObserver.observe(sourceStamp);

    const farewellBreath = gsap.to(titleLines[2], {
      y: -3,
      autoAlpha: 0.78,
      duration: 2.6,
      ease: "sine.inOut",
      repeat: -1,
      repeatDelay: 1.25,
      yoyo: true,
      paused: true,
    });
    timeline.eventCallback("onComplete", () => {
      if (sectionIsVisible) farewellBreath.play();
    });

    const sectionObserver = new IntersectionObserver(([entry]) => {
      sectionIsVisible = entry.isIntersecting;
      if (entry.isIntersecting) timeline.restart();
      else {
        timeline.pause(0);
        farewellBreath.pause(0);
      }
    }, { threshold: 0.12 });
    sectionObserver.observe(section);

    return () => {
      sectionObserver.disconnect();
      stampObserver.disconnect();
    };
  }, { scope: sectionRef });

  return (
    <section ref={sectionRef} className="closing-section relative overflow-hidden px-5 py-24 md:px-10 md:py-36" data-closing>
      <div className="closing-orbit absolute -right-24 -top-20 size-[32rem] rounded-full border border-forest/10 md:right-10 md:top-0" aria-hidden="true" />
      <div className="relative mx-auto max-w-[1440px]">
        <div className="grid items-center gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:gap-10 xl:gap-16">
          <div className="min-w-0">
            <p className="eyebrow" data-closing-kicker>Konteks · Inefficient logistics and supply chains</p>

            <h2 className="relative z-10 mt-7 max-w-6xl font-editorial text-[clamp(2.25rem,4.5vw,5.5rem)] leading-[.92] tracking-[-.055em]" aria-label="Harga memberi sinyal. Rantai pasok menentukan seberapa jauh dampaknya.">
              <span className="closing-line-mask block overflow-hidden pb-1"><span className="inline-block" data-closing-line>Harga memberi sinyal.</span></span>
              <span className="closing-line-mask block overflow-hidden pb-1"><span className="inline-block" data-closing-line>Rantai pasok menentukan</span></span>
              <span className="closing-line-mask block overflow-hidden pb-1 pl-[2vw]"><em className="inline-block text-forest/60" data-closing-line>seberapa jauh dampaknya.</em></span>
            </h2>

            <div className="mt-8 border-t border-ink/15 pt-6 md:mt-10 md:pt-7">
              <p className="max-w-2xl text-sm leading-7 text-ink/65 md:text-base md:leading-8" data-closing-copy>
                Ketika distribusi menghadapi hambatan, perubahan harga dapat terasa berbeda antardaerah. Proyek ini membandingkan harga di 34 provinsi dan menampilkan proyeksi nasional jangka pendek. Data yang tersedia belum mengukur biaya logistik, jadi belum bisa memastikan penyebab perbedaan tersebut.
              </p>

              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <article className="closing-goal border border-ink/15 bg-white/25 p-5 md:p-6" data-closing-goal>
                  <span className="eyebrow text-forest">#9 · SDG</span>
                  <h3 className="mt-4 font-editorial text-xl leading-tight text-ink md:text-2xl">Industry, Innovation and Infrastructure</h3>
                  <p className="mt-3 text-xs leading-5 text-ink/55">Infrastruktur dan inovasi untuk mendukung rantai pasok pangan yang lebih tangguh.</p>
                </article>
                <article className="closing-goal border border-ink/15 bg-white/25 p-5 md:p-6" data-closing-goal>
                  <span className="eyebrow text-forest">#11 · SDG</span>
                  <h3 className="mt-4 font-editorial text-xl leading-tight text-ink md:text-2xl">Sustainable Cities and Communities</h3>
                  <p className="mt-3 text-xs leading-5 text-ink/55">Memahami perubahan harga sebagai bagian dari ketahanan komunitas.</p>
                </article>
              </div>
            </div>

            <div className="mt-10 flex flex-col gap-6 border-t border-ink/15 pt-6 sm:flex-row sm:items-end sm:justify-between md:mt-12">
              <a
                href="https://github.com/DannyAmarta/mahoraga_food_prices_prediction"
                target="_blank"
                rel="noreferrer"
                className="closing-source-stamp group relative inline-flex w-fit items-center gap-3 border-2 border-double border-forest/55 bg-paper/80 px-4 py-3 text-forest shadow-[0_3px_0_0_rgba(41,73,54,0.16)] transition-shadow hover:shadow-[0_5px_0_0_rgba(41,73,54,0.2)]"
                data-closing-source
              >
                <img src="/assets/Mahoraga.webp" alt="" aria-hidden="true" className="h-10 w-auto shrink-0 object-contain" />
                <span className="flex flex-col gap-1 text-left">
                  <span className="font-editorial text-lg leading-none">View the project on GitHub</span>
                  <span className="text-[8px] uppercase tracking-[.2em] text-ink/45">Open source · project repository</span>
                </span>
                <span className="ml-2 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" aria-hidden="true">↗</span>
              </a>

              <div className="flex items-end justify-between gap-4 sm:ml-auto sm:justify-end">
                <p className="font-editorial text-lg italic text-ink/60" data-closing-thanks>Thanks for stopping by.</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center md:self-stretch">
            <img src="/assets/Mahoraga.webp" alt="Mahoraga" loading="lazy" decoding="async" className="closing-mahoraga h-56 w-auto object-contain object-bottom sm:h-64 md:h-[clamp(28rem,45vw,42rem)]" data-closing-mahoraga />
          </div>
        </div>
      </div>
    </section>
  );
}
