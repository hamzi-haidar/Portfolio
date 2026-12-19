/** Section anchors shown in the navigation, in page order. */
export const NAV_SECTIONS = ["journey", "work", "experience", "contact"] as const;

export type NavSection = (typeof NAV_SECTIONS)[number];
