import type { Transition, Variants } from "framer-motion";

export const SNAPPY_SPRING: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

export const FADE_TRANSITION: Transition = {
  duration: 0.24,
  ease: SMOOTH_EASE,
};

export const MODAL_TRANSITION: Transition = {
  duration: 0.26,
  ease: SMOOTH_EASE,
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.15,
} as const;

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: SNAPPY_SPRING,
  },
};

export const pageVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.24, ease: SMOOTH_EASE },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.16, ease: SMOOTH_EASE },
  },
};

export const popItemVariants: Variants = {
  initial: { opacity: 0, scale: 0.96, y: 8 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: SNAPPY_SPRING,
  },
  exit: {
    opacity: 0,
    scale: 0.94,
    transition: { duration: 0.16, ease: SMOOTH_EASE },
  },
};

export const CARD_HOVER = { y: -3 };
export const CARD_TAP = { scale: 0.985 };
