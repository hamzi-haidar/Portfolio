"use client";

import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useCallback, useEffect, useRef, useState } from "react";
import LanguageSwitch from "./LanguageSwitch";
import Logo from "./Logo";
import MenuButton from "./MenuButton";
import MobileMenu from "./MobileMenu";
import NavLinks from "./NavLinks";
import ThemeToggle from "./ThemeToggle";

/** Delay before the bar slides in, so it follows the hero preloader. */
const ENTRANCE_DELAY_MS = 2200;
/** Scroll distance below which the bar never hides. */
const HIDE_AFTER_PX = 120;

export default function Navbar() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const menuButton = useRef<HTMLButtonElement>(null);

  const [entered, setEntered] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuOrigin, setMenuOrigin] = useState({ x: 0, y: 0, radius: 0 });

  useEffect(() => {
    const timer = setTimeout(() => setEntered(true), reduce ? 0 : ENTRANCE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [reduce]);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    setHidden(latest > previous && latest > HIDE_AFTER_PX);
    setScrolled(latest > 8);
  });

  const openMenu = () => {
    const rect = menuButton.current?.getBoundingClientRect();
    if (rect) {
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      // Distance to the farthest corner, so the circle always covers the screen.
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      setMenuOrigin({ x, y, radius });
    }
    setMenuOpen(true);
  };

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    menuButton.current?.focus({ preventScroll: true });
  }, []);

  const offscreen = !entered || (hidden && !menuOpen);

  return (
    <>
      <motion.header
        id="top"
        initial={{ y: "-100%" }}
        animate={{ y: offscreen ? "-100%" : 0 }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 30 }}
        className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
          menuOpen
            ? "border-transparent"
            : scrolled
              ? "border-line bg-bg/70 backdrop-blur-xl"
              : "border-transparent bg-bg/70 backdrop-blur-xl"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-6 sm:px-10">
          <Logo />
          <NavLinks />
          <div className="flex items-center gap-2">
            <LanguageSwitch />
            <ThemeToggle />
            <MenuButton ref={menuButton} open={menuOpen} onClick={menuOpen ? closeMenu : openMenu} />
          </div>
        </div>
      </motion.header>
      <MobileMenu open={menuOpen} origin={menuOrigin} onClose={closeMenu} />
    </>
  );
}
