/**
 * "Chill Shani", sticker edition: a lime planet with a hot-pink ring, thick ink outlines, flat fills, a bone
 * die-cut edge and a clay kulhad of chai. Hand-made wobble on the body outline; no gradients, glows or shading.
 * Pure data (no React, no imports at runtime) so `node scripts/gen-mascot.mjs` can export the static SVGs and the
 * live runtime renders the same tree.
 *
 * Artboard 512 × 512, origin centre (viewBox -256 -256 512 512), transparent background.
 * Rig parts used by MascotLive: pupil_l/pupil_r (translate), lid_l/lid_r (lidT), cup_wrap + hands (sip),
 * meteor_1..4 (shooting stars), breathe (CSS idle).
 *
 * Six faces cover the 12 pose slots: chill (1,2,7,10), judging (3), shocked (4,9), roasting (5),
 * guardian (6), celebrating (8), sleeping (11), lost (12).
 */

import type { PoseId } from "./meta";

export type Pal = {
  ink: string; bone: string; body: string; band: string; ring: string; ringBand: string; cheek: string;
  clay: string; clayDark: string; chai: string; mint: string; sweat: string;
};
export const HEX: Pal = {
  ink: "#0B0B0F", bone: "#F2F0E9", body: "#C6F432", band: "#A3D11A", ring: "#FF4FA0", ringBand: "#E0347F",
  cheek: "#FF4FA0", clay: "#D9683A", clayDark: "#9E4424", chai: "#7A3E22", mint: "#3DDC97", sweat: "#7AB8FF",
};
/** Live mode uses the same literal colours: the sticker is a brand asset, not themeable. */
export const VARS: Pal = HEX;

/** Element node: tag, attributes, children. `s` = CSS style (live mode). */
export type El = { t: string; a?: Record<string, string | number | undefined>; s?: Record<string, string>; c?: El[] };

type Eyes = "open" | "happy" | "closed";
type Brows = "none" | "up" | "flat" | "judge" | "worried" | "skeptic";
type Mouth = "smile" | "o" | "small" | "flat" | "smirk" | "grin" | "wobble" | "sleep" | "squiggle";
type Cup = "held" | "raised" | "spilled" | "none";
type Prop = "steam" | "sweat" | "zzz" | "question" | "sparkles" | "lock" | "sparkle";

export type PoseCfg = {
  eyes: Eyes; lids: number; lidTilt: number; brows: Brows; mouth: Mouth; cup: Cup; props: Prop[];
  /** ring tilt in degrees */
  ring: number;
  /** body bob in px (negative = up) */
  lift: number;
  /** default gaze (-1..1) when there is no live target */
  gaze: [number, number];
  /** live gaze: "target" = gazeAt/pointer, "user" = straight out, "fixed" = cfg.gaze */
  look: "target" | "user" | "fixed";
  cupHeld: boolean;
};

const chill = (o: Partial<PoseCfg>): PoseCfg => ({
  eyes: "open", lids: 0.42, lidTilt: 0, brows: "none", mouth: "smile", cup: "held", props: ["steam"], ring: -14,
  lift: 0, gaze: [0.35, 0.7], look: "target", cupHeld: true, ...o,
});

export const POSES: Record<PoseId, PoseCfg> = {
  1: chill({}),
  2: chill({ lids: 0.12, brows: "up", mouth: "small", gaze: [0.5, 0.4] }),
  3: chill({ lids: 0.55, lidTilt: 6, brows: "judge", mouth: "flat", cup: "none", cupHeld: false, props: [], gaze: [0.6, 0.6], look: "fixed" }),
  4: chill({ lids: 0, brows: "up", mouth: "o", cup: "held", props: ["sweat"], gaze: [0, 0.15], look: "user", lift: -6 }),
  5: chill({ lids: 0.38, lidTilt: -4, brows: "skeptic", mouth: "smirk", props: ["steam", "sparkle"], gaze: [0.45, 0.5] }),
  6: chill({ lids: 0.3, brows: "flat", mouth: "smile", cup: "none", cupHeld: false, props: ["lock"], gaze: [0, 0.1], look: "user" }),
  7: chill({ lids: 0.6, lidTilt: 4, mouth: "flat", gaze: [0, 0.1], look: "user" }),
  8: chill({ eyes: "happy", lids: 0, brows: "up", mouth: "grin", cup: "raised", props: ["sparkles"], gaze: [0, -1], look: "fixed", lift: -14, ring: -20 }),
  9: chill({ lids: 0.1, lidTilt: 8, brows: "worried", mouth: "wobble", cup: "spilled", cupHeld: false, props: ["sweat"], gaze: [0, 0.1], look: "user" }),
  10: chill({ lids: 0.05, brows: "up", mouth: "flat", gaze: [0, 0.1], look: "user" }),
  11: chill({ eyes: "closed", lids: 1, mouth: "sleep", cup: "none", cupHeld: false, props: ["zzz"], gaze: [0, 0], look: "fixed", ring: -24 }),
  12: chill({ lids: 0.08, brows: "skeptic", mouth: "squiggle", cup: "none", cupHeld: false, props: ["question"], gaze: [0.3, 0.5], lift: -8, ring: -6 }),
};

// ---------- geometry ----------
const BODY = { cx: 0, cy: 6, r: 128 };
const EYE = { x: 44, y: -14, rx: 23, ry: 27 };
/** Max pupil travel in artboard units. */
export const PUPIL_TRAVEL = 9;
const OUT = 7;        // ink outline
const EDGE = 15;      // die-cut bone edge beyond the ink
const RING = { cy: 44, rxO: 222, ryO: 56, rxI: 172, ryI: 30 };

const f1 = (n: number) => String(Math.round(n * 10) / 10);
const el = (t: string, a: El["a"] = {}, ...c: (El | null | false | undefined)[]): El =>
  ({ t, a, c: c.filter(Boolean) as El[] });
const g = (a: El["a"], ...c: (El | null | false | undefined)[]) => el("g", a, ...c);
const path = (d: string, a: El["a"] = {}) => el("path", { d, ...a });
const ink = (w = OUT) => ({ fill: "none", stroke: HEX.ink, "stroke-width": w });

/** Hand-made circle: a few low-frequency radius wobbles, smoothed with Catmull-Rom → cubic Béziers. */
function wobblyCircle(cx: number, cy: number, r: number, amp = 1): string {
  const n = 28, pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + amp * (0.011 * Math.sin(3 * a + 0.7) + 0.007 * Math.sin(5 * a + 2.1) + 0.004 * Math.sin(9 * a));
    pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]);
  }
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d + "Z";
}
const BODY_D = wobblyCircle(BODY.cx, BODY.cy, BODY.r);
const BODY_EDGE_D = wobblyCircle(BODY.cx, BODY.cy, BODY.r + OUT / 2 + EDGE, 0.6);

type Ctx = { pal: Pal; id: string; live: boolean; pose: PoseCfg; ringScale?: number };

function defs(x: Ctx): El {
  const { id } = x;
  const eyeClip = (side: -1 | 1) => el("clipPath", { id: `${id}-eye${side < 0 ? "l" : "r"}` },
    el("ellipse", { cx: side * EYE.x, cy: EYE.y, rx: EYE.rx, ry: EYE.ry }));
  return el("defs", {},
    el("clipPath", { id: `${id}-body` }, path(BODY_D)),
    // ring halves, in the ring's own (rotated) frame
    el("clipPath", { id: `${id}-back` }, el("rect", { x: -300, y: -300, width: 600, height: 300 + RING.cy })),
    el("clipPath", { id: `${id}-front` }, el("rect", { x: -300, y: RING.cy, width: 600, height: 300 })),
    eyeClip(-1), eyeClip(1),
  );
}

/** Ring as an even-odd band. `half` = back (behind the body) or front. */
function ring(x: Ctx, half: "back" | "front" | "all", edge = false): El {
  const { pal, id, pose } = x;
  const o = { rx: RING.rxO + (edge ? EDGE + OUT / 2 : 0), ry: RING.ryO + (edge ? EDGE + OUT / 2 : 0) };
  const i = { rx: RING.rxI - (edge ? EDGE + OUT / 2 : 0), ry: Math.max(4, RING.ryI - (edge ? EDGE + OUT / 2 : 0)) };
  const ell = (rx: number, ry: number) =>
    `M${-rx} ${RING.cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
  const band = `${ell(o.rx, o.ry)}${ell(i.rx, i.ry)}`;
  const clip = half === "all" ? undefined : `url(#${id}-${half})`;
  const kids: El[] = edge
    ? [path(band, { fill: pal.bone, "fill-rule": "evenodd" })]
    : [
      path(band, { fill: pal.ring, "fill-rule": "evenodd" }),
      // one flat inner stripe so the ring reads as a ring, not a disc
      path(`M${-(RING.rxO + RING.rxI) / 2} ${RING.cy}a${(RING.rxO + RING.rxI) / 2} ${(RING.ryO + RING.ryI) / 2} 0 1 0 ${RING.rxO + RING.rxI} 0a${(RING.rxO + RING.rxI) / 2} ${(RING.ryO + RING.ryI) / 2} 0 1 0 ${-(RING.rxO + RING.rxI)} 0`,
        { fill: "none", stroke: pal.ringBand, "stroke-width": 7 }),
      path(ell(o.rx, o.ry), ink()),
      path(ell(i.rx, i.ry), ink()),
    ];
  const sx = x.ringScale ?? 1;
  return g({ transform: `rotate(${pose.ring} 0 ${RING.cy})${sx !== 1 ? ` translate(0 ${RING.cy}) scale(${sx} 1) translate(0 ${-RING.cy})` : ""}` }, g({ "clip-path": clip }, ...kids));
}

function body(x: Ctx): El {
  const { pal, id } = x;
  return g({},
    path(BODY_D, { fill: pal.body }),
    g({ "clip-path": `url(#${id}-body)` },
      // two flat bands, hand-drawn curves
      path("M-140 -66C-80 -84 -20 -62 30 -74S110 -92 140 -78L140 -52C100 -64 60 -44 20 -50S-80 -62 -140 -40Z", { fill: pal.band }),
      path("M-140 74C-90 58 -30 84 30 70S110 54 140 66L140 92C96 82 60 102 10 96S-90 80 -140 98Z", { fill: pal.band }),
    ),
    path(BODY_D, ink()),
  );
}

/** Lid transform: closed 0 (open) .. 1 (shut). Shared with the runtime's blink. */
export function lidT(side: -1 | 1, closed: number, tilt: number) {
  const ex = side * EYE.x, ey = EYE.y, y = -EYE.ry - 5 + closed * (EYE.ry * 2 + 5), r = side * tilt;
  return {
    css: `translate(${ex}px, ${ey}px) rotate(${r}deg) translate(0px, ${f1(y)}px)`,
    attr: `translate(${ex} ${ey})${r ? ` rotate(${r})` : ""}${y ? ` translate(0 ${f1(y)})` : ""}`,
  };
}

function eye(x: Ctx, side: -1 | 1): El {
  const { pal, id, pose, live } = x;
  const ex = side * EYE.x, ey = EYE.y;
  if (pose.eyes === "happy")
    return path(`M${ex - 19} ${ey + 6}Q${ex} ${ey - 20} ${ex + 19} ${ey + 6}`, ink(8));
  if (pose.eyes === "closed")
    return path(`M${ex - 19} ${ey}Q${ex} ${ey + 15} ${ex + 19} ${ey}`, ink(8));
  const [gx, gy] = pose.gaze;
  const pupil = g({ "data-part": side < 0 ? "pupil_l" : "pupil_r", transform: live ? undefined : `translate(${f1(gx * PUPIL_TRAVEL)} ${f1(gy * PUPIL_TRAVEL)})` },
    el("circle", { cx: ex, cy: ey + 2, r: 11.5, fill: pal.ink }),
    el("circle", { cx: ex - 4, cy: ey - 3, r: 3.6, fill: pal.bone }),
  );
  const lid = g({ "data-part": side < 0 ? "lid_l" : "lid_r", transform: live ? undefined : lidT(side, pose.lids, pose.lidTilt).attr,
    ...(live ? {} : {}) },
    el("rect", { x: -40, y: -70, width: 80, height: 70, fill: pal.body }),
    path("M-40 0H40", ink(7)),
  );
  if (live) lid.s = { transform: lidT(side, pose.lids, pose.lidTilt).css };
  return g({},
    el("ellipse", { cx: ex, cy: ey, rx: EYE.rx, ry: EYE.ry, fill: pal.bone }),
    g({ "clip-path": `url(#${id}-eye${side < 0 ? "l" : "r"})` }, pupil, lid),
    el("ellipse", { cx: ex, cy: ey, rx: EYE.rx, ry: EYE.ry, ...ink(6) }),
  );
}

function brows(x: Ctx): El | null {
  const b = x.pose.brows, y = EYE.y - EYE.ry - 14;
  const L = (d: string) => path(d, ink(8));
  switch (b) {
    case "up": return g({}, L(`M-62 ${y - 4}Q-44 ${y - 16} -26 ${y - 6}`), L(`M26 ${y - 6}Q44 ${y - 16} 62 ${y - 4}`));
    case "flat": return g({}, L(`M-60 ${y}H-28`), L(`M28 ${y}H60`));
    case "judge": return g({}, L(`M-62 ${y + 2}L-26 ${y + 8}`), L(`M26 ${y + 8}L62 ${y + 2}`));
    case "worried": return g({}, L(`M-62 ${y + 6}L-28 ${y - 4}`), L(`M28 ${y - 4}L62 ${y + 6}`));
    case "skeptic": return g({}, L(`M-62 ${y + 4}H-28`), L(`M26 ${y - 4}Q44 ${y - 18} 62 ${y - 10}`));
    default: return null;
  }
}

function mouth(x: Ctx): El {
  const { pal } = x, y = 34;
  switch (x.pose.mouth) {
    case "smile": return path(`M-16 ${y}Q0 ${y + 14} 16 ${y}`, ink(7));
    case "small": return el("ellipse", { cx: 0, cy: y + 4, rx: 6, ry: 7, fill: pal.ink });
    case "o": return el("ellipse", { cx: 0, cy: y + 6, rx: 11, ry: 14, fill: pal.ink });
    case "flat": return path(`M-12 ${y + 4}H12`, ink(7));
    case "smirk": return path(`M-14 ${y + 6}Q4 ${y + 10} 20 ${y - 4}`, ink(7));
    case "grin": return g({},
      path(`M-26 ${y - 2}H26Q24 ${y + 28} 0 ${y + 28}Q-24 ${y + 28} -26 ${y - 2}Z`, { fill: pal.ink }),
      path(`M-12 ${y + 20}Q0 ${y + 12} 12 ${y + 20}Q8 ${y + 27} 0 ${y + 27}Q-8 ${y + 27} -12 ${y + 20}Z`, { fill: pal.ring }),
      path(`M-26 ${y - 2}H26Q24 ${y + 28} 0 ${y + 28}Q-24 ${y + 28} -26 ${y - 2}Z`, ink(6)));
    case "wobble": return path(`M-18 ${y + 6}q4.5 -6 9 0t9 0t9 0t9 0`, ink(6));
    case "sleep": return el("ellipse", { cx: 4, cy: y + 4, rx: 5, ry: 4, fill: pal.ink });
    case "squiggle": return path(`M-16 ${y + 2}C-8 ${y - 6} -4 ${y + 12} 4 ${y + 4}S14 ${y - 2} 18 ${y + 6}`, ink(6));
  }
}

function face(x: Ctx): El {
  const { pal } = x;
  return g({},
    el("ellipse", { cx: -74, cy: 24, rx: 15, ry: 8, fill: pal.cheek }),
    el("ellipse", { cx: 74, cy: 24, rx: 15, ry: 8, fill: pal.cheek }),
    eye(x, -1), eye(x, 1), brows(x), mouth(x),
  );
}

/** Clay kulhad, local origin = bottom centre of the cup. */
function kulhad(pal: Pal): El[] {
  return [
    path("M-31 -52L31 -52L24 0Q0 6 -24 0Z", { fill: pal.clay }),
    path("M-28 -30Q0 -24 28 -30L26 -22Q0 -16 -26 -22Z", { fill: pal.clayDark }),
    el("ellipse", { cx: 0, cy: -52, rx: 31, ry: 8, fill: pal.chai }),
    path("M-31 -52L31 -52L24 0Q0 6 -24 0Z", ink(6)),
    el("ellipse", { cx: 0, cy: -52, rx: 31, ry: 8, ...ink(6) }),
  ];
}
const hand = (pal: Pal, cx: number, cy: number) =>
  el("circle", { cx, cy, r: 17, fill: pal.body, stroke: pal.ink, "stroke-width": 6 });

function cupLayer(x: Ctx): El | null {
  const { pal, pose } = x;
  const steam = pose.props.includes("steam") && pose.cup === "held";
  const steamEls = steam ? g({ "data-part": "steam" },
    ...[-12, 0, 12].map((dx, i) => path(`M${dx} -64q-6 -7 0 -13t0 -13`, { ...ink(5), stroke: pal.bone, class: `ms-steam ms-steam-${i + 1}` }))) : null;
  if (pose.cup === "held") {
    return g({},
      g({ "data-part": "cup_wrap", transform: "translate(0 150)" }, ...kulhad(pal), steamEls),
      g({ "data-part": "hands" }, hand(pal, -36, 124), hand(pal, 36, 124)),
    );
  }
  if (pose.cup === "raised") {
    return g({},
      g({ "data-part": "cup_wrap", transform: "translate(158 -36) rotate(14)" }, ...kulhad(pal)),
      g({ "data-part": "hands" }, hand(pal, 150, -48), hand(pal, -126, 92)),
    );
  }
  if (pose.cup === "spilled") {
    return g({},
      path("M-196 176Q-166 164 -122 170T-70 174Q-98 188 -150 186T-196 176Z", { fill: pal.clay, stroke: pal.bone, "stroke-width": 5 }),
      g({ "data-part": "cup_wrap", transform: "translate(-128 168) rotate(-100)" }, ...kulhad(pal)),
      g({ "data-part": "hands" }, hand(pal, -112, 98), hand(pal, 112, 98)),
    );
  }
  // no cup: hands resting on the ring
  return g({ "data-part": "hands" }, hand(pal, -108, 96), hand(pal, 108, 96));
}

const star4 = (cx: number, cy: number, r: number, fill: string) =>
  path(`M${cx} ${cy - r}Q${cx + r * 0.18} ${cy - r * 0.18} ${cx + r} ${cy}Q${cx + r * 0.18} ${cy + r * 0.18} ${cx} ${cy + r}Q${cx - r * 0.18} ${cy + r * 0.18} ${cx - r} ${cy}Q${cx - r * 0.18} ${cy - r * 0.18} ${cx} ${cy - r}Z`,
    { fill, stroke: HEX.ink, "stroke-width": 4 });

function props(x: Ctx): El {
  const { pal, pose } = x, p = pose.props;
  return g({},
    p.includes("sweat") && path("M118 -96Q104 -74 108 -64A13 13 0 0 0 132 -64Q134 -76 118 -96Z", { fill: pal.sweat, stroke: pal.ink, "stroke-width": 5 }),
    p.includes("zzz") && g({},
      ...[[112, -112, 22], [150, -150, 28], [196, -194, 34]].map(([zx, zy, s], i) =>
        path(`M${zx} ${zy}h${s}l${-s} ${s}h${s}`, { ...ink(6), stroke: pal.bone, class: `ms-z ms-z-${i + 1}` }))),
    p.includes("question") && g({},
      path("M150 -150q0 -30 30 -30t30 28q0 18 -22 26q-8 4 -8 16", { ...ink(9), stroke: pal.bone }),
      el("circle", { cx: 180, cy: -84, r: 6.5, fill: pal.bone })),
    p.includes("sparkles") && g({}, star4(-176, -112, 22, pal.ring), star4(-140, -176, 14, pal.bone), star4(186, -150, 16, pal.bone), star4(-200, 20, 12, pal.body)),
    p.includes("sparkle") && star4(160, -120, 18, pal.ring),
    p.includes("lock") && g({ transform: "translate(0 132)" },
      path("M-18 -34v-12a18 18 0 0 1 36 0v12", { ...ink(8) }),
      el("rect", { x: -34, y: -36, width: 68, height: 54, rx: 10, fill: pal.mint, stroke: pal.ink, "stroke-width": 6 }),
      el("circle", { cx: 0, cy: -14, r: 6, fill: pal.ink }),
      path("M0 -12v12", ink(6))),
  );
}

function meteors(x: Ctx): El | null {
  if (!x.live) return null;
  const { pal } = x;
  const spots: [number, number][] = [[-150, -190], [120, -210], [-210, -60], [190, -90]];
  return g({}, ...spots.map(([mx, my], i) => g({ "data-part": `meteor_${i + 1}`, class: "ms-meteor" },
    path(`M${mx} ${my}l46 -34`, { ...ink(6), stroke: pal.bone, opacity: 0.85 }),
    star4(mx, my, 10, pal.ring))));
}

/** Bone die-cut edge behind everything (body + ring + the held cup). */
function edge(x: Ctx): El {
  const { pal, pose } = x;
  const cupEdge = pose.cup === "held" ? path("M-50 92H50L44 156Q0 172 -44 156Z", { fill: pal.bone, stroke: pal.bone, "stroke-width": 24, "stroke-linejoin": "round" }) : null;
  return g({}, ring(x, "all", true), path(BODY_EDGE_D, { fill: pal.bone }), cupEdge);
}

export function buildMascot(poseId: PoseId, opts: { pal?: Pal; live?: boolean; id?: string } = {}): El {
  const pose = POSES[poseId];
  const x: Ctx = { pal: opts.pal ?? HEX, live: !!opts.live, id: opts.id ?? "cs", pose };
  const fig = g({ "data-part": "figure", transform: pose.lift ? `translate(0 ${pose.lift})` : undefined },
    edge(x),
    ring(x, "back"),
    g({ "data-part": "breathe", class: "ms-breathe" }, body(x), face(x)),
    ring(x, "front"),
    cupLayer(x),
    props(x),
  );
  return el("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "-256 -256 512 512" }, defs(x), meteors(x), fig);
}

/** Header/favicon mark: planet + ring + sleepy-chill face, chunkier lines for 24–32px. */
export function buildMark(opts: { pal?: Pal; id?: string } = {}): El {
  const pal = opts.pal ?? HEX, id = opts.id ?? "csm";
  const pose: PoseCfg = { ...POSES[1], eyes: "closed", mouth: "smile", brows: "none", cup: "none", props: [] };
  const x: Ctx = { pal, live: false, id, pose, ringScale: 0.74 };
  const svg = el("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "-186 -170 372 372" },
    defs(x), ring(x, "all", true), path(BODY_EDGE_D, { fill: pal.bone }), ring(x, "back"), body(x), face(x), ring(x, "front"));
  const thick = (n: El) => {
    if (n.a && n.a["stroke-width"] !== undefined && n.a.stroke === pal.ink) n.a["stroke-width"] = f1(Number(n.a["stroke-width"]) * 1.5);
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
