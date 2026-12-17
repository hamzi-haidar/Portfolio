"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { links } from "@/lib/content";

/** Email link with a copy button that pops a short "Copied!" toast. */
export default function CopyEmail() {
  const t = useTranslations("contact.links");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(links.email);
      setCopied(true);
    } catch {
      // Clipboard can be blocked; the mailto link still works.
    }
  };

  return (
    <span className="relative inline-flex items-center gap-2">
      <a href={`mailto:${links.email}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
        {links.email}
      </a>
      <button
        type="button"
        onClick={copy}
        aria-label={t("copy")}
        className="grid size-11 place-items-center rounded-full transition-colors hover:bg-accent-fg/10"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path d="M5 15V6a2 2 0 0 1 2-2h9" />
        </svg>
      </button>
      <span role="status" className="pointer-events-none absolute -top-10 start-1/2 -translate-x-1/2 rtl:translate-x-1/2">
        <AnimatePresence>
          {copied && (
            <motion.span
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ type: "spring", stiffness: 400, damping: 22 }}
              className="block whitespace-nowrap rounded-full bg-accent-fg px-3 py-1 font-sans text-sm font-bold text-accent"
            >
              {t("copied")}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </span>
  );
}
