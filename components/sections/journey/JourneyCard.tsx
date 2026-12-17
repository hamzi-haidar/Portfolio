import Image from "next/image";
import { useTranslations } from "next-intl";
import { motion, type MotionValue } from "motion/react";
import type { JourneyItem } from "@/lib/content";

type Props = {
  item: JourneyItem;
  index: number;
  tilt: number;
  /** Horizontal shift of the screenshot frame, so it trails its card (pinned mode only). */
  parallaxX?: MotionValue<number>;
};

/** One project: year, screenshot (shown whole) or big number, tags, title, text and code link. */
export default function JourneyCard({ item, index, tilt, parallaxX }: Props) {
  const t = useTranslations("journey");
  const title = t(`items.${item.id}.title`);

  return (
    <article
      style={{ rotate: `${tilt}deg` }}
      className="group flex h-full flex-col gap-4 rounded-3xl border border-line bg-surface p-6 transition-[translate,rotate,border-color] duration-500 ease-out-expo hover:-translate-y-3 hover:border-accent hover:[rotate:0deg]"
    >
      <span className="font-display text-6xl font-extrabold leading-none text-accent">{item.year}</span>

      <motion.div style={{ x: parallaxX }}>
        <div className="overflow-hidden rounded-2xl border border-line bg-surface-2">
          {item.image ? (
            <Image
              src={item.image.src}
              width={item.image.width}
              height={item.image.height}
              alt={t("imageAlt", { title })}
              sizes="(min-width: 768px) 392px, 80vw"
              loading="lazy"
              className="block h-auto w-full transition-transform duration-700 ease-out-expo group-hover:scale-105"
            />
          ) : (
            <div
              aria-hidden="true"
              className="grid aspect-[1600/740] place-items-center font-display text-8xl font-extrabold text-transparent [-webkit-text-stroke:2px_var(--accent)]"
            >
              {String(index + 1).padStart(2, "0")}
            </div>
          )}
        </div>
      </motion.div>

      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold uppercase tracking-wider text-coral">
        {item.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <h3 className="font-display text-3xl font-bold leading-tight">{title}</h3>
      <p className="text-base leading-relaxed text-muted">{t(`items.${item.id}.description`)}</p>

      {item.repo && (
        <a
          href={item.repo}
          target="_blank"
          rel="noopener noreferrer"
          data-cursor="View"
          aria-label={t("codeLabel", { title })}
          className="mt-auto w-fit font-semibold text-accent underline-offset-4 hover:underline"
        >
          {t("code")}
        </a>
      )}
    </article>
  );
}
