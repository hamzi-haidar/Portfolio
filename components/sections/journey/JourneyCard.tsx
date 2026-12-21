import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { motion, type MotionValue } from "motion/react";
import ScreenDeck from "@/components/ui/ScreenDeck";
import type { JourneyItem } from "@/lib/content";

type Props = {
  item: JourneyItem;
  tilt: number;
  /** Horizontal shift of the screenshot frame, so it trails its card (pinned mode only). */
  parallaxX?: MotionValue<number>;
  /** How far open the screens' fan is, 0 to 1 (pinned mode drives it from the card entrance). */
  spread?: MotionValue<number>;
};

const linkClass = "font-semibold text-accent underline-offset-4 hover:underline";

/** One project: year, screenshot, tags, title, text and links. */
export default function JourneyCard({ item, tilt, parallaxX, spread }: Props) {
  const t = useTranslations("journey");
  const tDeck = useTranslations("common.deck");
  const title = t(`items.${item.id}.title`);

  return (
    // The tilt is a CSS variable, not an inline rotate, so the hover class can straighten the card: a 1px border at
    // a slight angle shows steps, a straight one is crisp. The transparent outline keeps the GPU layer edge 1px
    // outside the border, because browsers don't smooth a rotated layer's outer edge.
    <article
      style={{ "--tilt": `${tilt}deg` } as CSSProperties}
      className="group flex h-full flex-col gap-4 rounded-3xl border border-line bg-surface p-6 outline outline-transparent transition-[translate,rotate,border-color] duration-500 ease-out-expo [rotate:var(--tilt)] hover:-translate-y-3 hover:border-accent hover:[rotate:0deg]"
    >
      <span className="font-display text-6xl font-extrabold leading-none text-accent">{item.year}</span>

      <motion.div style={{ x: parallaxX }} className={parallaxX ? "will-change-transform" : undefined}>
        <ScreenDeck
          images={item.images}
          alts={item.images.map((_, i) => t("imageAlt", { title, n: i + 1 }))}
          sizes="(min-width: 768px) 392px, 80vw"
          spread={spread}
          labels={{
            drag: tDeck("drag"),
            deck: tDeck("label", { title }),
            dot: (n) => tDeck("dot", { n }),
            zoom: (n) => tDeck("zoom", { n }),
            close: tDeck("close"),
          }}
        />
      </motion.div>

      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold uppercase tracking-wider text-coral">
        {item.tags.map((tag) => (
          <li key={tag}>{tag}</li>
        ))}
      </ul>
      <h3 className="font-display text-3xl font-bold leading-tight">{title}</h3>
      <p className="text-base leading-relaxed text-muted">{t(`items.${item.id}.description`)}</p>

      <div className="mt-auto flex gap-5">
        {item.repo && (
          <a
            href={item.repo}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="Code"
            aria-label={t("codeLabel", { title })}
            className={linkClass}
          >
            {t("code")}
          </a>
        )}
        {item.live && (
          <a
            href={item.live}
            target="_blank"
            rel="noopener noreferrer"
            data-cursor="Play"
            aria-label={t("liveLabel", { title })}
            className={linkClass}
          >
            {t("live")}
          </a>
        )}
      </div>
    </article>
  );
}
