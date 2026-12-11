/** Pose names + accessible labels (PRD 03 §5.3). Tiny, so the static <img> path never loads the geometry. */
export type PoseId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export const POSE_IDS: PoseId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const POSE_BY_NAME = {
  hero: 1, listening: 2, reading: 3, reveal: 4, confident: 5, guardian: 6,
  pending: 7, success: 8, error: 9, wait: 10, sleep: 11, lost: 12,
} as const;
export type PoseName = keyof typeof POSE_BY_NAME;
export const POSE_FILE = {
  1: "hero", 2: "listen", 3: "reading", 4: "reveal", 5: "confident", 6: "guardian",
  7: "pending", 8: "success", 9: "error", 10: "wait", 11: "sleep", 12: "404",
} as const;

export const POSE_LABEL: Record<PoseId, string> = {
  1: "Chill Shani, a lime cartoon Saturn with a pink ring, sipping chai from a clay cup",
  2: "Chill Shani with raised eyebrows, listening",
  3: "Chill Shani squinting, judging your kundli",
  4: "Chill Shani wide-eyed with an open mouth, shocked",
  5: "Chill Shani smirking with one eyebrow raised, ready to roast",
  6: "Chill Shani holding a green padlock, keeping your payment safe",
  7: "Chill Shani sipping chai with half-closed eyes, waiting patiently",
  8: "Chill Shani grinning with eyes shut, raising its chai in a cheers",
  9: "Chill Shani worried and sweating next to a spilled cup of chai",
  10: "Chill Shani with raised eyebrows, saying wait",
  11: "Chill Shani asleep, with floating Zs",
  12: "Chill Shani confused, with a question mark",
};

