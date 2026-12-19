"use client";

import { useLocale, useTranslations } from "next-intl";
import Magnetic from "@/components/ui/Magnetic";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

/** Link to the current page in the other locale (EN and عربي). */
export default function LanguageSwitch() {
  const t = useTranslations("common.language");
  const locale = useLocale();
  const pathname = usePathname();
  const other = routing.locales.find((l) => l !== locale) ?? routing.defaultLocale;

  return (
    <Magnetic>
      <Link
        href={pathname}
        locale={other}
        lang={other}
        aria-label={t("label")}
        className="grid min-h-11 min-w-11 place-items-center rounded-full border border-line px-4 text-sm font-semibold transition-colors hover:bg-surface-2"
      >
        {t("switchTo")}
      </Link>
    </Magnetic>
  );
}
