import { useTranslations } from "next-intl";
import { allReposUrl, stats } from "@/lib/content";

const repoCount = stats.find((s) => s.id === "repos")?.value;

/** Last stop of the journey: a full-card link to every repo on GitHub. Fills with the accent on hover. */
export default function AllReposCard() {
  const t = useTranslations("journey.allRepos");

  return (
    <a
      href={allReposUrl}
      target="_blank"
      rel="noopener noreferrer"
      data-cursor="GitHub"
      className="group relative flex h-full min-h-[420px] flex-col justify-center gap-12 overflow-hidden md:justify-between md:gap-0 rounded-3xl border border-dashed border-accent p-8 text-fg transition-colors duration-500 hover:text-accent-fg"
    >
      {/* Accent fill that rises from the bottom on hover. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 origin-bottom scale-y-0 bg-accent transition-transform duration-500 ease-out-expo group-hover:scale-y-100"
      />
      <span className="relative font-display text-8xl font-extrabold leading-none text-transparent [-webkit-text-stroke:2px_var(--accent)] transition-[-webkit-text-stroke-color] duration-500 group-hover:[-webkit-text-stroke-color:var(--accent-fg)]">
        {repoCount}
      </span>
      <span className="relative flex flex-col gap-3">
        <span className="font-display text-3xl font-bold leading-tight">{t("title")}</span>
        <span className="text-base leading-relaxed opacity-80">{t("text")}</span>
        <span className="mt-4 flex items-center gap-3 font-semibold">
          {t("cta")}
          <span
            aria-hidden="true"
            className="grid size-10 place-items-center rounded-full border border-current transition-transform duration-500 ease-out-expo group-hover:rotate-[-45deg] rtl:-scale-x-100"
          >
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 8h12M9 3l5 5-5 5" />
            </svg>
          </span>
        </span>
      </span>
    </a>
  );
}
