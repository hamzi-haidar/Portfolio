"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

const TIME_ZONE = "Asia/Beirut";

/** Current time in Lebanon. Rendered after mount only, so the server and client markup match. */
export default function LocalTime() {
  const t = useTranslations("footer");
  const format = useFormatter();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const date = new Date();
      setNow(date);
      // Wake up again right when the next minute starts.
      timer = setTimeout(tick, 60_000 - (date.getSeconds() * 1000 + date.getMilliseconds()));
    };
    tick();
    return () => clearTimeout(timer);
  }, []);

  const time = now ? format.dateTime(now, { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE }) : "--:--";

  return <span suppressHydrationWarning>{t("localTime", { time })}</span>;
}
