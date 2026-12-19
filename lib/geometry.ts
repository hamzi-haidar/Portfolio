/**
 * The circle an element covers on screen: the centre of its box, and half its layout width as the radius, so a turned
 * element (whose bounding box grows as it turns) keeps its own size.
 */
export function circleOf(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: el.offsetWidth / 2 };
}
