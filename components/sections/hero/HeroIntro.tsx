"use client";

import { motion, useMotionValue, useScroll, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import Magnetic from "@/components/ui/Magnetic";
import Decor from "./Decor";
import IntroItem from "./IntroItem";
import NameButton from "./NameButton";
import { useIntroReady } from "./intro";
import type { Point } from "./nameParticles";
import { useNameEgg } from "./useNameEgg";

/** The opening screen: kicker, name, subline, calls to action and decorative parallax. */
export default function HeroIntro() {
  const t = useTranslations("hero");
  const reduce = useReducedMotion();
  const ready = useIntroReady();
  const ref = useRef<HTMLElement>(null);
  const magnetRef = useRef<Point | null>(null);
  const { wins, wake, breakAt } = useNameEgg({
    heroRef: ref,
    magnetRef,
    message: t("portalMessage"),
    ready: ready && !reduce,
  });

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });

  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.82]);
  const opacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const lift = useTransform(scrollYProgress, [0, 1], [0, -90]);

  const onPointerMove = (e: React.PointerEvent) => {
    // While a button is down the parallax waits, so a piece being dragged stays under the pointer.
    if (reduce || e.pointerType !== "mouse" || e.buttons) return;
    mouseX.set((e.clientX / window.innerWidth) * 2 - 1);
    mouseY.set((e.clientY / window.innerHeight) * 2 - 1);
  };

  return (
    <section
      id="hero"
      ref={ref}
      onPointerMove={onPointerMove}
      className="group/hero relative flex min-h-dvh items-center overflow-hidden px-6 pb-16 pt-28 sm:px-10"
    >
      {!reduce && (
        <Decor
          mouseX={mouseX}
          mouseY={mouseY}
          scrollProgress={scrollYProgress}
          wins={wins}
          magnetRef={magnetRef}
          onMagnetMove={wake}
        />
      )}

      <motion.div
        style={{ scale: reduce ? 1 : scale, opacity: reduce ? 1 : opacity, y: reduce ? 0 : lift }}
        className="relative mx-auto w-full max-w-[1400px] will-change-transform"
      >
        <IntroItem ready={ready} reduceMotion={reduce} className="mb-6">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">{t("kicker")}</p>
        </IntroItem>

        <NameButton ariaLabel={t("nameAria")} ready={ready} reduceMotion={reduce} onBreak={breakAt} />

        {/* On a phone the Easter egg plays out right here, so while it does the text steps back (unless a link has focus). */}
        <div
          className="transition-[opacity,translate] duration-500 ease-out max-md:group-data-awake/hero:not-focus-within:pointer-events-none max-md:group-data-awake/hero:not-focus-within:translate-y-4 max-md:group-data-awake/hero:not-focus-within:opacity-10"
        >
          <IntroItem ready={ready} reduceMotion={reduce} delay={0.7} className="mt-8 max-w-xl">
            <p className="text-lg leading-relaxed text-muted sm:text-xl">{t("subline")}</p>
          </IntroItem>

          <IntroItem ready={ready} reduceMotion={reduce} delay={0.85} className="mt-10 flex flex-wrap items-center gap-4">
            <Magnetic>
              <a
                href="#journey"
                className="inline-block rounded-full bg-accent px-8 py-4 font-medium text-accent-fg transition-transform hover:scale-105"
              >
                {t("ctaJourney")}
              </a>
            </Magnetic>
            <Magnetic>
              <a
                href="#contact"
                className="inline-block rounded-full border border-fg/30 px-8 py-4 font-medium transition-colors hover:border-accent hover:text-accent"
              >
                {t("ctaContact")}
              </a>
            </Magnetic>
          </IntroItem>

          <IntroItem ready={ready} reduceMotion={reduce} delay={1} className="mt-8">
            <p className="text-sm text-muted">{t("hint")}</p>
          </IntroItem>
        </div>
      </motion.div>
    </section>
  );
}
