"use client";

import { useLocale } from "next-intl";
import { useEffect } from "react";
import { restoreAfterSwitch } from "@/lib/localeSwitch";

/** After a language switch, returns the reader to the spot they were reading. */
export default function LocaleSwitchRestore() {
  const locale = useLocale();

  useEffect(() => {
    restoreAfterSwitch();
  }, [locale]);

  return null;
}
