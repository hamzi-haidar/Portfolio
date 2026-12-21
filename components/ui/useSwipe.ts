import { useRef, type PointerEvent, type RefObject } from "react";

type Options = {
  draggable: boolean;
  /** Thrown to the left (-1) or to the right (1). */
  onSwipe: (toward: 1 | -1) => void;
  onTap: () => void;
};

/** How far (px) a drag must go to count as a swipe, or how far within how long (ms) a flick must. */
const SWIPE_DISTANCE = 44;
const FLICK_DISTANCE = 18;
const FLICK_MS = 260;
/** A press that moves less than this (px) is a tap. */
const TAP_SLOP = 6;
/** Let go, it glides back on the browser's own thread. */
const GLIDE: KeyframeAnimationOptions = { duration: 360, easing: "cubic-bezier(0.16, 1, 0.3, 1)" };

/** While it moves it has a GPU layer of its own, and whatever holds it can lift itself above its neighbours. */
const SWINGING = "data-swinging";

/**
 * Drags an element sideways, exactly as far as the finger or the mouse goes, and tells swipes from taps. `targets`
 * move together; the handlers go on the one that takes the pointer. The position is written straight to their styles:
 * no render and no animation loop, which is what makes it keep up on a phone.
 */
export function useSwipe(targets: RefObject<HTMLElement | null>[], { draggable, onSwipe, onTap }: Options) {
  const press = useRef<{ id: number; startX: number; startedAt: number; from: number; moved: number } | null>(null);
  const glides = useRef<Animation[]>([]);
  const elements = () => targets.map((target) => target.current).filter((el) => el !== null);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || press.current) return;
    // Caught while gliding back, it carries on from where it is.
    const gliding = glides.current.some((glide) => glide.playState === "running");
    const from = gliding ? new DOMMatrix(getComputedStyle(e.currentTarget).transform).e : 0;
    glides.current.forEach((glide) => glide.cancel());
    glides.current = [];
    press.current = { id: e.pointerId, startX: e.clientX, startedAt: e.timeStamp, from, moved: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!draggable) return;
    for (const el of elements()) {
      el.style.transform = `translateX(${from}px)`;
      el.toggleAttribute(SWINGING, true);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const now = press.current;
    if (now?.id !== e.pointerId) return;
    now.moved = e.clientX - now.startX;
    if (draggable) for (const el of elements()) el.style.transform = `translateX(${now.from + now.moved}px)`;
  };

  /** Back to its place. Returns how the press went, or null for a pointer that isn't pressing it. */
  const release = (e: PointerEvent) => {
    const now = press.current;
    if (now?.id !== e.pointerId) return null;
    press.current = null;
    const x = now.from + now.moved;
    glides.current = elements().map((el) => {
      el.style.transform = "";
      const glide = el.animate({ transform: [`translateX(${x}px)`, "translateX(0px)"] }, x === 0 ? 0 : GLIDE);
      glide.onfinish = () => el.removeAttribute(SWINGING);
      return glide;
    });
    return { moved: now.moved, ms: e.timeStamp - now.startedAt };
  };

  const onPointerUp = (e: PointerEvent) => {
    const done = release(e);
    if (!done) return;
    const distance = Math.abs(done.moved);
    if (distance < TAP_SLOP) onTap();
    else if (draggable && (distance > SWIPE_DISTANCE || (distance > FLICK_DISTANCE && done.ms < FLICK_MS)))
      onSwipe(done.moved < 0 ? -1 : 1);
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: release };
}
