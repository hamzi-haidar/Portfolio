"use client";

import { useReducedMotion } from "@/lib/useReducedMotion";
import { useSyncExternalStore } from "react";

const SEEN_KEY = "hero:preloader-seen";
const DONE_EVENT = "hero:preloader-done";

function subscribe(onChange: () => void) {
  window.addEventListener(DONE_EVENT, onChange);
  return () => window.removeEventListener(DONE_EVENT, onChange);
}

const readSeen = () => sessionStorage.getItem(SEEN_KEY) === "1";
// On the server the preloader is assumed to play, so it covers the screen from first paint.
const readSeenOnServer = () => false;

/** Call when the preloader has fully left the screen. */
export function markPreloaderDone() {
  sessionStorage.setItem(SEEN_KEY, "1");
  window.dispatchEvent(new Event(DONE_EVENT));
}

/** True when the preloader has already played this session or motion is reduced. */
export function useSkipPreloader(): boolean {
  const reduce = useReducedMotion();
  const seen = useSyncExternalStore(subscribe, readSeen, readSeenOnServer);
  return seen || Boolean(reduce);
}

/** True once the hero may start its entrance (immediately when there is no preloader). */
export const useIntroReady = useSkipPreloader;
