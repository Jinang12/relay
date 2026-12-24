import type { Transition } from 'motion/react';

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 32,
  mass: 0.8,
};

export const SPRING_SOFT: Transition = {
  type: 'spring',
  stiffness: 360,
  damping: 30,
  mass: 0.9,
};

export const SPRING_POP: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 24,
  mass: 0.75,
};

export const TRANSITION_FADE: Transition = {
  duration: 0.18,
  ease: [0.22, 1, 0.36, 1],
};

export const TRANSITION_FAST_FADE: Transition = {
  duration: 0.15,
  ease: [0.22, 1, 0.36, 1],
};

export function listRowTransition(index: number): Transition {
  return {
    type: 'spring',
    stiffness: 380,
    damping: 30,
    delay: Math.min(index, 8) * 0.025,
  };
}

export const BUTTON_TAP = {
  scale: 0.96,
};

export const ERROR_SHAKE = {
  x: [0, -6, 6, -4, 4, 0],
};

export const ERROR_SHAKE_TRANSITION: Transition = {
  duration: 0.28,
  ease: 'easeInOut',
};

export const FLOATING_ICON_ANIMATE = {
  y: [0, -4, 0],
};

export const FLOATING_ICON_TRANSITION: Transition = {
  duration: 2.8,
  repeat: Number.POSITIVE_INFINITY,
  ease: 'easeInOut',
};

export const ROUTE_PAGE_MOTION = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
};

export const STEP_SLIDE_MOTION = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -16 },
};

export const PAGE_PUSH_LIST = {
  initial: { opacity: 0, x: -20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
};

export const PAGE_PUSH_THREAD = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 24 },
};

export const DETAILS_PANEL_SLIDE = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 24 },
};

export const DIALOG_PANEL_MOTION = {
  initial: { opacity: 0, scale: 0.96, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.96, y: 8 },
};

export const LIGHTBOX_ZOOM_MOTION = {
  initial: { opacity: 0, scale: 0.84 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.9 },
};

export const TOAST_ITEM_MOTION = {
  initial: { opacity: 0, y: 12, scale: 0.95 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 8, scale: 0.95 },
};

export const COMPOSER_MENU_MOTION = {
  initial: { opacity: 0, scale: 0.92, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.92, y: 8 },
};

export const REACTION_CHIP_MOTION = {
  initial: { scale: 0.55, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  exit: { scale: 0.55, opacity: 0 },
};

export const THEME_ICON_MOTION = {
  initial: { opacity: 0, rotate: -45, scale: 0.7 },
  animate: { opacity: 1, rotate: 0, scale: 1 },
  exit: { opacity: 0, rotate: 45, scale: 0.7 },
};

export const UNREAD_BADGE_MOTION = {
  initial: { scale: 0.65, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
};

export const RECORDING_PULSE_TRANSITION: Transition = {
  duration: 1.1,
  repeat: Number.POSITIVE_INFINITY,
  ease: 'easeInOut',
};

export const TYPING_CONTAINER_MOTION = {
  initial: { opacity: 0, x: -12 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -8 },
};

export function typingDotTransition(index: number): Transition {
  return {
    duration: 0.9,
    repeat: Number.POSITIVE_INFINITY,
    delay: index * 0.14,
    ease: 'easeInOut',
  };
}
