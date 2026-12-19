import { useCallback, useSyncExternalStore } from "react";

// One MediaQueryList per query, made on first use: reading it on every render then costs a lookup, not a new list.
const lists = new Map<string, MediaQueryList>();
const list = (query: string) => {
  let mql = lists.get(query);
  if (!mql) lists.set(query, (mql = window.matchMedia(query)));
  return mql;
};

/** Whether a media query matches right now, read once (in an event handler, say). */
export const matches = (query: string) => list(query).matches;

/**
 * Whether a media query matches, kept up to date. It reports `false` while hydrating, so the server and client
 * markup match, then the real value right after.
 */
export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = list(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => matches(query), () => false);
}
