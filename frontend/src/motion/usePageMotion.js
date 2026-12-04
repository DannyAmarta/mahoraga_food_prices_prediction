import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function usePageMotion(pageRef) {
  useGSAP(() => {
    const root = pageRef.current;
    if (!root) return undefined;

    const one = (selector) => root.querySelector(selector);
    const many = (selector) => gsap.utils.toArray(selector, root);
    const curtain = one("[data-intro-curtain]");
    const hero = one("[data-hero]");
    const heroMedia = one("[data-hero-media]");
    const heroVideo = one(".hero-video");
    const heroImage = one(".hero-image");
    const heroContent = one("[data-hero-content]");
    const heroIndex = one(".hero-index");
    const heroKicker = one("[data-hero-kicker]");
    const heroTitle = one("[data-hero-title]");
    const heroLines = many(".hero-line");
    const heroNav = one("[data-nav]");
    const heroActions = one("[data-hero-bottom]");
    const heroStats = one(".hero-stats");
    const transition = one("[data-image-transition]");
    const transitionPhoto = one("[data-transition-photo]");
    const transitionWash = one("[data-transition-wash]");
    const transitionContent = many("[data-transition-content]");
    const mapVisual = one("[data-map-visual]");
    const mapIntro = one("[data-map-intro]");
    const horizonResults = one("[data-horizon-results]");
    const revealItems = many("[data-reveal]");
    const methodRows = many("[data-method-row]");
    const commodityTiles = many("[data-commodity-grid] > *");
    const eventTiles = many("[data-event-ribbon] > *");
    const orbit = one(".closing-orbit");

    const media = gsap.matchMedia();
    media.add({
      reduceMotion: "(prefers-reduced-motion: reduce)",
      wideScreen: "(min-width: 900px)",
    }, ({ conditions }) => {
      const reduced = conditions.reduceMotion;
      const wide = conditions.wideScreen;
      let videoIsPlaying = heroVideo?.dataset.videoReady === "true" || Boolean(heroVideo && !heroVideo.paused && heroVideo.readyState >= 2);
      let introIsComplete = false;
      let videoRevealStarted = false;
      const revealVideo = () => {
        if (!videoIsPlaying || !introIsComplete || videoRevealStarted || !heroVideo || !heroImage) return;
        videoRevealStarted = true;
        gsap.timeline({ delay: 0.04 })
          .to(heroImage, { filter: "blur(16px) brightness(1.12) saturate(.78)", scale: 1.045, duration: 0.3, ease: "power2.inOut" })
          .to(heroImage, { autoAlpha: 0, duration: 0.44, ease: "power2.inOut" }, "+=0.08")
          .to(heroVideo, { autoAlpha: 0.94, filter: "blur(0px)", scale: 1, duration: 0.48, ease: "power2.inOut" }, "<");
      };
      const handleVideoPlaying = () => {
        videoIsPlaying = true;
        revealVideo();
      };

      if (reduced || !curtain || !hero || !heroMedia) {
        if (curtain) gsap.set(curtain, { autoAlpha: 0, display: "none", yPercent: 0 });
        if (reduced && transitionWash) gsap.set(transitionWash, { yPercent: -101 });
        if (reduced && heroVideo && heroImage) {
          const showReducedMotionVideo = () => {
            gsap.set(heroImage, { autoAlpha: 0 });
            gsap.set(heroVideo, { autoAlpha: 1, filter: "blur(0px)", scale: 1 });
          };
          heroVideo.addEventListener("playing", showReducedMotionVideo);
          if (videoIsPlaying) showReducedMotionVideo();
          return () => heroVideo.removeEventListener("playing", showReducedMotionVideo);
        }
        return undefined;
      }

      if (heroVideo) heroVideo.addEventListener("playing", handleVideoPlaying);

      gsap.set(curtain, { display: "flex", autoAlpha: 1, yPercent: 0 });
      const intro = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => {
          gsap.set(curtain, { display: "none", yPercent: 0 });
          introIsComplete = true;
          revealVideo();
        },
      });
      intro.to(curtain, { yPercent: -101, duration: 0.85, delay: 0.08, ease: "power4.inOut" });
      intro.call(() => {
        gsap.set(curtain, { display: "none", yPercent: 0 });
        introIsComplete = true;
        revealVideo();
      });
      if (heroNav) intro.fromTo(heroNav, { y: -16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5 }, "-=0.38");
      intro.fromTo(heroMedia, { autoAlpha: 0.72 }, { autoAlpha: 1, duration: 1.05, ease: "power2.inOut" }, "-=0.4");
      if (heroKicker) intro.fromTo(heroKicker, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.42 }, "-=0.62");
      if (heroLines.length) intro.fromTo(heroLines, { yPercent: 105, rotate: 1.2, autoAlpha: 0 }, { yPercent: 0, rotate: 0, autoAlpha: 1, duration: 0.78, stagger: 0.11, ease: "power4.out" }, "-=0.46");
      if (heroActions) intro.fromTo(heroActions, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.58 }, "-=0.36");
      if (heroStats) intro.fromTo(heroStats, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5 }, "-=0.32");

      if (wide) {
        const heroExit = gsap.timeline({
          scrollTrigger: {
            trigger: hero,
            start: "top top",
            end: "bottom top",
            scrub: 0.55,
            invalidateOnRefresh: true,
          },
        });
        heroExit.to(heroMedia, { scale: 1.04, yPercent: 1, autoAlpha: 0, duration: 1, ease: "none" }, 0);
        if (heroContent) heroExit.to(heroContent, { y: -24, autoAlpha: 0, duration: 0.4, ease: "none" }, 0.02);
        if (heroIndex) heroExit.to(heroIndex, { autoAlpha: 0, duration: 0.4, ease: "none" }, 0.02);

        if (transition && transitionPhoto && transitionWash && transitionContent.length) {
          const imagePassage = gsap.timeline({
            scrollTrigger: {
              trigger: transition,
              start: "top top",
              end: () => `+=${Math.round(window.innerHeight * 1.05)}`,
              pin: true,
              pinSpacing: true,
              scrub: 0.65,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            },
          });
          imagePassage.fromTo(transitionPhoto, { scale: 1.06, filter: "brightness(1.08) saturate(.82)" }, { scale: 1, filter: "brightness(1) saturate(.92)", duration: 1, ease: "none" });
          imagePassage.to(transitionWash, { yPercent: -101, duration: 1, ease: "none" }, 0);
          imagePassage.fromTo(transitionContent, { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.34, stagger: 0.055, ease: "none" }, 0.42);
        }
      } else if (!reduced && transition && transitionPhoto && transitionWash && transitionContent.length) {
        const mobilePassage = gsap.timeline({
          scrollTrigger: {
            trigger: transition,
            start: "top bottom",
            end: "top top",
            scrub: 0.45,
            invalidateOnRefresh: true,
          },
        });
        mobilePassage.fromTo(transitionPhoto, { scale: 1.045 }, { scale: 1, duration: 1, ease: "none" }, 0);
        mobilePassage.fromTo(transitionWash, { yPercent: 0 }, { yPercent: -101, duration: 1, ease: "none" }, 0);
        mobilePassage.fromTo(transitionContent, { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.72, stagger: 0.06, ease: "none" }, 0.28);
      }

      revealItems.forEach((element) => {
        gsap.fromTo(element, { y: 22, autoAlpha: 0 }, {
          y: 0,
          autoAlpha: 1,
          ease: "none",
          scrollTrigger: { trigger: element, start: "top 88%", end: "top 64%", scrub: 0.55, invalidateOnRefresh: true },
        });
      });

      if (mapVisual) gsap.fromTo(mapVisual, { y: 20, autoAlpha: 0.55 }, {
        y: 0,
        autoAlpha: 1,
        ease: "none",
        scrollTrigger: { trigger: mapVisual, start: "top 88%", end: "top 60%", scrub: 0.55 },
      });

      if (mapIntro) gsap.fromTo(mapIntro, { y: 26, autoAlpha: 0.2 }, {
        y: 0,
        autoAlpha: 1,
        ease: "none",
        scrollTrigger: { trigger: mapIntro, start: "top 92%", end: "top 62%", scrub: 0.45, invalidateOnRefresh: true },
      });

      if (horizonResults) gsap.fromTo(horizonResults, { y: 22, autoAlpha: 0.5 }, {
        y: 0,
        autoAlpha: 1,
        ease: "none",
        scrollTrigger: { trigger: horizonResults, start: "top 88%", end: "top 62%", scrub: 0.5, invalidateOnRefresh: true },
      });

      const methodTrack = one("[data-method-track]");
      if (methodRows.length && methodTrack) gsap.fromTo(methodRows, { x: -22, autoAlpha: 0 }, {
        x: 0,
        autoAlpha: 1,
        ease: "none",
        stagger: 0.1,
        scrollTrigger: { trigger: methodTrack, start: "top 84%", end: "bottom 58%", scrub: 0.55 },
      });

      if (commodityTiles.length) gsap.fromTo(commodityTiles, { y: 24, autoAlpha: 0 }, {
        y: 0,
        autoAlpha: 1,
        stagger: 0.07,
        ease: "none",
        scrollTrigger: { trigger: one("[data-commodity-grid]"), start: "top 88%", end: "top 54%", scrub: 0.55 },
      });

      if (eventTiles.length) gsap.fromTo(eventTiles, { y: 24, autoAlpha: 0 }, {
        y: 0,
        autoAlpha: 1,
        stagger: 0.07,
        ease: "none",
        scrollTrigger: { trigger: one("[data-event-ribbon]"), start: "top 88%", end: "top 54%", scrub: 0.55 },
      });

      const coverageNumbers = many(".coverage-number");
      if (coverageNumbers.length) gsap.fromTo(coverageNumbers, { y: 16, autoAlpha: 0 }, {
        y: 0,
        autoAlpha: 1,
        stagger: 0.08,
        ease: "none",
        scrollTrigger: { trigger: one("#cakupan"), start: "top 78%", end: "top 42%", scrub: 0.55 },
      });

      if (orbit) gsap.to(orbit, {
        rotate: 28,
        scale: 1.06,
        ease: "none",
        scrollTrigger: { trigger: one("[data-closing]"), start: "top bottom", end: "bottom top", scrub: 0.7 },
      });

      const hoverTargets = many(".nav-link, .nav-cta, .closing-button, .forecast-submit");
      const hoverHandlers = hoverTargets.map((element) => {
        const enter = () => gsap.to(element, { y: -2, duration: 0.18, ease: "power2.out", overwrite: "auto" });
        const leave = () => gsap.to(element, { y: 0, duration: 0.24, ease: "power2.out", overwrite: "auto" });
        element.addEventListener("mouseenter", enter);
        element.addEventListener("mouseleave", leave);
        return [element, enter, leave];
      });

      if (heroTitle) heroTitle.setAttribute("aria-label", heroTitle.textContent.replace(/\s+/g, " ").trim());

      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh, { once: true });
      root.querySelectorAll("img").forEach((image) => image.addEventListener("load", refresh, { once: true }));
      if (document.readyState === "complete") requestAnimationFrame(refresh);

      return () => {
        if (heroVideo) heroVideo.removeEventListener("playing", handleVideoPlaying);
        hoverHandlers.forEach(([element, enter, leave]) => {
          element.removeEventListener("mouseenter", enter);
          element.removeEventListener("mouseleave", leave);
        });
        window.removeEventListener("load", refresh);
        root.querySelectorAll("img").forEach((image) => image.removeEventListener("load", refresh));
      };
    });

    return () => media.revert();
  }, { scope: pageRef });
}
