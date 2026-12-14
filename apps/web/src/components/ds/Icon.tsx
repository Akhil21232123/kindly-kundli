/**
 * Custom line icon set (PRD 03 §3.4, design v3 §4): 24px grid, 1.5 stroke, square caps, currentColor. No emoji anywhere.
 * Server-safe (no hooks).
 */
import type { SVGProps } from "react";

const P = {
  // relationships
  partner: "M9 19a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11z M15 19a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11z M12 2.8v2.4 M9.4 3.9l1.1 1.3 M14.6 3.9l-1.1 1.3",
  crush: "M12 20s-7.5-4.3-7.5-10.1A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.5 2.2C19.5 15.7 12 20 12 20z M19.5 2.5v3 M18 4h3",
  ex: "M12 20s-7.5-4.3-7.5-10.1A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.5 2.2C19.5 15.7 12 20 12 20z M12 7.7l-1.6 3.4 3 2-1.4 3.4",
  bestie: "M9 11a3.2 3.2 0 1 1 0-6.4A3.2 3.2 0 0 1 9 11z M3.5 19.5a5.5 5.5 0 0 1 11 0 M16.5 11.5a2.6 2.6 0 1 0 0-5.2 M17.5 14.4a4.6 4.6 0 0 1 3.5 5.1",
  cofounder: "M12 2.8c2.9 2 4.4 5 4.4 8.6L14.3 17H9.7l-2.1-5.6C7.6 7.8 9.1 4.8 12 2.8z M12 11.2a1.7 1.7 0 1 1 0-3.4 1.7 1.7 0 0 1 0 3.4z M7.8 12.6 5.3 15.2 7 17.5h2.7 M16.2 12.6l2.5 2.6-1.7 2.3h-2.7 M10.5 20.2 12 21.4l1.5-1.2",
  roommate: "M3.8 11.2 12 4.4l8.2 6.8 M6 9.6v10h12v-10 M10.2 19.6v-4.4h3.6v4.4",
  // sky
  sun: "M12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8z M12 2.8v2 M12 19.2v2 M2.8 12h2 M19.2 12h2 M5.5 5.5l1.4 1.4 M17.1 17.1l1.4 1.4 M5.5 18.5l1.4-1.4 M17.1 6.9l1.4-1.4",
  moon: "M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.2 6.2 0 0 0 10.1 10.1z",
  star: "M12 3.2l2.1 6.7 6.7 2.1-6.7 2.1L12 20.8l-2.1-6.7L3.2 12l6.7-2.1z",
  flame: "M12 21c-3.9 0-6.6-2.7-6.6-6.3 0-3.4 2.4-5.3 3.6-8.3.5 1.9 1.5 3 2.6 3.5.4-3.1 1.8-5.4 3.9-6.9-.3 2.6.6 4.6 1.9 6.4 1 1.4 1.6 2.9 1.6 4.8 0 3.9-3 6.8-7 6.8z M12 21c-1.7 0-3-1.2-3-2.9 0-1.6 1.2-2.6 2-3.8.6 1.5 4 2 4 4 0 1.5-1.3 2.7-3 2.7z",
  score: "M4 16.5a8 8 0 1 1 16 0 M12 16.5l3.8-4.8 M6.6 11l1.2.8 M12 6.8v1.5 M17.4 11l-1.2.8 M12 17.6a1.1 1.1 0 1 0 0-2.2",
  koota: "M5.5 19.5V14 M9.8 19.5V8.5 M14.2 19.5v-7.5 M18.5 19.5V4.5",
  flag: "M5.5 21V3.8 M5.5 4.6c3.9-2 7.1 2 11 0l1.8-.6v8.8l-1.8.6c-3.9 2-7.1-2-11 0",
  lifebuoy: "M12 20.5a8.5 8.5 0 1 1 0-17 8.5 8.5 0 0 1 0 17z M12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z M6 6l3.5 3.5 M14.5 14.5 18 18 M18 6l-3.5 3.5 M9.5 14.5 6 18",
  story: "M3.8 5.6c2.8-1.1 5.5-.9 8.2.8 2.7-1.7 5.4-1.9 8.2-.8v13c-2.8-1.1-5.5-.9-8.2.8-2.7-1.7-5.4-1.9-8.2-.8z M12 6.4v13",
  share: "M8.5 10H6.8a1.8 1.8 0 0 0-1.8 1.8v6.4A1.8 1.8 0 0 0 6.8 20h10.4a1.8 1.8 0 0 0 1.8-1.8v-6.4a1.8 1.8 0 0 0-1.8-1.8h-1.7 M12 14.5V3.5 M8.5 7 12 3.5 15.5 7",
  lock: "M7 10.5h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z M8 10.5V8a4 4 0 0 1 8 0v2.5 M12 14.4v2.2",
  unlock: "M7 10.5h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z M8 10.5V8a4 4 0 0 1 7.8-1.3 M12 14.4v2.2",
  shield: "M12 3l7 2.8v5.5c0 4.5-3 8-7 9.7-4-1.7-7-5.2-7-9.7V5.8z M9 12.1l2.1 2.1 4-4.1",
  clock: "M12 20.5a8.5 8.5 0 1 1 0-17 8.5 8.5 0 0 1 0 17z M12 7.6V12l3 1.9",
  "card-off": "M17 6h1.5a2 2 0 0 1 2 2v8.5 M19.5 18h-14a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2H6 M3.5 10H8 M13 10h7.5 M7 14.5h2.5 M3.5 3.5l17 17",
  "login-off": "M12 11.5a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z M5.2 20a6.8 6.8 0 0 1 10.6-5.6 M18.4 16.6c.2.5.3 1.1.4 1.6 M3.5 3.5l17 17",
  chevron: "M6 9.5l6 6 6-6",
  "arrow-right": "M4.5 12h15 M13.5 6l6 6-6 6",
  // extras
  "arrow-left": "M19.5 12h-15 M10.5 6l-6 6 6 6",
  check: "M5 12.5l4.5 4.5L19 7.5",
  close: "M6.5 6.5l11 11 M17.5 6.5l-11 11",
  menu: "M4 7.5h16 M4 12h16 M4 16.5h10",
  refresh: "M19.8 11.2a7.8 7.8 0 1 0-2.1 6.1 M20 4.5V10h-5.5",
  alert: "M12 20.5a8.5 8.5 0 1 1 0-17 8.5 8.5 0 0 1 0 17z M12 7.8v5 M12 16.2h.01",
  info: "M12 20.5a8.5 8.5 0 1 1 0-17 8.5 8.5 0 0 1 0 17z M12 11v5.2 M12 7.8h.01",
  whatsapp: "M4 20.2l1.3-4.1a8.2 8.2 0 1 1 3 3z M9.1 8.8c-.3 2.9 3.2 6.4 6.1 6.1l.9-1.5-2-1.1-1 .8a4.4 4.4 0 0 1-2.3-2.3l.8-1-1.1-2z",
  instagram: "M8 3.5h8A4.5 4.5 0 0 1 20.5 8v8a4.5 4.5 0 0 1-4.5 4.5H8A4.5 4.5 0 0 1 3.5 16V8A4.5 4.5 0 0 1 8 3.5z M12 15.8a3.8 3.8 0 1 1 0-7.6 3.8 3.8 0 0 1 0 7.6z M17 7h.01",
  copy: "M10 8h8.5a1.5 1.5 0 0 1 1.5 1.5V19a1.5 1.5 0 0 1-1.5 1.5H10A1.5 1.5 0 0 1 8.5 19V9.5A1.5 1.5 0 0 1 10 8z M15.5 8V5A1.5 1.5 0 0 0 14 3.5H5.5A1.5 1.5 0 0 0 4 5v9.5A1.5 1.5 0 0 0 5.5 16h3",
  google: "M20 12.2a8 8 0 1 1-2.3-5.8 M20.2 12.2H12",
  mail: "M5 5.5h14a1.8 1.8 0 0 1 1.8 1.8v9.4a1.8 1.8 0 0 1-1.8 1.8H5a1.8 1.8 0 0 1-1.8-1.8V7.3A1.8 1.8 0 0 1 5 5.5z M3.6 7.2l8.4 6 8.4-6",
  edit: "M14.5 5.5l4 4 M4.5 19.5l1-4.6L15.6 4.8a1.8 1.8 0 0 1 2.6 0l1 1a1.8 1.8 0 0 1 0 2.6L9.1 18.5z",
  plus: "M12 5v14 M5 12h14",
  pin: "M12 21s-6.5-5.7-6.5-11.1a6.5 6.5 0 0 1 13 0C18.5 15.3 12 21 12 21z M12 12.2a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z",
  watch: "M9 3.5h6l.6 3.3 M9 20.5h6l.6-3.3 M8.4 6.8 9 3.5 M8.4 17.2 9 20.5 M12 17.8a5.8 5.8 0 1 1 0-11.6 5.8 5.8 0 0 1 0 11.6z M12 9.6V12l1.6 1",
} as const;

export type IconName = keyof typeof P;
export const ICON_NAMES = Object.keys(P) as IconName[];
/** The 24 required by PRD 03 §3.4, in spec order. */
export const CORE_ICONS: IconName[] = [
  "partner", "crush", "ex", "bestie", "cofounder", "roommate", "sun", "moon", "star", "flame", "score", "koota",
  "flag", "lifebuoy", "story", "share", "lock", "unlock", "shield", "clock", "card-off", "login-off", "chevron", "arrow-right",
];

type Props = Omit<SVGProps<SVGSVGElement>, "name"> & {
  name: IconName;
  size?: number;
  /** Accessible name. Omit for decorative icons (the default: aria-hidden). */
  label?: string;
  strokeWidth?: number;
};

export function Icon({ name, size = 24, label, strokeWidth = 1.5, className, ...rest }: Props) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="square" strokeLinejoin="miter"
      className={className ? `ds-icon ${className}` : "ds-icon"}
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false"
      {...rest}
    >
      <path d={P[name]} />
    </svg>
  );
}

export default Icon;
