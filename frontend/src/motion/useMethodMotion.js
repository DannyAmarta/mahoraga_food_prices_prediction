import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";

export function useMethodMotion(sectionRef) {
  useGSAP(() => {
    const section = sectionRef.current;
    if (!section || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const heading = section.querySelector(".method-heading");
    const kicker = section.querySelector("[data-method-kicker]");
    const titleLines = gsap.utils.toArray("[data-method-title-line]", section);
    const rows = gsap.utils.toArray("[data-method-row]", section);
    const wave = section.querySelector("[data-method-wave]");
    const headingReveal = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
    if (kicker) {
      gsap.set(kicker, { y: 14, autoAlpha: 0, letterSpacing: ".34em" });
      headingReveal.to(kicker, { y: 0, autoAlpha: 1, letterSpacing: ".22em", duration: 0.62 }, 0);
    }
    if (titleLines.length) {
      gsap.set(titleLines, { yPercent: 120, autoAlpha: 0.55 });
      headingReveal.to(titleLines, {
        yPercent: 0,
        autoAlpha: 1,
        duration: 1.22,
        stagger: 0.2,
        clearProps: "transform",
      }, 0.08);
    }

    const rowReveal = gsap.timeline({ paused: true, defaults: { ease: "power2.out" } });
    if (rows.length) {
      gsap.set(rows, { y: 28, autoAlpha: 0 });
      rowReveal.to(rows, { y: 0, autoAlpha: 1, duration: 0.82, stagger: 0.2 }, 0);
    }

    const observers = [];
    const animateOnVisibility = (target, animation) => {
      if (!target) return;
      if (!("IntersectionObserver" in window)) {
        animation.restart();
        return;
      }

      let hasEntered = false;
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            hasEntered = true;
            animation.restart();
          } else if (hasEntered) {
            animation.pause(0);
          }
        });
      }, { rootMargin: "0px 0px -12% 0px", threshold: 0.04 });
      observer.observe(target);
      observers.push(observer);
    };

    animateOnVisibility(heading, headingReveal);
    const track = section.querySelector("[data-method-track]");
    animateOnVisibility(track && rows.length ? track : null, rowReveal);
    if (wave) {
      gsap.set(wave, { y: 20 });
      const waveReveal = gsap.timeline({ paused: true }).to(wave, { y: 0, duration: 0.85, ease: "power2.out" });
      animateOnVisibility(section, waveReveal);
    }

    return () => observers.forEach((observer) => observer.disconnect());
  }, { scope: sectionRef });
}
