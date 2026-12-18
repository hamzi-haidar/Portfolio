"use client";

import type { MouseEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import Magnetic from "@/components/ui/Magnetic";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { switchLocale } from "@/lib/localeSwitch";

/** Link to the current page in the other locale (EN and عربي), revealed in place with an animation. */
export default function LanguageSwitch() {
  const t = useTranslations("common.language");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const other = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // New-tab and new-window clicks behave like a normal link.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    switchLocale(e.currentTarget, () => router.replace(pathname, { locale: other, scroll: false }));
  };

  return (
    <Magnetic>
      <Link
        href={pathname}
        locale={other}
        onClick={onClick}
        // The visible name ("English" / "العربية") is the accessible name, read in its own language.
        lang={other}
        className="grid min-h-11 min-w-11 place-items-center rounded-full border border-line px-4 text-sm font-semibold transition-colors hover:bg-surface-2"
      >
        {t("switchTo")}
      </Link>
    </Magnetic>
  );
}
