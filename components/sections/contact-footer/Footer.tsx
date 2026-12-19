"use client";

import { useScroll } from "motion/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import BackToTop from "./BackToTop";
import FooterLetter from "./FooterLetter";
import LocalTime from "./LocalTime";

const WORDMARK = Array.from("HAMZI");

export default function Footer() {
  const t = useTranslations("footer");
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });

  return (
    <footer ref={ref} aria-label={t("label")} className="overflow-hidden px-5 pb-8 pt-10 sm:px-12">
      <div
        aria-hidden="true"
        dir="ltr"
        className="select-none text-center font-display text-[24vw] font-extrabold leading-[0.8] tracking-tighter"
      >
        {WORDMARK.map((letter, i) => (
          <FooterLetter key={i} letter={letter} index={i} total={WORDMARK.length} progress={scrollYProgress} />
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-sm text-muted">
        <BackToTop />
        <div className="flex flex-col gap-1 sm:items-end">
          <span>{t("credit")}</span>
          <span>{t("stack")}</span>
          <LocalTime />
        </div>
      </div>
    </footer>
  );
}
