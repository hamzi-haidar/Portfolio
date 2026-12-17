import { useSyncExternalStore } from "react";

const QUERY = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";

const subscribe = (onChange: () => void) => {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
};

/** True on desktop-size screens without reduced motion: the gallery pins and scrolls sideways. */
export function useIsPinned() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
