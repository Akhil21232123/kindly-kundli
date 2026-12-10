/**
 * "Chill Shani" (PRD 03 §5) as pure data. No React, no imports, so `node scripts/gen-mascot.mjs` can load it
 * directly (type stripping) to export the static per-pose SVGs, and the live runtime renders the same tree.
 *
 * Artboard 512 × 512, origin centre (viewBox -256 -256 512 512), transparent background.
 * Named groups (data-part) match the PRD rig: body, bands, halo, cup, steam_1..3, arm_l, arm_r, brows, eyes,
 * pupils (pupil_l/pupil_r), lids (lid_l/lid_r), mouth, cheeks, glasses, scroll, shield, meteor_1..4.
 *
 * Live mode emits every variant of every part with the SAME tree shape for all poses (only opacity + transform
 * styles change) so pose changes blend with CSS transitions (240ms). Static mode emits only the active pose.
 */

import type { PoseId } from "./meta";

export type Pal = {
  body: string; band: string; shadow: string; halo: string; cheek: string; outline: string; eye: string;
  catchlight: string; white: string; tea: string; teal: string; tealDeep: string; gold: string; coral: string;
  paper: string; sweat: string; ground: string;
};
export const HEX: Pal = {
  body: "#FFA848", band: "#F07848", shadow: "#C04848", halo: "#F5DC94", cheek: "#FF8A7A", outline: "#3A1028",
  eye: "#1E1033", catchlight: "#FFFFFF", white: "#FFF7EC", tea: "#FF9F43", teal: "#2EC4B6", tealDeep: "#0F2E3A",
  gold: "#FFD166", coral: "#FF5F6D", paper: "#F6EBDA", sweat: "#60A5FA", ground: "#0E0B26",
};
export const VARS: Pal = {
  body: "var(--mascot-body)", band: "var(--mascot-band)", shadow: "var(--mascot-shadow)", halo: "var(--mascot-halo)",
  cheek: "var(--mascot-cheek)", outline: "var(--mascot-outline)", eye: "var(--mascot-eye)",
  catchlight: "var(--mascot-catchlight)", white: "var(--cream-50)", tea: "var(--saffron-500)", teal: "var(--trust-500)",
  tealDeep: "var(--trust-900)", gold: "var(--gold-400)", coral: "var(--coral-500)", paper: "var(--cream-100)",
  sweat: "var(--info-400)", ground: "var(--cosmos-950)",
};

/** Element node: tag, attributes, children. `s` = CSS style (live mode transitions/animations). */
export type El = { t: string; a?: Record<string, string | number | undefined>; s?: Record<string, string>; c?: El[] };

type Arms = "cup2" | "cupLow" | "scroll" | "cupUp" | "chest" | "shield" | "watch" | "cheers" | "scratch" | "wait" | "rest" | "map";
type Brows = "soft" | "up" | "focus" | "worry" | "confused" | "calm";
type Mouth = "content" | "listen" | "tongue" | "ooh" | "confident" | "smile" | "patient" | "grin" | "wobble" | "surprised" | "sleep" | "squiggle";
type Prop = "glasses" | "scroll" | "shield" | "rim" | "watch" | "spill" | "sweat" | "zzz" | "map" | "question";
type T = { x: number; y: number; r: number; s: number };

export type PoseCfg = {
  lean: number; lift: number; feet: "sit" | "stand" | "none"; eyes: "open" | "happy" | "sleep"; lids: number;
  /** lid edge tilt in degrees: + droops the outer corners (chill/sad), - the inner corners (cross) */
  lidTilt: number;
  /** lower lid raise 0..1 (smiling squint) */
  lower: number;
  pupil: number; brows: Brows; mouth: Mouth; arms: Arms; cup: (T & { on: boolean }); steam: boolean;
  halo: "head" | "shield" | "bed"; props: Prop[];
  /** default gaze (-1..1) when there is no live target: [x, y] */
  gaze: [number, number];
  /** where the gaze goes in live mode: "target" = gazeAt/pointer, "user" = straight out, "fixed" = cfg.gaze */
  look: "target" | "user" | "fixed";
  cupHeld: boolean;
};

const t = (x = 0, y = 0, r = 0, s = 1): T => ({ x, y, r, s });

export const POSES: Record<PoseId, PoseCfg> = {
  1: { lean: 0, lift: 0, feet: "sit", eyes: "open", lids: 0.16, lidTilt: 0, lower: 0.17, pupil: 23, brows: "soft", mouth: "content", arms: "cup2", cup: { ...t(0, 122), on: true }, steam: true, halo: "head", props: [], gaze: [0.35, 0.7], look: "target", cupHeld: true },
  2: { lean: 4, lift: -4, feet: "sit", eyes: "open", lids: 0.06, lidTilt: 0, lower: 0, pupil: 23, brows: "up", mouth: "listen", arms: "cupLow", cup: { ...t(0, 126), on: true }, steam: true, halo: "head", props: [], gaze: [0.55, 0.35], look: "target", cupHeld: true },
  3: { lean: 0, lift: 0, feet: "sit", eyes: "open", lids: 0.3, lidTilt: 2, lower: 0.08, pupil: 21, brows: "focus", mouth: "tongue", arms: "scroll", cup: { ...t(0, 120, 0, 0.6), on: false }, steam: false, halo: "head", props: ["glasses", "scroll"], gaze: [0, 1], look: "fixed", cupHeld: false },
  4: { lean: -6, lift: 0, feet: "sit", eyes: "open", lids: 0, lidTilt: 0, lower: 0, pupil: 22, brows: "up", mouth: "ooh", arms: "cupUp", cup: { ...t(150, -36, -8), on: true }, steam: true, halo: "head", props: [], gaze: [0.2, 0.65], look: "target", cupHeld: true },
  5: { lean: 0, lift: 0, feet: "sit", eyes: "open", lids: 0.14, lidTilt: 0, lower: 0.18, pupil: 23, brows: "calm", mouth: "confident", arms: "chest", cup: { ...t(-126, 100), on: true }, steam: true, halo: "head", props: [], gaze: [0.4, 0.6], look: "target", cupHeld: true },
  6: { lean: 0, lift: 0, feet: "sit", eyes: "open", lids: 0.12, lidTilt: 0, lower: 0.16, pupil: 23, brows: "calm", mouth: "smile", arms: "shield", cup: { ...t(0, 120, 0, 0.6), on: false }, steam: false, halo: "shield", props: ["shield", "rim"], gaze: [0, 0.1], look: "user", cupHeld: false },
  7: { lean: 0, lift: 0, feet: "sit", eyes: "open", lids: 0.4, lidTilt: 4, lower: 0.12, pupil: 22, brows: "calm", mouth: "patient", arms: "watch", cup: { ...t(70, 102), on: true }, steam: true, halo: "head", props: ["watch"], gaze: [0, 0.1], look: "user", cupHeld: true },
  8: { lean: 0, lift: -16, feet: "stand", eyes: "happy", lids: 0, lidTilt: 0, lower: 0, pupil: 23, brows: "up", mouth: "grin", arms: "cheers", cup: { ...t(150, -102, 12), on: true }, steam: false, halo: "head", props: [], gaze: [0, -1], look: "fixed", cupHeld: true },
  9: { lean: 3, lift: 0, feet: "sit", eyes: "open", lids: 0.18, lidTilt: 10, lower: 0, pupil: 21, brows: "worry", mouth: "wobble", arms: "scratch", cup: { ...t(-160, 172, -104), on: true }, steam: false, halo: "head", props: ["spill", "sweat"], gaze: [0, 0.1], look: "user", cupHeld: false },
  10: { lean: -3, lift: 0, feet: "sit", eyes: "open", lids: 0, lidTilt: 0, lower: 0, pupil: 16, brows: "up", mouth: "surprised", arms: "wait", cup: { ...t(-126, 100), on: true }, steam: true, halo: "head", props: [], gaze: [0, 0.1], look: "user", cupHeld: true },
  11: { lean: 0, lift: -6, feet: "none", eyes: "sleep", lids: 1, lidTilt: 0, lower: 0, pupil: 23, brows: "calm", mouth: "sleep", arms: "rest", cup: { ...t(0, 120, 0, 0.6), on: false }, steam: false, halo: "bed", props: ["zzz"], gaze: [0, 0], look: "fixed", cupHeld: false },
  12: { lean: 4, lift: -26, feet: "stand", eyes: "open", lids: 0.1, lidTilt: -4, lower: 0, pupil: 21, brows: "confused", mouth: "squiggle", arms: "map", cup: { ...t(0, 120, 0, 0.6), on: false }, steam: false, halo: "head", props: ["map", "question"], gaze: [0.3, 0.5], look: "target", cupHeld: false },
};

// ---------- geometry constants ----------
const BODY = { cx: 0, cy: 10, r: 148 };
const EYE = { x: 56, y: 4, rx: 42, ry: 47 };
/** Max pupil travel = 22% of the eye-white radius (PRD 03 §5.4). */
export const PUPIL_TRAVEL = 0.22 * ((EYE.rx + EYE.ry) / 2);
const OUT = 7; // outline width (≈ 2.5px at 176px)
const HALO_HEAD: T = t(0, -160, -18);
const HALO_BED: T = t(0, 172, -3, 1.08);

const f1 = (n: number) => Math.round(n * 10) / 10;
const css = (v: T) => `translate(${f1(v.x)}px, ${f1(v.y)}px) rotate(${f1(v.r)}deg) scale(${f1(v.s * 100) / 100})`;
const att = (v: T) => {
  const p: string[] = [];
  if (v.x || v.y) p.push(`translate(${f1(v.x)} ${f1(v.y)})`);
  if (v.r) p.push(`rotate(${f1(v.r)})`);
  if (v.s !== 1) p.push(`scale(${f1(v.s * 100) / 100})`);
  return p.join(" ") || undefined;
};

type Ctx = { pal: Pal; live: boolean; id: string; pose: PoseCfg };

function el(t: string, a: El["a"] = {}, ...c: (El | null | false)[]): El {
  const kids = c.filter(Boolean) as El[];
  return kids.length ? { t, a, c: kids } : { t, a };
}
const g = (a: El["a"], ...c: (El | null | false)[]) => el("g", a, ...c);
const path = (d: string, a: El["a"] = {}) => el("path", { d, ...a });
const ell = (cx: number, cy: number, rx: number, ry: number, a: El["a"] = {}) => el("ellipse", { cx, cy, rx, ry, ...a });
const circ = (cx: number, cy: number, r: number, a: El["a"] = {}) => el("circle", { cx, cy, r, ...a });
const stroke = (c: string, w: number, extra: El["a"] = {}) => ({ fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...extra });

/** Group that is visible only when `on`. Live: always emitted (opacity cross-fade). Static: dropped when off. */
function vis(x: Ctx, on: boolean, a: El["a"], ...c: (El | null | false)[]): El | null {
  if (!x.live && !on) return null;
  const n = g(a, ...c);
  if (x.live) n.s = { opacity: on ? "1" : "0", transition: "opacity 240ms var(--ease-out)" };
  return n;
}
/** Group with a pose-driven transform. Live: CSS transform (transitions). Static: SVG transform attribute. */
function moved(x: Ctx, v: T, a: El["a"], ...c: (El | null | false)[]): El {
  const n = g(a, ...c);
  if (x.live) n.s = { transform: css(v), transition: "transform 240ms var(--ease-out), opacity 240ms var(--ease-out)" };
  else if (att(v)) n.a = { ...n.a, transform: att(v) };
  return n;
}

// ---------- parts ----------
function halo(x: Ctx, half: "back" | "front"): El {
  const { pal } = x;
  const rx = 170, ry = 38;
  const d = half === "back" ? `M${-rx} 0A${rx} ${ry} 0 0 1 ${rx} 0` : `M${rx} 0A${rx} ${ry} 0 0 1 ${-rx} 0`;
  const hl = half === "back" ? `M${-rx + 18} -6A${rx - 10} ${ry - 8} 0 0 1 ${rx - 18} -6` : `M${rx - 14} 2A${rx - 4} ${ry - 6} 0 0 1 ${-rx + 14} 2`;
  const pose = x.pose.halo;
  const v = pose === "bed" ? HALO_BED : HALO_HEAD;
  const shine = path(hl, stroke(pal.white, 4.5, { opacity: 0.75, "stroke-dasharray": half === "front" ? "26 74" : "18 82", pathLength: 100, class: `ms-shine ms-shine-${half}` }));
  return vis(x, pose !== "shield", { "data-part": half === "back" ? "halo_back" : "halo" },
    moved(x, v, {},
      path(d, stroke(pal.outline, 27, { "stroke-linecap": "butt" })),
      path(d, stroke(pal.halo, 16, { "stroke-linecap": "butt" })),
      path(half === "back" ? `M${-rx} 0A${rx} ${ry} 0 0 1 ${rx} 0` : `M${rx} 0A${rx} ${ry} 0 0 1 ${-rx} 0`,
        stroke(pal.gold, 5, { "stroke-linecap": "butt", opacity: half === "back" ? 0.5 : 0.35, transform: "translate(0 5)" })),
      shine,
    ),
  )!;
}

function feet(x: Ctx, which: "sit" | "stand"): El | null {
  const { pal } = x;
  const on = x.pose.feet === which;
  if (which === "sit") {
    const foot = (sx: number) => g({ transform: `translate(${sx * 74} 170) rotate(${sx * -14})` },
      ell(0, 0, 46, 33, { fill: pal.body, stroke: pal.outline, "stroke-width": OUT }),
      ell(sx * -4, 6, 30, 20, { fill: pal.halo }),
      path(`M${-14} 18q14 6 28 0`, stroke(pal.band, 4, { opacity: 0.5 })),
    );
    return vis(x, on, { "data-part": "feet_sit" }, foot(-1), foot(1));
  }
  const foot = (sx: number) => g({ transform: `translate(${sx * 52} 176)` },
    ell(sx * 8, 0, 40, 22, { fill: pal.body, stroke: pal.outline, "stroke-width": OUT }),
    ell(sx * 14, 6, 24, 10, { fill: pal.halo, opacity: 0.8 }),
  );
  return vis(x, on, { "data-part": "feet_stand" }, foot(-1), foot(1));
}

function body(x: Ctx): El {
  const { pal, id } = x;
  const { cx, cy, r } = BODY;
  const clip = `url(#${id}-clip)`;
  return g({ "data-part": "body" },
    g({ "clip-path": clip },
      circ(cx, cy, r, { fill: pal.band }),
      circ(cx - 12, cy - 12, r - 2, { fill: pal.body }),
      // soft face light first, so the bands drawn over it stay clearly visible (owner logo: darker orange bands)
      ell(-18, -30, 116, 96, { fill: `url(#${id}-hl)`, opacity: 0.9 }),
      g({ "data-part": "bands" },
        // 1 · crown band (wavy, above the brows)
        path("M-160 -112C-112 -132-62 -98-8 -116C46 -134 104 -102 160 -122L160 -84C106 -70 52 -98-6 -80C-62 -62-112 -94-160 -76Z", { fill: pal.band }),
        path("M-160 -84C-112 -100-62 -70-8 -86C46 -102 104 -76 160 -92L160 -84C106 -70 52 -98-6 -80C-62 -62-112 -94-160 -76Z", { fill: pal.shadow, opacity: 0.35 }),
        // 2 · eye-line band (reads on both flanks beside the eyes)
        path("M-160 -2C-120-18-84 14-36 0C14-14 58 16 104 0C130-8 148-2 160-6L160 36C140 42 122 32 100 40C56 56 12 28-38 42C-86 56-122 30-160 42Z", { fill: pal.band }),
        path("M-160 30C-122 18-86 44-38 32C12 18 56 46 100 30C122 22 140 32 160 26L160 36C140 42 122 32 100 40C56 56 12 28-38 42C-86 56-122 30-160 42Z", { fill: pal.shadow, opacity: 0.35 }),
        // 3 · mid band (deep tone, at the mouth line)
        path("M-160 72C-104 54-48 88 14 72C74 56 120 78 160 66L160 104C112 116 70 96 16 110C-44 124-100 98-160 112Z", { fill: pal.band }),
        path("M-160 96C-104 80-48 110 14 96C74 82 120 100 160 90L160 104C112 116 70 96 16 110C-44 124-100 98-160 112Z", { fill: pal.shadow, opacity: 0.45 }),
        // 4 · base bands
        path("M-160 132C-92 118-30 144 40 132C100 122 132 136 160 128L160 180L-160 180Z", { fill: pal.band }),
        path("M-160 150C-92 138-24 164 48 152C100 144 138 154 160 148L160 180L-160 180Z", { fill: pal.shadow, opacity: 0.6 }),
        // small streaks for texture
        path("M-150 -40C-134 -48-120 -40-108 -46", stroke(pal.band, 7)),
        path("M146 -48C132 -54 120 -46 108 -52", stroke(pal.band, 7)),
      ),
      vis(x, x.pose.props.includes("rim"), { "data-part": "rim" },
        path("M40 -130A146 146 0 0 1 120 96", stroke(pal.teal, 10, { opacity: 0.9, transform: "translate(0 10)" })),
      ),
    ),
    circ(cx, cy, r, { fill: "none", stroke: pal.outline, "stroke-width": OUT }),
  );
}

function face(x: Ctx): El {
  const { pal, id, pose } = x;
  const eye = (side: -1 | 1) => {
    const ex = side * EYE.x, ey = EYE.y;
    const sfx = side < 0 ? "l" : "r";
    const lt = lidT(side, pose.lids, pose.lidTilt);
    const lid = g({ "clip-path": `url(#${id}-eye-${sfx})` },
      x.live
        ? { t: "g", a: { "data-part": `lid_${sfx}` }, s: { transform: lt.css, transition: "transform 240ms var(--ease-out)" }, c: lidShape(x) }
        : g({ "data-part": `lid_${sfx}`, transform: lt.attr }, ...lidShape(x)),
    );
    const [gx, gy] = pose.gaze;
    const px = gx * PUPIL_TRAVEL, py = gy * PUPIL_TRAVEL;
    const pr = pose.pupil;
    const pupil = g({ "data-part": `pupil_${sfx}`, transform: x.live ? undefined : `translate(${f1(px)} ${f1(py)})` },
      x.live
        ? { t: "g", a: { class: "ms-pupil-size" }, s: { transform: `translate(${ex}px, ${ey + 3}px) scale(${f1(pr / 23 * 100) / 100})`, transition: "transform 240ms var(--ease-out)" }, c: pupilShape(pal) }
        : g({ transform: `translate(${ex} ${ey + 3})${pr !== 23 ? ` scale(${f1(pr / 23 * 100) / 100})` : ""}` }, ...pupilShape(pal)),
    );
    return g({},
      ell(ex, ey, EYE.rx, EYE.ry, { fill: pal.white }),
      g({ "clip-path": `url(#${id}-eye-${sfx})` }, pupil),
      g({ "clip-path": `url(#${id}-eye-${sfx})` }, lowerLid(x, side, pose.lower)),
      lid,
      ell(ex, ey, EYE.rx, EYE.ry, { fill: "none", stroke: pal.outline, "stroke-width": 6.5 }),
    );
  };
  const happy = (side: number) => path(`M${side * EYE.x - 30} ${EYE.y + 10}Q${side * EYE.x} ${EYE.y - 26} ${side * EYE.x + 30} ${EYE.y + 10}`, stroke(pal.outline, 9));
  const sleep = (side: number) => g({},
    path(`M${side * EYE.x - 30} ${EYE.y + 2}Q${side * EYE.x} ${EYE.y + 24} ${side * EYE.x + 30} ${EYE.y + 2}`, stroke(pal.outline, 8)),
    path(`M${side * EYE.x + side * 30} ${EYE.y + 2}l${side * 8} -6`, stroke(pal.outline, 6)),
  );

  const B: Record<Brows, [string, string]> = {
    soft: ["M-80 -68Q-58 -82-36 -74", "M36 -74Q58 -82 80 -68"],
    up: ["M-82 -78Q-58 -96-34 -84", "M34 -84Q58 -96 82 -78"],
    focus: ["M-80 -70Q-60 -72-40 -62", "M40 -62Q60 -72 80 -70"],
    worry: ["M-80 -62Q-62 -64-42 -80", "M42 -80Q62 -64 80 -62"],
    confused: ["M-82 -80Q-58 -98-34 -86", "M38 -62Q60 -66 82 -70"],
    calm: ["M-78 -68Q-58 -80-38 -72", "M38 -72Q58 -80 78 -68"],
  };
  const M: Record<Mouth, El> = {
    content: path("M-23 60Q0 84 23 60", stroke(pal.outline, 7)),
    listen: g({}, path("M-13 64Q0 74 13 64", stroke(pal.outline, 7))),
    tongue: g({}, path("M4 70C5 84 19 84 18 68Z", { fill: pal.cheek, stroke: pal.outline, "stroke-width": 5, "stroke-linejoin": "round" }), path("M-17 64Q0 75 18 64", stroke(pal.outline, 7))),
    ooh: ell(0, 70, 11, 14, { fill: pal.eye, stroke: pal.outline, "stroke-width": 5 }),
    confident: path("M-21 61Q0 80 21 61", stroke(pal.outline, 7)),
    smile: path("M-19 54Q0 70 19 54", stroke(pal.outline, 7)),
    patient: path("M-13 67Q0 72 13 67", stroke(pal.outline, 7)),
    grin: g({},
      path("M-32 58Q0 63 32 58Q28 98 0 98Q-28 98-32 58Z", { fill: pal.eye, stroke: pal.outline, "stroke-width": 6, "stroke-linejoin": "round" }),
      path("M-16 88Q0 76 16 88Q9 96 0 96Q-9 96-16 88Z", { fill: pal.coral }),
    ),
    wobble: path("M-24 70q6 -8 12 0t12 0t12 0t12 0", stroke(pal.outline, 6.5)),
    surprised: ell(0, 72, 8, 10.5, { fill: pal.eye, stroke: pal.outline, "stroke-width": 5 }),
    sleep: path("M-9 68Q0 74 9 68", stroke(pal.outline, 6)),
    squiggle: path("M-22 70q6 -9 12 -3t12 0t12 -5", stroke(pal.outline, 6.5)),
  };
  return g({ "data-part": "face" },
    g({ "data-part": "cheeks" },
      ell(-94, 58, 22, 12.5, { fill: pal.cheek, opacity: 0.8 }),
      ell(94, 58, 22, 12.5, { fill: pal.cheek, opacity: 0.8 }),
    ),
    path("M0 -72V-54", stroke(pal.shadow, 8.5)),
    g({ "data-part": "eyes" },
      vis(x, pose.eyes === "open", { "data-part": "eyes_open" }, eye(-1), eye(1)),
      vis(x, pose.eyes === "happy", { "data-part": "eyes_happy" }, happy(-1), happy(1)),
      vis(x, pose.eyes === "sleep", { "data-part": "eyes_sleep" }, sleep(-1), sleep(1)),
    ),
    g({ "data-part": "brows" },
      ...(Object.keys(B) as Brows[]).map((k) => vis(x, pose.brows === k, { "data-v": k },
        path(B[k][0], stroke(pal.outline, 7.5)), path(B[k][1], stroke(pal.outline, 7.5)))),
    ),
    g({ "data-part": "mouth" },
      ...(Object.keys(M) as Mouth[]).map((k) => vis(x, pose.mouth === k, { "data-v": k }, M[k])),
    ),
  );
}

/** Lid transform: closed 0 (open) .. 1 (shut). Shared with the runtime's blink. */
export function lidT(side: -1 | 1, closed: number, tilt: number) {
  const ex = side * EYE.x, ey = EYE.y, y = -EYE.ry - 6 + closed * (EYE.ry * 2 + 8), r = side * tilt;
  return {
    css: `translate(${ex}px, ${ey}px) rotate(${r}deg) translate(0px, ${f1(y)}px)`,
    attr: `translate(${ex} ${ey})${r ? ` rotate(${r})` : ""}${y ? ` translate(0 ${f1(y)})` : ""}`,
  };
}
// upper lid: flat-ish edge at local y=0 with a gentle sag, filled to match the lit face
const LID = "M-62-130H62V0Q0 12-62 0Z";
function lidShape(x: Ctx): El[] {
  const { pal } = x;
  return [
    path(LID, { fill: pal.body }),
    path(LID, { fill: pal.halo, opacity: 0.62 }),
    path("M-62 0Q0 12 62 0", stroke(pal.outline, 7)),
  ];
}
function lowerLid(x: Ctx, side: -1 | 1, raise: number): El {
  const { pal } = x;
  const ex = side * EYE.x, ey = EYE.y + EYE.ry + 4 - raise * EYE.ry * 2;
  const shape = "M-62 100H62V0Q0-16-62 0Z";
  const kids = [path(shape, { fill: pal.body }), path(shape, { fill: pal.halo, opacity: 0.55 })];
  if (x.live) return { t: "g", a: {}, s: { transform: `translate(${ex}px, ${f1(ey)}px)`, transition: "transform 240ms var(--ease-out)" }, c: kids };
  return g({ transform: `translate(${ex} ${f1(ey)})` }, ...kids);
}
function pupilShape(pal: Pal): El[] {
  return [
    circ(0, 0, 23, { fill: pal.eye }),
    circ(9, -9, 8, { fill: pal.catchlight }),
    circ(-8, 9, 3.6, { fill: pal.catchlight, opacity: 0.9 }),
  ];
}

// Arms: each variant = [left tube, right tube, left hand, right hand]; tubes are outlined by drawing twice.
type ArmDef = { l: string; r: string; hl: [number, number]; hr: [number, number]; palm?: "r" };
const ARMS: Record<Arms, ArmDef> = {
  cup2: { l: "M-114 50C-114 100-78 128-42 126", r: "M114 50C114 100 78 128 42 126", hl: [-38, 126], hr: [38, 126] },
  cupLow: { l: "M-114 52C-114 108-74 138-38 134", r: "M114 52C114 108 74 138 38 134", hl: [-34, 132], hr: [34, 132] },
  scroll: { l: "M-114 50C-122 82-108 104-94 106", r: "M114 50C122 82 108 104 94 106", hl: [-92, 106], hr: [92, 106] },
  cupUp: { l: "M-114 52C-110 100-74 112-44 104", r: "M112 40C146 40 158 18 152 -8", hl: [-42, 104], hr: [150, -10] },
  chest: { l: "M-114 50C-140 74-146 104-128 120", r: "M114 50C110 104 70 116 34 104", hl: [-126, 118], hr: [32, 102] },
  shield: { l: "M-114 50C-126 90-104 128-76 138", r: "M114 50C126 90 104 128 76 138", hl: [-72, 138], hr: [72, 138] },
  watch: { l: "M-114 50C-138 92-104 100-66 78", r: "M114 50C116 100 98 120 72 116", hl: [-62, 74], hr: [70, 114] },
  cheers: { l: "M-112 40C-150 22-166 -18-160 -56", r: "M112 40C150 20 160 -32 150 -70", hl: [-160, -60], hr: [150, -74] },
  scratch: { l: "M-114 52C-144 94-146 130-132 150", r: "M112 36C164 8 154 -70 110 -96", hl: [-130, 152], hr: [106, -98] },
  wait: { l: "M-114 50C-140 74-146 104-128 120", r: "M112 40C160 34 186 14 204 2", hl: [-126, 118], hr: [208, 0], palm: "r" },
  rest: { l: "M-114 56C-104 110-66 122-30 114", r: "M114 56C104 110 66 122 30 114", hl: [-28, 112], hr: [28, 112] },
  map: { l: "M-114 50C-120 64-110 76-96 78", r: "M114 50C120 64 110 76 96 78", hl: [-94, 78], hr: [94, 78] },
};

function armsTubes(x: Ctx): El {
  const { pal } = x;
  return g({ "data-part": "arms" },
    ...(Object.keys(ARMS) as Arms[]).map((k) => {
      const a = ARMS[k];
      return vis(x, x.pose.arms === k, { "data-v": k },
        g({ "data-part": "arm_l" }, path(a.l, stroke(pal.outline, 46)), path(a.l, stroke(pal.body, 32))),
        g({ "data-part": "arm_r" }, path(a.r, stroke(pal.outline, 46)), path(a.r, stroke(pal.body, 32))),
      );
    }),
  );
}
function hands(x: Ctx): El {
  const { pal } = x;
  const hand = (p: [number, number]) => g({},
    circ(p[0], p[1], 20, { fill: pal.body, stroke: pal.outline, "stroke-width": OUT }),
    path(`M${p[0] - 8} ${p[1] + 9}q8 5 16 0`, stroke(pal.band, 3.5, { opacity: 0.6 })),
  );
  const palm = (p: [number, number]) => g({ transform: `translate(${p[0]} ${p[1]}) rotate(-8)` },
    path("M-16 22C-24 10-24-8-18-18C-16-26-8-26-7-18L-7-30C-6-38 3-38 3-30L4-32C5-40 14-40 14-32L14-26C15-33 24-32 23-24L22 6C30 0 38 4 33 12C26 24 14 32 2 32C-6 32-12 28-16 22Z",
      { fill: pal.body, stroke: pal.outline, "stroke-width": 6.5, "stroke-linejoin": "round" }),
    path("M-2 16q6 4 12 0", stroke(pal.band, 3.5, { opacity: 0.6 })),
  );
  return g({ "data-part": "hands" },
    ...(Object.keys(ARMS) as Arms[]).map((k) => {
      const a = ARMS[k];
      return vis(x, x.pose.arms === k, { "data-v": k }, hand(a.hl), a.palm ? palm(a.hr) : hand(a.hr));
    }),
  );
}

function cup(x: Ctx): El {
  const { pal, pose } = x;
  const c = pose.cup;
  const steam = (i: number, d: string) => {
    const n = path(d, stroke(pal.white, 5, { opacity: x.live ? undefined : [0.7, 0.45, 0.6][i - 1], class: `ms-steam ms-steam-${i}` }));
    return g({ "data-part": `steam_${i}` }, n);
  };
  const inner = g({ transform: "scale(1.22)" },
    path("M-31-20L31-20C30 4 24 21 15 27L-15 27C-24 21-30 4-31-20Z", { fill: pal.shadow, stroke: pal.outline, "stroke-width": 6, "stroke-linejoin": "round" }),
    path("M-22-12C-22 4-18 14-12 20", stroke(pal.band, 4.5, { opacity: 0.8 })),
    circ(-11, 4, 3.2, { fill: pal.halo }), circ(1, 7, 3.2, { fill: pal.halo }), circ(13, 4, 3.2, { fill: pal.halo }),
    path("M-16 -2h32", stroke(pal.halo, 2.5, { opacity: 0.7 })),
    ell(0, -20, 31, 8.5, { fill: pal.band, stroke: pal.outline, "stroke-width": 6 }),
    ell(0, -20, 23, 5, { fill: pal.tea }),
  );
  const v: T = { x: c.x, y: c.y, r: c.r, s: c.s };
  return vis(x, c.on, { "data-part": "cup_wrap" },
    moved(x, v, { "data-part": "cup" },
      inner,
      vis(x, pose.steam, { "data-part": "steam", transform: "translate(14 0)" },
        steam(1, "M-8-38c-6-10 10-14 6-26c-3-9 8-12 9-20"),
        steam(2, "M6-40c-5-10 12-16 8-28c-3-8 9-12 11-20"),
        steam(3, "M20-38c-4-9 11-13 8-24"),
      ),
    ),
  )!;
}

function props(x: Ctx, layer: "front" | "back"): El {
  const { pal, pose } = x;
  const has = (p: Prop) => pose.props.includes(p);
  if (layer === "back") {
    return g({ "data-part": "props_back" },
      vis(x, has("spill"), { "data-part": "spill" },
        ell(-128, 194, 46, 8, { fill: pal.tea, opacity: 0.9 }),
        circ(-84, 190, 4, { fill: pal.tea }), circ(-174, 186, 3, { fill: pal.tea }),
      ),
    );
  }
  return g({ "data-part": "props" },
    vis(x, has("scroll"), { "data-part": "scroll" },
      g({ transform: "translate(0 104)" },
        path("M-78-32H78V30H-78Z", { fill: pal.paper, stroke: pal.outline, "stroke-width": 6, "stroke-linejoin": "round" }),
        g(stroke(pal.shadow, 3),
          path("M-60-20H-12V24H-60Z"), path("M-60-20L-12 24M-12-20L-60 24"), path("M-36-20L-12 2L-36 24L-60 2Z"),
        ),
        g(stroke(pal.outline, 4, { opacity: 0.35 }), path("M4-14H56"), path("M4-2H48"), path("M4 10H58"), path("M4 22H36")),
        el("rect", { x: -96, y: -40, width: 22, height: 78, rx: 11, fill: pal.band, stroke: pal.outline, "stroke-width": 6 }),
        el("rect", { x: 74, y: -40, width: 22, height: 78, rx: 11, fill: pal.band, stroke: pal.outline, "stroke-width": 6 }),
      ),
    ),
    vis(x, has("watch"), { "data-part": "watch" },
      g({ transform: "translate(-84 86) rotate(-30)" },
        el("rect", { x: -7, y: -15, width: 14, height: 30, rx: 4, fill: pal.coral, stroke: pal.outline, "stroke-width": 4.5 }),
        circ(0, 0, 10, { fill: pal.gold, stroke: pal.outline, "stroke-width": 4.5 }),
        path("M0 -5V0L4 2", stroke(pal.outline, 2.5)),
      ),
    ),
    vis(x, has("sweat"), { "data-part": "sweat" },
      path("M-132 -86C-126 -74-121 -66-121 -60A11 11 0 0 1-143 -60C-143 -66-138 -74-132 -86Z", { fill: pal.sweat, stroke: pal.outline, "stroke-width": 4.5, "stroke-linejoin": "round" }),
      path("M-137 -62q2 4 6 4", stroke(pal.white, 3, { opacity: 0.9 })),
    ),
    vis(x, has("map"), { "data-part": "map" },
      g({ transform: "translate(0 112)" },
        path("M-92-52L-30-44L30-52L92-44V50L30 42L-30 50L-92 42Z", { fill: pal.paper, stroke: pal.outline, "stroke-width": 6, "stroke-linejoin": "round" }),
        g(stroke(pal.outline, 3, { opacity: 0.22 }), path("M-30-44V50"), path("M30-52V42")),
        path("M-66 26C-48 -4-20 30 4 4S40 -30 58 -14", stroke(pal.coral, 4.5, { "stroke-dasharray": "2 9" })),
        g(stroke(pal.coral, 5), path("M-72 20l12 12M-60 20l-12 12")),
        g({ transform: "translate(66 20) rotate(180)" },
          path("M0-14V12M-6 6L0 12L6 6", stroke(pal.outline, 4)),
          path("M-5-16V-26L5-16V-26", stroke(pal.outline, 3.5)),
        ),
      ),
    ),
    vis(x, has("question"), { "data-part": "question" },
      g({ transform: "translate(150 -118) rotate(12)" },
        path("M-11-12a11 11 0 1 1 15 10c-4 2-4 5-4 9", stroke(pal.outline, 13)),
        path("M-11-12a11 11 0 1 1 15 10c-4 2-4 5-4 9", stroke(pal.gold, 6)),
        circ(0, 20, 6.5, { fill: pal.gold, stroke: pal.outline, "stroke-width": 3.5 }),
      ),
    ),
    vis(x, has("zzz"), { "data-part": "zzz" },
      ...[[118, -106, 0.7, 1], [150, -146, 0.95, 2], [190, -192, 1.2, 3]].map(([zx, zy, zs, i]) =>
        g({ transform: `translate(${zx} ${zy}) scale(${zs})`, class: `ms-z ms-z-${i}` },
          path("M-10-10H10L-10 10H10", stroke(pal.outline, 11)),
          path("M-10-10H10L-10 10H10", stroke(pal.white, 5)),
        )),
    ),
    vis(x, has("glasses"), { "data-part": "glasses" },
      g({},
        circ(-EYE.x, EYE.y, 52, { fill: pal.white, opacity: 0.12 }),
        circ(EYE.x, EYE.y, 52, { fill: pal.white, opacity: 0.12 }),
        g(stroke(pal.outline, 7),
          circ(-EYE.x, EYE.y, 52), circ(EYE.x, EYE.y, 52),
          path("M-6 -2Q0 -10 6 -2"), path("M-108 -6L-138 -18"), path("M108 -6L138 -18"),
        ),
        path(`M${-EYE.x - 34} -26A40 40 0 0 1 ${-EYE.x - 6} -42`, stroke(pal.white, 4, { opacity: 0.7 })),
        path(`M${EYE.x - 34} -26A40 40 0 0 1 ${EYE.x - 6} -42`, stroke(pal.white, 4, { opacity: 0.7 })),
      ),
    ),
  );
}

function shieldLayer(x: Ctx): El {
  const { pal, pose } = x;
  const has = (p: Prop) => pose.props.includes(p);
  return g({ "data-part": "shield_layer" },
    vis(x, has("shield"), { "data-part": "shield" },
      g({ transform: "translate(0 140) scale(0.76)" },
        circ(0, 0, 84, { fill: pal.tealDeep, opacity: 0.82 }),
        circ(0, 0, 84, { fill: "none", stroke: pal.outline, "stroke-width": 30 }),
        circ(0, 0, 84, { fill: "none", stroke: pal.halo, "stroke-width": 18 }),
        circ(0, 0, 84, { fill: "none", stroke: pal.teal, "stroke-width": 3, opacity: 0.9, transform: "scale(0.88)" }),
        path("M-60-48A78 78 0 0 1 10-82", stroke(pal.white, 4.5, { opacity: 0.8 })),
        g({ transform: "translate(0 6)" },
          path("M-15-8V-20A15 15 0 0 1 15-20V-8", stroke(pal.outline, 13)),
          path("M-15-8V-20A15 15 0 0 1 15-20V-8", stroke(pal.halo, 5)),
          el("rect", { x: -26, y: -10, width: 52, height: 40, rx: 9, fill: pal.gold, stroke: pal.outline, "stroke-width": 6 }),
          circ(0, 6, 5, { fill: pal.outline }), path("M0 8V18", stroke(pal.outline, 5)),
        ),
      ),
    ),
  );
}

function meteors(x: Ctx): El | null {
  if (!x.live) return null;
  const { pal, id } = x;
  const at: [number, number][] = [[-150, -170], [170, -120], [-196, 30], [90, -214]];
  return g({ "data-part": "meteors", "aria-hidden": "true" },
    ...at.map(([mx, my], i) => g({ transform: `translate(${mx} ${my})` },
      g({ "data-part": `meteor_${i + 1}`, class: "ms-meteor" },
        path("M0 0L96-72", { fill: "none", stroke: `url(#${id}-mt)`, "stroke-width": 9, "stroke-linecap": "round" }),
        circ(0, 0, 6.5, { fill: pal.white }),
      ),
    )),
  );
}

function defs(x: Ctx): El {
  const { pal, id } = x;
  return el("defs", {},
    el("clipPath", { id: `${id}-clip` }, circ(BODY.cx, BODY.cy, BODY.r - 1)),
    el("clipPath", { id: `${id}-eye-l` }, ell(-EYE.x, EYE.y, EYE.rx, EYE.ry)),
    el("clipPath", { id: `${id}-eye-r` }, ell(EYE.x, EYE.y, EYE.rx, EYE.ry)),
    el("radialGradient", { id: `${id}-hl`, cx: 0.45, cy: 0.42, r: 0.6 },
      el("stop", { offset: 0, "stop-color": pal.halo, "stop-opacity": 0.95 }),
      el("stop", { offset: 0.6, "stop-color": pal.halo, "stop-opacity": 0.55 }),
      el("stop", { offset: 1, "stop-color": pal.halo, "stop-opacity": 0 }),
    ),
    x.live ? el("linearGradient", { id: `${id}-mt`, x1: 0, y1: 1, x2: 1, y2: 0 },
      el("stop", { offset: 0, "stop-color": pal.white }),
      el("stop", { offset: 0.35, "stop-color": pal.gold, "stop-opacity": 0.8 }),
      el("stop", { offset: 1, "stop-color": pal.gold, "stop-opacity": 0 }),
    ) : null,
  );
}

export function buildMascot(poseId: PoseId, opts: { pal?: Pal; live?: boolean; id?: string } = {}): El {
  const pose = POSES[poseId];
  const x: Ctx = { pal: opts.pal ?? HEX, live: !!opts.live, id: opts.id ?? "cs", pose };
  const lean: T = { x: 0, y: pose.lift, r: pose.lean, s: 1 };
  const shadowScale = pose.lift < -20 ? 0.7 : pose.lift < -10 ? 0.86 : 1;
  const shadow = moved(x, { x: 0, y: 0, r: 0, s: shadowScale }, { "data-part": "shadow" },
    ell(0, 198, 132, 15, { fill: x.pal.ground, opacity: 0.5 }));
  // figure: lean pivots around the seat (0, 180): translate(0,180) rotate translate(0,-180) + lift
  const fig = g({ "data-part": "figure" },
    halo(x, "back"),
    props(x, "back"),
    feet(x, "stand"),
    g({ "data-part": "breathe", class: "ms-breathe" }, body(x), face(x)),
    feet(x, "sit"),
    shieldLayer(x),
    armsTubes(x),
    cup(x),
    hands(x),
    props(x, "front"),
    halo(x, "front"),
  );
  if (x.live) fig.s = { transform: `translate(0px, ${180 + pose.lift}px) rotate(${pose.lean}deg) translate(0px, -180px)`, transition: "transform 240ms var(--ease-out)" };
  else if (pose.lean || pose.lift) fig.a = { ...fig.a, transform: `translate(0 ${180 + pose.lift}) rotate(${pose.lean}) translate(0 -180)` };
  return el("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "-256 -256 512 512" },
    defs(x), meteors(x), shadow, fig,
  );
}

/** Header mark: head + halo only, static, chunkier line for 28–32px (PRD 03 §5.2 Logo). */
export function buildMark(opts: { pal?: Pal; id?: string } = {}): El {
  const pal = opts.pal ?? HEX, id = opts.id ?? "csm";
  const x: Ctx = { pal, live: false, id, pose: { ...POSES[1], eyes: "sleep", mouth: "content", brows: "calm" } };
  const svg = el("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "-186 -200 372 372" },
    defs(x), halo(x, "back"), g({}, body(x), face(x)), halo(x, "front"));
  const thick = (n: El) => {
    if (n.a && n.a["stroke-width"] !== undefined) n.a["stroke-width"] = f1(Number(n.a["stroke-width"]) * 1.8);
    n.c?.forEach(thick);
  };
  thick(svg);
  return svg;
}

// ---------- serialisation (static export) ----------
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
/** Minified static SVG: round caps/joins hoisted to the root, rig names and classes dropped, empty groups flattened. */
export function toSVG(n: El, extra: Record<string, string> = {}): string {
  const root = n.t === "svg";
  const attrs: Record<string, unknown> = { ...n.a, ...(root ? { ...extra, "stroke-linecap": "round", "stroke-linejoin": "round" } : {}) };
  for (const k of Object.keys(attrs)) {
    const v = attrs[k];
    if (v === undefined || v === "" || k.startsWith("data-") || k === "class") delete attrs[k];
    else if (!root && (k === "stroke-linecap" || k === "stroke-linejoin") && v === "round") delete attrs[k];
  }
  const kids = (n.c ?? []).map((c) => toSVG(c)).join("");
  if (n.t === "g" && !Object.keys(attrs).length) return kids;
  const a = Object.entries(attrs).map(([k, v]) => ` ${k}="${esc(String(v))}"`).join("");
  return kids ? `<${n.t}${a}>${kids}</${n.t}>` : `<${n.t}${a}/>`;
}
