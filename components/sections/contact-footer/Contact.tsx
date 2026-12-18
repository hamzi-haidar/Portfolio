"use client";

import { motion, useMotionTemplate, useScroll, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import SplitText from "@/components/ui/SplitText";
import ContactForm from "./ContactForm";
import ContactLinks from "./ContactLinks";

/** The accent-coloured finale, revealed by a circle that grows as it scrolls into view. */
export default function Contact() {
  const t = useTranslations("contact");
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 25%"] });
  const radius = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const clipPath = useMotionTemplate`circle(${radius}% at 50% 100%)`;

  return (
    <motion.section
      ref={ref}
      id="contact"
      aria-label={t("label")}
      style={{ clipPath: reduce ? "none" : clipPath }}
      className="flex flex-col items-center gap-12 bg-accent px-5 pb-28 pt-36 text-accent-fg sm:px-12"
    >
      <h2 className="max-w-6xl text-center font-display text-[clamp(2rem,9vw,7.75rem)] sm:text-[clamp(3rem,8vw,7.75rem)] font-extrabold leading-[0.95] tracking-tight">
        <SplitText text={t("heading")} />
      </h2>
      <ContactForm />
      <ContactLinks />
    </motion.section>
  );
}
