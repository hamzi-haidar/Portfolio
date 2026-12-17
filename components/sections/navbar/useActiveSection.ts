"use client";

import { useEffect, useState } from "react";
import { NAV_SECTIONS, type NavSection } from "./links";

/** Returns the nav section currently crossing the middle of the viewport. */
export default function useActiveSection(): NavSection | null {
  const [active, setActive] = useState<NavSection | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id as NavSection);
        }
      },
      // A thin band across the viewport centre decides which section is "current".
      { rootMargin: "-45% 0px -54% 0px" },
    );

    for (const id of NAV_SECTIONS) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return active;
}
