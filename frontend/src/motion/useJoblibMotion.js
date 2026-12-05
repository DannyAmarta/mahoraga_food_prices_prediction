import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";

gsap.registerPlugin(useGSAP);

export function useJoblibMotion(sectionRef) {
  useGSAP(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const wave = section.querySelector("[data-joblib-wave]");
    const kicker = section.querySelector("[data-joblib-kicker]");
    const titleLines = gsap.utils.toArray("[data-joblib-title-line]", section);
    const copy = section.querySelector("[data-joblib-copy]");
    const layout = section.querySelector(".forecast-layout");
    const controls = section.querySelector(".forecast-controls");
    const panel = section.querySelector(".forecast-result");
    const observers = [];

    const observeVisibility = (target, onEnter, onLeave) => {
      if (!target || !("IntersectionObserver" in window)) return;
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? onEnter() : onLeave()));
      }, { threshold: 0.08, rootMargin: "-8% 0px -8% 0px" });
      observer.observe(target);
      observers.push(observer);
    };

    const arrival = gsap.timeline({ paused: true });
    if (wave) arrival.fromTo(wave,
      { y: -28, autoAlpha: 0.18, scaleX: 0.9 },
      { y: 0, autoAlpha: 1, scaleX: 1, duration: 1.05, ease: "power3.out" }, 0);
    if (kicker) arrival.fromTo(kicker,
      { x: -24, y: 10, autoAlpha: 0, letterSpacing: ".4em" },
      { x: 0, y: 0, autoAlpha: 1, letterSpacing: ".22em", duration: 0.8, ease: "power3.out" }, 0.08);
    if (titleLines.length) arrival.fromTo(titleLines,
      { yPercent: 125, autoAlpha: 0, scale: 0.94, filter: "blur(10px)" },
      { yPercent: 0, autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 1.25, stagger: 0.34, ease: "power4.out" }, 0.16);
    if (copy) arrival.fromTo(copy,
      { y: 28, autoAlpha: 0, filter: "blur(6px)" },
      { y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.95, ease: "power3.out" }, 0.55);

    const modeLine = section.querySelector(".joblib-mode-line");
    if (modeLine) arrival.fromTo(modeLine,
      { y: 18, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.85, ease: "power3.out" }, 0.72);

    let arrivalDelay;
    const playArrival = () => {
      arrivalDelay?.kill();
      arrivalDelay = gsap.delayedCall(0.65, () => arrival.restart());
    };
    const resetArrival = () => { arrivalDelay?.kill(); arrival.pause(0); };
    observeVisibility(section, playArrival, resetArrival);

    if (layout && (controls || panel)) {
      const layoutEntry = gsap.timeline({ paused: true });
      if (controls) layoutEntry.fromTo(controls,
        { y: 52, autoAlpha: 0, scale: 0.985 },
        { y: 0, autoAlpha: 1, scale: 1, duration: 1.15, ease: "power3.out" }, 0.12);
      if (panel) layoutEntry.fromTo(panel,
        { y: 66, autoAlpha: 0, scale: 0.985 },
        { y: 0, autoAlpha: 1, scale: 1, duration: 1.35, ease: "power3.out" }, 0.35);
      let layoutDelay;
      const playLayout = () => {
        layoutDelay?.kill();
        layoutDelay = gsap.delayedCall(0.6, () => layoutEntry.restart());
      };
      const resetLayout = () => { layoutDelay?.kill(); layoutEntry.pause(0); };
      observeVisibility(layout, playLayout, resetLayout);
    }

    return () => observers.forEach((observer) => observer.disconnect());
  }, { scope: sectionRef });
}
