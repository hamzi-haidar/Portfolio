import { matches, useMediaQuery } from "./useMediaQuery";

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * True when the visitor asks for less motion. Unlike motion's own hook it reports `false` while hydrating, so server
 * and client markup match, then updates right after.
 */
export const useReducedMotion = () => useMediaQuery(QUERY);

/** The same, read once outside React (in an event handler, say). */
export const prefersReducedMotion = () => matches(QUERY);
