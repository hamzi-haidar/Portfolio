"use client";

import { useTranslations } from "next-intl";
import { journey } from "@/lib/content";
import PinnedTrack from "./PinnedTrack";
import SwipeRow from "./SwipeRow";
import { useIsPinned } from "./useIsPinned";

/** "Then → Now": a pinned horizontal gallery on desktop, a native swipe row on phones or with reduced motion. */
export default function Journey() {
  const t = useTranslations("journey");
  const pinned = useIsPinned();

  return (
    <section id="journey" aria-label={t("label")} className="relative border-t border-line">
      {pinned ? <PinnedTrack items={journey} /> : <SwipeRow items={journey} />}
    </section>
  );
}
