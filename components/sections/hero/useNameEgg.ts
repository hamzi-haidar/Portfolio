import { startTransition, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { coveredTop } from "./coveredTop";
import type { NameParticles, Point } from "./nameParticles";

/** The letters fly in first (ms): getting ready in the middle of that would make them stutter. */
const LANDED_MS = 1800;

type Options = {
  heroRef: RefObject<HTMLElement | null>;
  /** The magnet's centre, in pixels from the hero's top-left corner, or null while there is none. */
  magnetRef: RefObject<Point | null>;
  message: string;
  /** The name is on its way in: the Easter egg gets ready once it has landed. */
  ready: boolean;
};

/**
 * The hero's Easter egg. Clicking the name breaks pieces off it. Two small squares nearby join into a magnet
 * (MagnetPieces.tsx) that lifts the pixels off the letters, and the circle swallows the ones brought to it. Once it has
 * enough it takes the rest by itself, and they come back out as a message. Nothing to lose and nothing to count: left
 * alone, the name puts itself back together.
 *
 * While the particles are out the hero has a data-awake attribute, for its own classes to react to. Not a state: that
 * would render the whole hero again, right in the click that should feel instant.
 */
export function useNameEgg({ heroRef, magnetRef, message, ready }: Options) {
  // Times the message came out: each one puts the magnet's pieces back.
  const [wins, setWins] = useState(0);
  const particles = useRef<Promise<NameParticles | null> | null>(null);

  const load = useCallback(() => {
    particles.current ??= import("./nameParticles").then(({ createNameParticles }) => {
      const stage = heroRef.current;
      const name = stage?.querySelector<HTMLElement>("h1");
      const portal = stage?.querySelector<HTMLElement>("[data-portal]");
      if (!stage || !name || !portal) return null;
      return createNameParticles({
        stage,
        name,
        portal,
        letters: [...name.querySelectorAll<HTMLElement>("[data-glyph]")],
        message,
        topCover: coveredTop,
        magnet: () => magnetRef.current,
        onWake: () => stage.toggleAttribute("data-awake", true),
        onWin: () => {
          startTransition(() => setWins((n) => n + 1));
          // The impact shakes the hero a little.
          stage.animate(
            [{ translate: "0 0" }, { translate: "-10px 6px" }, { translate: "8px -6px" }, { translate: "-5px 3px" }, { translate: "0 0" }],
            { duration: 480, easing: "ease-out" },
          );
        },
        onSettled: () => stage.removeAttribute("data-awake"),
        onLost: () => {
          particles.current = null;
        },
      });
    });
    return particles.current;
  }, [heroRef, magnetRef, message]);

  // Made ready ahead of time: doing it on the first click made that click stutter on a phone.
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => void load(), LANDED_MS);
    return () => {
      clearTimeout(timer);
      void particles.current?.then((made) => made?.dispose());
      particles.current = null;
    };
  }, [ready, load]);

  const wake = useCallback(async () => (await load())?.wake(), [load]);
  /** Breaks a piece off the name at a point on the screen, or anywhere on it for a key press. */
  const breakAt = useCallback(async (point: Point | null) => (await load())?.breakAt(point), [load]);

  return { wins, wake, breakAt };
}
