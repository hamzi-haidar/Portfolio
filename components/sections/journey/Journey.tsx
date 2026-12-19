"use client";

import { useTranslations } from "next-intl";
import { journey } from "@/lib/content";
import { useMediaQuery } from "@/lib/useMediaQuery";
import PinnedTrack from "./PinnedTrack";
import SwipeRow from "./SwipeRow";

/** Desktop-size screens without reduced motion: the gallery pins and scrolls sideways. */
const PINNED = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";

/** "Then → Now": a pinned horizontal gallery on desktop, a native swipe row on phones or with reduced motion. */
export default function Journey() {
  const t = useTranslations("journey");
  const pinned = useMediaQuery(PINNED);

  return (
    <section id="journey" aria-label={t("label")} className="relative border-t border-line">
      {pinned ? <PinnedTrack items={journey} /> : <SwipeRow items={journey} />}
    </section>
  );
}
