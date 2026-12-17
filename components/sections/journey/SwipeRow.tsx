import type { JourneyItem } from "@/lib/content";
import JourneyCard from "./JourneyCard";
import JourneyIntro from "./JourneyIntro";
import { tiltFor } from "./constants";

/** Mobile and reduced-motion layout: no pinning, a native swipe row with scroll-snap. */
export default function SwipeRow({ items }: { items: JourneyItem[] }) {
  return (
    <div className="flex flex-col gap-10 py-24">
      <div className="px-5">
        <JourneyIntro showHint={false} />
      </div>
      <ul className="flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-6 pt-4 [scrollbar-width:none]">
        {items.map((item, i) => (
          <li key={item.id} className="w-[82vw] max-w-[440px] shrink-0 snap-center">
            <JourneyCard item={item} index={i} tilt={tiltFor(i)} />
          </li>
        ))}
      </ul>
    </div>
  );
}
