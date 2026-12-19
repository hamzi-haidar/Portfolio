import { useTranslations } from "next-intl";
import type { FeaturedProject } from "@/lib/content";
import RepoLinks from "./RepoLinks";
import StackChips from "./StackChips";

/** The text of a case study: its tag, title and description (from projects.<id>), then its stack and repositories. */
export default function CaseText({ project }: { project: FeaturedProject }) {
  const t = useTranslations(`projects.${project.id}`);
  return (
    <div className="flex flex-col gap-5">
      <p className="w-fit rounded-full border border-accent px-3 py-1 text-xs font-semibold tracking-wide text-accent uppercase">
        {t("tag")}
      </p>
      <h3 className="font-display text-4xl font-extrabold md:text-5xl">{t("title")}</h3>
      <p className="max-w-prose text-lg leading-relaxed text-muted">{t("description")}</p>
      <StackChips items={project.stack} />
      <RepoLinks repos={project.repos} />
    </div>
  );
}
