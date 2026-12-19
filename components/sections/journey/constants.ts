// Fixed geometry (px) shared by the pinned track so each card's position is known without measuring it.
export const PAD = 96;
export const GAP = 64;
export const INTRO_WIDTH = 520;
export const CARD_WIDTH = 440;

/** Distance from the start edge of the track to the start edge of card `index`. */
export const cardStart = (index: number) => PAD + INTRO_WIDTH + GAP + index * (CARD_WIDTH + GAP);

/** Cards lean alternately left and right (degrees). */
export const tiltFor = (index: number) => (index % 2 === 0 ? -1.5 : 1.5);

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
