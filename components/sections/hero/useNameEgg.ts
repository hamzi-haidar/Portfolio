import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { coveredTop } from "./coveredTop";
import { startNameParticles, type NameParticles, type Point } from "./nameParticles";

/**
 * The hero's Easter egg. Clicking the name breaks pieces off it. Two small squares nearby join into a magnet
 * (MagnetPieces.tsx) that peels the pixels off the letters, and the circle swallows the ones brought to it. Once it has
 * enough it takes the rest by itself, and they come back out as a message. Nothing to lose and nothing to count: left
 * alone, the name puts itself back together.
 *
 * `magnetRef` is where the magnet pulls, in pixels from the hero's top-left corner, or null while there is none.
 */
export function useNameEgg(heroRef: RefObject<HTMLElement | null>, magnetRef: RefObject<Point | null>, message: string) {
  // While the particles are out, the real letters are hidden (they keep their space, so nothing below moves).
  const [awake, setAwake] = useState(false);
  // Times the message came out: each one puts the magnet's pieces back.
  const [wins, setWins] = useState(0);
  const particles = useRef<NameParticles | null>(null);
  useEffect(() => () => particles.current?.stop(), []);

  /** Turns the letters into particles, still in place, if they aren't yet. */
  const wake = useCallback(() => {
    const stage = heroRef.current;
    const portal = stage?.querySelector<HTMLElement>("[data-portal]");
    if (particles.current || !stage || !portal) return;
    particles.current = startNameParticles({
      stage,
      portal,
      letters: [...stage.querySelectorAll<HTMLElement>("[data-glyph]")],
      message,
      topCover: coveredTop(),
      magnet: () => magnetRef.current,
      onWin: () => {
        setWins((n) => n + 1);
        // The impact shakes the hero a little.
        stage.animate(
          [{ translate: "0 0" }, { translate: "-10px 6px" }, { translate: "8px -6px" }, { translate: "-5px 3px" }, { translate: "0 0" }],
          { duration: 480, easing: "ease-out" },
        );
      },
      onSettled: () => {
        particles.current = null;
        setAwake(false);
      },
    });
    setAwake(particles.current !== null);
  }, [heroRef, magnetRef, message]);

  /** Breaks a piece off the name at a point on the screen, or anywhere on it for a key press. */
  const breakAt = (point: Point | null) => {
    wake();
    particles.current?.breakAt(point);
  };

  return { awake, wins, wake, breakAt };
}
