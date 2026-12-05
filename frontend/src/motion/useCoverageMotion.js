import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";

export function useCoverageMotion(sectionRef) {
  useGSAP(() => {
    const section = sectionRef.current;
    if (!section || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const gradient = section.querySelector("[data-coverage-gradient]");
    const kicker = section.querySelector("[data-coverage-kicker]");
    const titleLines = gsap.utils.toArray("[data-coverage-title-line]", section);
    const summary = section.querySelector(".coverage-summary");
    const numbers = gsap.utils.toArray(".coverage-number", section);
    const controls = section.querySelector(".coverage-controls");
    const chart = section.querySelector(".coverage-chart");
    const insights = gsap.utils.toArray(".coverage-insights > *", section);
    const deployment = section.querySelector(".coverage-deployment");
    const tiles = gsap.utils.toArray(".commodity-tile", section);
    const shares = gsap.utils.toArray("[data-share-fill]", section);
    const observers = [];

    const observeAnimation = (target, animation) => {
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

    if (gradient) {
      gsap.set(gradient, { y: 18, autoAlpha: 0.65 });
      observeAnimation(section, gsap.timeline({ paused: true }).to(gradient, { y: 0, autoAlpha: 1, duration: 0.9, ease: "power2.out" }));
    }

    const heading = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
    if (kicker) {
      gsap.set(kicker, { x: -34, autoAlpha: 0, letterSpacing: ".4em" });
      heading.to(kicker, { x: 0, autoAlpha: 1, letterSpacing: ".22em", duration: 0.62 }, 0);
    }
    if (titleLines.length) {
      gsap.set(titleLines, { yPercent: 120, xPercent: (index) => index === 0 ? -6 : 6, autoAlpha: 0 });
      heading.to(titleLines, { yPercent: 0, xPercent: 0, autoAlpha: 1, duration: 0.92, stagger: 0.16, ease: "power4.out" }, 0.1);
    }
    if (summary) {
      gsap.set(summary, { x: 42, y: 18, autoAlpha: 0 });
      heading.to(summary, { x: 0, y: 0, autoAlpha: 1, duration: 0.72 }, 0.3);
    }
    if (numbers.length) {
      gsap.set(numbers, { y: 46, rotateX: -55, scale: 0.68, transformPerspective: 700, autoAlpha: 0 });
      heading.to(numbers, { y: 0, rotateX: 0, scale: 1, autoAlpha: 1, duration: 0.62, stagger: 0.12, ease: "back.out(1.7)" }, 0.58);
    }
    if (controls) {
      gsap.set(controls, { y: 22, autoAlpha: 0 });
      heading.to(controls, { y: 0, autoAlpha: 1, duration: 0.62 }, 0.72);
    }
    observeAnimation(section, heading);

    if (chart) {
      gsap.set(chart, { y: 38, autoAlpha: 0.25 });
      observeAnimation(chart, gsap.timeline({ paused: true }).to(chart, { y: 0, autoAlpha: 1, duration: 0.82, ease: "power3.out" }));
    }

    insights.forEach((card, index) => {
      gsap.set(card, { x: index % 2 ? 30 : 42, y: 18, rotateY: index % 2 ? -4 : 6, transformPerspective: 900, autoAlpha: 0 });
      observeAnimation(card, gsap.timeline({ paused: true }).to(card, { x: 0, y: 0, rotateY: 0, autoAlpha: 1, duration: 0.82, ease: "power3.out" }));
    });

    if (shares.length) {
      gsap.set(shares, { scaleX: 0, transformOrigin: "left center" });
      observeAnimation(section.querySelector(".coverage-win-share"), gsap.timeline({ paused: true }).to(shares, { scaleX: 1, duration: 0.72, stagger: 0.1, ease: "power2.out" }));
    }

    if (deployment && tiles.length) {
      gsap.set(tiles, { y: 72, rotateX: -16, scale: 0.94, transformOrigin: "center bottom", transformPerspective: 1100, autoAlpha: 0 });
      observeAnimation(deployment, gsap.timeline({ paused: true }).to(tiles, { y: 0, rotateX: 0, scale: 1, autoAlpha: 1, duration: 0.88, stagger: 0.15, ease: "power3.out" }));
    }

    return () => observers.forEach((observer) => observer.disconnect());
  }, { scope: sectionRef });
}
