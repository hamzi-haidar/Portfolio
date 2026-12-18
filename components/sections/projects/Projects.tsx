import { useTranslations } from "next-intl";
import SplitText from "@/components/ui/SplitText";
import { featured } from "@/lib/content";
import OutlineMarquee from "./OutlineMarquee";
import RecipeApp from "./RecipeApp";
import WildOasis from "./WildOasis";

/** "Selected work": scroll-driven marquee followed by two full case studies. */
export default function Projects() {
  const t = useTranslations("projects");
  const wildOasis = featured.find((p) => p.id === "wildOasis");
  const recipeApp = featured.find((p) => p.id === "recipeApp");

  return (
    <section id="work" aria-label={t("heading")} className="overflow-x-clip border-t border-line py-24">
      <OutlineMarquee />
      <div className="mx-auto flex max-w-7xl flex-col gap-32 px-6 pt-20 md:gap-40 md:px-10">
        <SplitText
          as="h2"
          text={t("heading")}
          className="font-display text-[min(11vw,3.75rem)] font-extrabold md:text-8xl"
        />
        {wildOasis && <WildOasis project={wildOasis} />}
        {recipeApp && <RecipeApp project={recipeApp} />}
      </div>
    </section>
  );
}
