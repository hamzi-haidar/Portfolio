import { useTranslations } from "next-intl";
import Magnetic from "@/components/ui/Magnetic";
import type { FeaturedProject } from "@/lib/content";

/** Links to a project's repositories. */
export default function RepoLinks({ repos }: { repos: FeaturedProject["repos"] }) {
  const t = useTranslations("projects");

  return (
    <ul className="flex flex-wrap gap-3">
      {repos.map(({ label, href }) => (
        <li key={href}>
          <Magnetic>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor={t("code")}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg"
            >
              {t(`repos.${label.toLowerCase()}`)}
              <span aria-hidden="true" className="rtl:-scale-x-100">
                ↗
              </span>
            </a>
          </Magnetic>
        </li>
      ))}
    </ul>
  );
}
