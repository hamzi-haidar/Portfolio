/**
 * Switching language re-renders the whole page in the other language. This keeps the reader where they were
 * and reveals the new language with a circle that grows out of the language button (a View Transition).
 */

const STORAGE_KEY = "locale-switch:anchor";
const REVEAL_MS = 800;
const REVEAL_EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
// If the new language never arrives, unfreeze the page anyway.
const MAX_WAIT_MS = 3000;

/** The block the reader is in, and how far into it (0 to 1). Text lengths differ per language, so a raw scrollY would land elsewhere. */
type Anchor = { id: string | null; ratio: number };

let finishSwitch: (() => void) | null = null;

function readAnchor(): Anchor {
  // Named blocks only: generated ids (useId) are not stable across the two renders.
  const hit = [...document.querySelectorAll<HTMLElement>("main [id], footer[id]")]
    .filter((el) => /^[a-z][a-z-]*$/.test(el.id))
    .map((el) => ({ el, rect: el.getBoundingClientRect() }))
    .filter(({ rect }) => rect.top <= 0 && rect.bottom > 0)
    .sort((a, b) => a.rect.height - b.rect.height)[0];

  if (hit) return { id: hit.el.id, ratio: -hit.rect.top / hit.rect.height };
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return { id: null, ratio: max > 0 ? window.scrollY / max : 0 };
}

function scrollToAnchor({ id, ratio }: Anchor) {
  const el = id ? document.getElementById(id) : null;
  const top = el
    ? el.getBoundingClientRect().top + window.scrollY + ratio * el.offsetHeight
    : ratio * (document.documentElement.scrollHeight - window.innerHeight);
  window.scrollTo({ top: Math.round(top), behavior: "instant" });
}

/** Remembers the reading position, then runs `navigate` inside a circular reveal from `trigger`. */
export function switchLocale(trigger: HTMLElement, navigate: () => void) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(readAnchor()));

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !document.startViewTransition) {
    navigate();
    return;
  }

  const box = trigger.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  const transition = document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(done, MAX_WAIT_MS);
        function done() {
          clearTimeout(timer);
          finishSwitch = null;
          resolve();
        }
        finishSwitch = done;
        navigate();
      }),
  );

  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: REVEAL_MS, easing: REVEAL_EASE, pseudoElement: "::view-transition-new(root)" },
      );
    })
    // A skipped transition (e.g. the tab was hidden) still switches language, just without the reveal.
    .catch(() => {});
}

/** Runs when the page mounts in the new language: puts the reader back, then lets the reveal start. */
export function restoreAfterSwitch() {
  const saved = sessionStorage.getItem(STORAGE_KEY);
  if (!saved) return;
  sessionStorage.removeItem(STORAGE_KEY);
  const anchor = JSON.parse(saved) as Anchor;

  // A short wait lets sections that size themselves in effects (the pinned journey) settle first.
  // Timers, not requestAnimationFrame: frames are paused while a view transition prepares.
  setTimeout(() => {
    scrollToAnchor(anchor);
    const placed = window.scrollY;
    finishSwitch?.();
    // Fonts or images can still nudge heights a moment later: correct once, unless the reader has scrolled.
    setTimeout(() => {
      if (Math.abs(window.scrollY - placed) < 2) scrollToAnchor(anchor);
    }, 400);
  }, 60);
}
