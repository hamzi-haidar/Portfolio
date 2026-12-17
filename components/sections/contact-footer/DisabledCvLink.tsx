"use client";

import { useTranslations } from "next-intl";

const CV_PATH = "/cv/Hamzi-Haidar-CV.pdf";

/** The CV file does not exist yet: looks disabled, explains why on hover and focus. */
export default function DisabledCvLink() {
  const t = useTranslations("contact.links");

  return (
    <span className="group relative inline-flex">
      <a
        href={CV_PATH}
        aria-disabled="true"
        aria-describedby="cv-soon"
        onClick={(e) => e.preventDefault()}
        className="inline-flex min-h-11 cursor-not-allowed items-center opacity-50"
      >
        {t("cv")}
      </a>
      <span
        id="cv-soon"
        role="tooltip"
        className="pointer-events-none absolute -top-10 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-accent-fg px-3 py-1 text-sm font-bold text-accent opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 rtl:translate-x-1/2"
      >
        {t("cvSoon")}
      </span>
    </span>
  );
}
