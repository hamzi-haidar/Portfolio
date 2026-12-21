/**
 * How much of the top of the screen the fixed navbar covers, in px. After a language switch the previous page stays in
 * the document, hidden, so there can be two navbars; the hidden one measures 0.
 */
export const coveredTop = () =>
  Math.max(0, ...Array.from(document.querySelectorAll("#top"), (el) => el.getBoundingClientRect().bottom));
