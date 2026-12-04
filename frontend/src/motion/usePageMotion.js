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
    const transitionWords = many("[data-transition-word]");
    const mapVisual = one("[data-map-visual]");
    const mapIntro = one("[data-map-intro]");
    const mapKickerLine = one("[data-map-kicker-line]");
    const mapKickerText = one("[data-map-kicker-text]");
    const mapTitleFirst = one("[data-map-title-first]");
    const mapTitleSecond = one("[data-map-title-second]");
    const mapCopyLines = many("[data-map-copy-first], [data-map-copy-second]");
    const mapLegendLabels = many("[data-map-legend-label]");
    const mapLegendCount = one("[data-map-count]");
    const mapPriceGradient = one("[data-map-price-gradient]");
    const mapNote = one("[data-map-note]");
    const horizonResults = one("[data-horizon-results]");
    const horizonKicker = one("[data-horizon-kicker]");
    const horizonTitleFirst = one("[data-horizon-title-first]");
    const horizonTitleSecond = one("[data-horizon-title-second]");
    const horizonDescription = one("[data-horizon-description]");
    const horizonLegend = one("[data-horizon-legend]");
    const horizonGridlines = many(".horizon-gridline");
    const horizonBars = many(".horizon-bar");
    const horizonChartLabels = many(".horizon-chart-group text");
    const meridianBridge = one("[data-meridian-bridge]");
    const revealItems = many("[data-reveal]");
    const methodRows = many("[data-method-row]");
    const commodityTiles = many("[data-commodity-grid] > *");
    const eventTiles = many("[data-event-card]");
    const eventSpatialTypes = many("[data-event-spatial-type]");
    const eventSection = one("[data-event-section]");
    const eventIntro = one("[data-event-intro]");
    const eventIntroKicker = one("[data-event-intro-kicker]");
    const eventIntroLines = many("[data-event-intro-line]");
    const eventIntroCopy = one("[data-event-intro-copy]");
    const eventStage = one("[data-event-stage]");
    const eventWorld = one("[data-event-world]");
    const eventCoda = one("[data-event-coda]");
    const eventOutroKicker = one("[data-event-outro-kicker]");
    const eventOutroLines = many("[data-event-outro-line]");
    const eventOutroCopy = one("[data-event-outro-copy]");
    const eventExitWash = one("[data-event-exit-wash]");
    const eventProgress = one("[data-event-progress]");
    const eventDepthReadout = one("[data-event-depth]");
    const eventVelocityReadout = one("[data-event-velocity]");
    const eventFovReadout = one("[data-event-fov]");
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
      let eventEngineCleanup;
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

        if (transition && transitionWords.length) {
          const textPassage = gsap.timeline({
            scrollTrigger: {
              trigger: transition,
              start: "top top",
              end: () => `+=${Math.round(window.innerHeight * 0.95)}`,
              pin: true,
              pinSpacing: true,
              scrub: 0.65,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            },
          });
          textPassage.fromTo(transitionWords, { color: "#c9c7bd" }, {
            color: "#28271f",
            duration: 0.32,
            stagger: 0.012,
            ease: "none",
          }, 0.04);
        }
      } else if (!reduced && transition && transitionWords.length) {
        const mobilePassage = gsap.timeline({
          scrollTrigger: {
            trigger: transition,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.45,
            invalidateOnRefresh: true,
          },
        });
        mobilePassage.fromTo(transitionWords, { color: "#c9c7bd" }, {
          color: "#28271f",
          duration: 0.28,
          stagger: 0.012,
          ease: "none",
        }, 0.04);
      }

      revealItems.forEach((element) => {
        gsap.fromTo(element, { y: 22, autoAlpha: 0 }, {
          y: 0,
          autoAlpha: 1,
          ease: "none",
          scrollTrigger: { trigger: element, start: "top 88%", end: "top 64%", scrub: 0.55, invalidateOnRefresh: true },
        });
      });

      if (eventIntro) {
        const introTypography = gsap.timeline({
          scrollTrigger: { trigger: eventIntro, start: "top 88%", end: "top 38%", scrub: 0.8, invalidateOnRefresh: true },
        });
        if (eventIntroKicker) introTypography.fromTo(eventIntroKicker,
          { y: 10, autoAlpha: 0, letterSpacing: ".38em" },
          { y: 0, autoAlpha: 1, letterSpacing: ".22em", ease: "none" }, 0);
        if (eventIntroLines.length) introTypography.fromTo(eventIntroLines,
          { yPercent: 112, xPercent: -1.5, autoAlpha: 0 },
          { yPercent: 0, xPercent: 0, autoAlpha: 1, stagger: 0.13, ease: "none" }, 0.12);
        if (eventIntroCopy) introTypography.fromTo(eventIntroCopy,
          { y: 18, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, ease: "none" }, 0.52);
      }

      if (mapVisual) gsap.fromTo(mapVisual, { y: 20, autoAlpha: 0.55 }, {
        y: 0,
        autoAlpha: 1,
        ease: "none",
        scrollTrigger: { trigger: mapVisual, start: "top 88%", end: "top 60%", scrub: 0.55 },
      });

      if (mapIntro) {
        const mapTypography = gsap.timeline({
          scrollTrigger: { trigger: mapIntro, start: "top 91%", end: "top 42%", scrub: 0.7, invalidateOnRefresh: true },
        });
        if (mapKickerLine) mapTypography.fromTo(mapKickerLine, { scaleX: 0 }, { scaleX: 1, ease: "none" }, 0);
        if (mapKickerText) mapTypography.fromTo(mapKickerText, { x: -14, autoAlpha: 0, letterSpacing: ".34em" }, { x: 0, autoAlpha: 1, letterSpacing: ".22em", ease: "none" }, 0.04);
        if (mapTitleFirst) mapTypography.fromTo(mapTitleFirst, { x: "-8vw", autoAlpha: 0, letterSpacing: ".015em" }, { x: 0, autoAlpha: 1, letterSpacing: "-.05em", ease: "none" }, 0.1);
        if (mapTitleSecond) mapTypography.fromTo(mapTitleSecond, { x: "8vw", autoAlpha: 0, letterSpacing: ".045em" }, { x: 0, autoAlpha: 1, letterSpacing: "-.025em", ease: "none" }, 0.15);
        if (mapCopyLines.length) mapTypography.fromTo(mapCopyLines, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.06, ease: "none" }, 0.48);
        if (mapLegendLabels.length) mapTypography.fromTo(mapLegendLabels, { y: 6, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.04, ease: "none" }, 0.72);
        if (mapLegendCount) mapTypography.fromTo(mapLegendCount, { autoAlpha: 0 }, { autoAlpha: 1, ease: "none" }, 0.78);
        if (mapPriceGradient) mapTypography.fromTo(mapPriceGradient, { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, ease: "none" }, 0.72);
        if (mapNote) mapTypography.fromTo(mapNote, { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ease: "none" }, 0.82);
      }

      if (horizonResults) {
        const horizonEntrance = gsap.timeline({
          scrollTrigger: { trigger: horizonResults, start: "top 90%", end: "top 40%", scrub: 0.68, invalidateOnRefresh: true },
        });
        if (horizonKicker) horizonEntrance.fromTo(horizonKicker, { x: -12, autoAlpha: 0, letterSpacing: ".32em" }, { x: 0, autoAlpha: 1, letterSpacing: ".22em", ease: "none" }, 0);
        if (horizonTitleFirst) horizonEntrance.fromTo(horizonTitleFirst, { x: "-7vw", autoAlpha: 0, letterSpacing: ".01em" }, { x: 0, autoAlpha: 1, letterSpacing: "-.04em", ease: "none" }, 0.08);
        if (horizonTitleSecond) horizonEntrance.fromTo(horizonTitleSecond, { x: "7vw", autoAlpha: 0, letterSpacing: ".05em" }, { x: 0, autoAlpha: 1, letterSpacing: "-.02em", ease: "none" }, 0.14);
        if (horizonDescription) horizonEntrance.fromTo(horizonDescription, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ease: "none" }, 0.36);
        if (horizonLegend) horizonEntrance.fromTo(horizonLegend, { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ease: "none" }, 0.42);
        if (horizonGridlines.length) horizonEntrance.fromTo(horizonGridlines, { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, stagger: 0.045, ease: "none" }, 0.46);
        if (horizonChartLabels.length) horizonEntrance.fromTo(horizonChartLabels, { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.045, ease: "none" }, 0.52);
        if (horizonBars.length) horizonEntrance.fromTo(horizonBars, { scaleY: 0, transformOrigin: "center bottom" }, { scaleY: 1, stagger: { each: 0.035, from: "start" }, ease: "none" }, 0.56);
        if (meridianBridge) horizonEntrance.fromTo(meridianBridge, { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, ease: "none" }, 0);
      }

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

      if (eventTiles.length && eventStage && eventWorld && wide) {
        const cardCount = eventTiles.filter((card) => card.dataset.eventCopy === "0").length;
        const loopCount = 2;
        const cardSpacing = 760;
        const loopDepth = cardCount * cardSpacing;
        const travelDistance = loopDepth * loopCount;
        const eventTypeElements = eventSpatialTypes;
        const scatter = [
          [-0.43, -0.24], [0.25, 0.27], [-0.08, 0.06], [0.42, -0.29],
          [-0.34, 0.31], [0.12, -0.36], [0.44, 0.19], [-0.2, 0.38],
          [0.04, -0.16], [0.34, 0.02],
        ];
        const stagePerspective = gsap.quickTo(eventStage, "perspective", { duration: 0.38, ease: "power2.out" });
        const setWorldDepth = gsap.quickSetter(eventWorld, "z", "px");
        const setWorldLift = gsap.quickSetter(eventWorld, "y", "px");
        const setEventProgress = eventProgress ? gsap.quickSetter(eventProgress, "scaleX") : undefined;
        const modulo = (value, divisor) => ((value % divisor) + divisor) % divisor;
        const seeded = (value) => modulo(Math.sin(value * 12.9898 + 78.233) * 43758.5453, 1);
        let lastReadout = "";
        let lastHudUpdate = 0;
        eventStage.classList.add("is-3d");

        eventTiles.forEach((card) => {
          const stageWidth = eventStage.clientWidth;
          const stageHeight = eventStage.clientHeight;
          const index = Number(card.dataset.eventIndex);
          const copy = Number(card.dataset.eventCopy);
          const staticDepth = cardSpacing * (0.5 + index) + copy * loopDepth;
          const [scatterX, scatterY] = scatter[index % scatter.length];
          const x = scatterX * stageWidth * 0.72;
          const y = scatterY * stageHeight * 0.72;

          gsap.set(card, {
            xPercent: -50,
            yPercent: -50,
            x,
            y,
            z: -staticDepth,
            rotateX: (seeded(index * 3 + 3) - 0.5) * 22,
            rotateY: (seeded(index * 3 + 4) - 0.5) * 30,
            rotateZ: (seeded(index * 3 + 5) - 0.5) * 12,
          });
        });

        eventTypeElements.forEach((label) => {
          const stageWidth = eventStage.clientWidth;
          const stageHeight = eventStage.clientHeight;
          const copy = Number(label.dataset.eventCopy);
          const baseDepth = Number(label.dataset.spatialDepth) * cardSpacing + cardSpacing * 0.65;
          const staticDepth = baseDepth + copy * loopDepth;
          const perspectiveCompensation = 1 + baseDepth / 1000;
          gsap.set(label, {
            xPercent: -50,
            yPercent: -50,
            x: Number(label.dataset.spatialX) * stageWidth * perspectiveCompensation,
            y: Number(label.dataset.spatialY) * stageHeight * perspectiveCompensation,
            z: -staticDepth,
            rotateZ: Number(label.dataset.spatialRotation),
          });
          label.dataset.staticDepth = String(staticDepth);
        });

        const renderEventSpace = (travel) => {
          setWorldLift(-eventStage.clientHeight * 0.12);
          setWorldDepth(travel);

          eventTiles.forEach((card) => {
            const index = Number(card.dataset.eventIndex);
            const copy = Number(card.dataset.eventCopy);
            const staticDepth = cardSpacing * (0.5 + index) + copy * loopDepth;
            const depth = staticDepth - travel;
            if (depth > 5200) {
              if (card.style.visibility !== "hidden") gsap.set(card, { autoAlpha: 0 });
              return;
            }
            const fog = Math.exp(-Math.max(depth, 0) / 1800) * gsap.utils.clamp(0, 1, depth / 180);
            gsap.set(card, { autoAlpha: fog });
          });

          eventTypeElements.forEach((label) => {
            const depth = Number(label.dataset.staticDepth) - travel;
            if (depth > 1900) {
              if (label.style.visibility !== "hidden") gsap.set(label, { autoAlpha: 0 });
              return;
            }
            const perspectiveCompensation = 1 + Math.max(depth, 0) / 1000;
            const x = Number(label.dataset.spatialX) * eventStage.clientWidth * perspectiveCompensation;
            const y = Number(label.dataset.spatialY) * eventStage.clientHeight * perspectiveCompensation;
            const scale = Math.pow(perspectiveCompensation, 0.45);
            const nearFade = gsap.utils.clamp(0, 1, depth / 320);
            const farFade = 1 - gsap.utils.clamp(0, 1, (depth - 1100) / 800);
            const fog = nearFade * farFade;
            gsap.set(label, { x, y, scale, autoAlpha: fog });
          });

          if (setEventProgress) setEventProgress(travel / travelDistance);

          const readout = `${Math.round(travel / 50)}`;
          if (readout !== lastReadout) {
            if (eventDepthReadout) eventDepthReadout.textContent = `KEDALAMAN ${(Number(readout) * 50).toLocaleString("id-ID")}`;
            lastReadout = readout;
          }
        };

        const playhead = { travel: 0 };
        renderEventSpace(0);
        gsap.to(playhead, {
          travel: travelDistance,
          ease: "none",
          onUpdate: () => renderEventSpace(playhead.travel),
          scrollTrigger: {
            id: "event-space",
            trigger: eventStage,
            start: "top 100px",
            end: () => `+=${travelDistance}`,
            scrub: 0.45,
            pin: eventStage,
            pinSpacing: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const velocity = Math.abs(self.getVelocity()) / 1000;
              const fov = gsap.utils.clamp(840, 1000, 1000 - velocity * 12);
              stagePerspective(fov);
              const now = performance.now();
              if (now - lastHudUpdate >= 100) {
                if (eventVelocityReadout) eventVelocityReadout.textContent = `KECEPATAN ${velocity.toFixed(1)}`;
                if (eventFovReadout) eventFovReadout.textContent = `FOV ${Math.round(fov)}`;
                lastHudUpdate = now;
              }
            },
          },
        });
        eventEngineCleanup = () => eventStage.classList.remove("is-3d");
      } else if (eventTiles.length) gsap.fromTo(eventTiles, { y: 24, autoAlpha: 0 }, {
        y: 0,
        autoAlpha: 1,
        stagger: 0.07,
        ease: "none",
        scrollTrigger: { trigger: one("[data-event-ribbon]"), start: "top 88%", end: "top 54%", scrub: 0.55 },
      });

      if (eventCoda) {
        const outroTypography = gsap.timeline({
          scrollTrigger: { trigger: eventCoda, start: "top 86%", end: "top 38%", scrub: 0.9, invalidateOnRefresh: true },
        });
        if (eventOutroKicker) outroTypography.fromTo(eventOutroKicker,
          { y: 10, autoAlpha: 0, letterSpacing: ".38em" },
          { y: 0, autoAlpha: 1, letterSpacing: ".2em", ease: "none" }, 0);
        if (eventOutroLines.length) outroTypography.fromTo(eventOutroLines,
          { yPercent: 112, xPercent: 1.5, autoAlpha: 0 },
          { yPercent: 0, xPercent: 0, autoAlpha: 1, stagger: 0.12, ease: "none" }, 0.12);
        if (eventOutroCopy) outroTypography.fromTo(eventOutroCopy,
          { x: -12, y: 8, autoAlpha: 0 },
          { x: 0, y: 0, autoAlpha: 1, ease: "none" }, 0.58);
      }

      if (eventExitWash && eventSection) {
        gsap.fromTo(eventExitWash, { yPercent: 100 }, {
          yPercent: -100,
          ease: "none",
          scrollTrigger: {
            trigger: eventSection,
            start: "bottom bottom",
            end: "bottom -70%",
            scrub: 0.9,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              eventExitWash.style.visibility = self.progress > 0 && self.progress < 1 ? "visible" : "hidden";
            },
          },
        });
      }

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
        if (eventEngineCleanup) eventEngineCleanup();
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
