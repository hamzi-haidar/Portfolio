"use client";

import { useReducedMotion } from "@/lib/useReducedMotion";
import { useTranslations } from "next-intl";
import Magnetic from "@/components/ui/Magnetic";

export default function BackToTop() {
  const t = useTranslations("footer");
  const reduce = useReducedMotion();

  return (
    <Magnetic>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })}
        className="inline-flex min-h-12 items-center gap-2 rounded-full border border-line px-6 font-semibold transition-colors hover:border-accent hover:bg-accent hover:text-accent-fg"
      >
        <span aria-hidden="true">↑</span>
        {t("backToTop")}
      </button>
    </Magnetic>
  );
}
