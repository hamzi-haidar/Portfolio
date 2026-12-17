import { useTranslations } from "next-intl";
import SplitText from "@/components/ui/SplitText";

/** First panel: label, giant "Then → Now" heading, short text and scroll hint. */
export default function JourneyIntro({ showHint }: { showHint: boolean }) {
  const t = useTranslations("journey");

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm font-semibold uppercase tracking-[0.08em] text-accent">{t("label")}</p>
      <h2 className="font-display text-[clamp(4rem,9vw,6.5rem)] font-extrabold leading-[0.95] tracking-tight">
        <SplitText text={t("then")} />
        <span aria-hidden="true" className="mx-3 inline-block text-accent">
          {t("arrow")}
        </span>
        <br />
        <SplitText text={t("now")} delay={0.15} />
      </h2>
      <p className="max-w-[26rem] text-lg leading-relaxed text-muted">{t("text")}</p>
      {showHint && <span className="font-semibold text-accent">{t("hint")}</span>}
    </div>
  );
}
