import type { JourneyItem } from "@/lib/content";
import AllReposCard from "./AllReposCard";
import JourneyCard from "./JourneyCard";
import JourneyIntro from "./JourneyIntro";
import { tiltFor } from "./constants";

/**
 * Phone and reduced-motion layout: a native swipe row with scroll-snap. A sideways swipe on a screenshot
 * shuffles that card's screens (the deck claims horizontal touches); anywhere else on the card scrolls the row.
 */
export default function SwipeRow({ items }: { items: JourneyItem[] }) {
  return (
    <div className="flex flex-col gap-10 py-24">
      <div className="px-5">
        <JourneyIntro showHint={false} />
      </div>
      <ul className="flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-6 pt-4 [scrollbar-width:none]">
        {items.map((item, i) => (
          <li key={item.id} className="w-[82vw] max-w-[440px] shrink-0 snap-center has-[[data-swinging]]:z-10">
            <JourneyCard item={item} tilt={tiltFor(i)} />
          </li>
        ))}
        <li className="w-[82vw] max-w-[440px] shrink-0 snap-center">
          <AllReposCard />
        </li>
      </ul>
    </div>
  );
}
