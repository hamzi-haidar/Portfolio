"use client";

import { useScroll } from "motion/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import BackToTop from "./BackToTop";
import LocalTime from "./LocalTime";
import Wordmark from "./Wordmark";

export default function Footer() {
  const t = useTranslations("footer");
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });

  return (
    <footer ref={ref} aria-label={t("label")} className="overflow-hidden px-5 pb-8 pt-10 sm:px-12">
      <Wordmark progress={scrollYProgress} />
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-sm text-muted">
        <div className="flex flex-col items-start gap-3">
          <BackToTop />
          <span>{t("secret")}</span>
        </div>
        <div className="flex flex-col gap-1 sm:items-end">
          <span>{t("credit")}</span>
          <span>{t("stack")}</span>
          <LocalTime />
        </div>
      </div>
    </footer>
  );
}
