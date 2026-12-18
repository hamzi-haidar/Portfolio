"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import type { ProjectImage } from "@/lib/content";

type Props = {
  open: boolean;
  onClose: () => void;
  image: ProjectImage;
  alt: string;
  closeLabel: string;
};

/** A screenshot at full size in a native modal dialog: Esc, the button or a click outside closes it. */
export default function Lightbox({ open, onClose, image, alt, closeLabel }: Props) {
  const t = useTranslations("common.deck");
  const ref = useRef<HTMLDialogElement>(null);
  // The swipe hint goes away once the visitor has panned.
  const [panned, setPanned] = useState(false);
  const ratio = image.width / image.height;
  const wide = ratio > 1;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = () => {
    setPanned(false);
    onClose();
  };

  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => e.target === e.currentTarget && close()}
      className="m-auto max-h-none max-w-none overflow-visible bg-transparent p-0 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
    >
      {open && (
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", visualDuration: 0.5, bounce: 0.15 }}
          className="relative"
        >
          {/*
            An explicit width makes the screenshot as large as the screen allows while keeping its shape:
            "w-auto" would stop at the image's density-adjusted natural width, which is much smaller.
            On an upright phone a wide screenshot would be a thin strip, so there it fills most of the
            height instead and you swipe sideways inside it.
          */}
          <div
            data-lenis-prevent
            dir="ltr"
            onScroll={() => setPanned(true)}
            className="max-w-[100vw] overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
          >
            <Image
              src={image.src}
              width={image.width}
              height={image.height}
              alt={alt}
              sizes="(max-width: 767px) and (orientation: portrait) 250vw, 96vw"
              style={{ "--ratio": ratio } as CSSProperties}
              className="h-auto w-[min(96vw,calc(92dvh*var(--ratio)))] max-w-none rounded-2xl border border-line max-md:portrait:w-[max(96vw,calc(66dvh*var(--ratio)))]"
            />
          </div>
          {wide && (
            <motion.p
              aria-hidden="true"
              initial={false}
              animate={{ opacity: panned ? 0 : 1 }}
              className="pointer-events-none absolute inset-x-0 bottom-4 hidden justify-center max-md:portrait:flex"
            >
              <span className="flex items-center gap-2 rounded-full bg-black/65 px-4 py-2 text-sm font-semibold text-white backdrop-blur-sm">
                <motion.span
                  dir="ltr"
                  animate={{ x: [-4, 4, -4] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                >
                  ⟷
                </motion.span>
                {t("pan")}
              </span>
            </motion.p>
          )}
          <button
            type="button"
            onClick={close}
            aria-label={closeLabel}
            className="absolute end-3 top-3 grid size-10 cursor-pointer place-items-center rounded-full bg-accent text-accent-fg shadow-lg"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
        </motion.div>
      )}
    </dialog>
  );
}

/** Two diagonal arrows pointing out: "open full size". */
export function ExpandIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
    </svg>
  );
}
