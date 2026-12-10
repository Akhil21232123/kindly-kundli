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
  1: "Chill Shani, a cartoon Saturn sipping chai, looking at the Check button",
  2: "Chill Shani leaning in and listening",
  3: "Chill Shani in round glasses, reading your kundli scroll",
  4: "Chill Shani leaning back with raised eyebrows, going ooh",
  5: "Chill Shani smiling calmly with a hand on its heart",
  6: "Chill Shani holding its ring like a shield with a padlock, keeping your payment safe",
  7: "Chill Shani sipping chai and checking a tiny watch, waiting patiently",
  8: "Chill Shani raising its chai in a cheers, eyes closed happily",
  9: "Chill Shani with spilled chai, scratching its head apologetically",
  10: "Chill Shani holding out a hand, saying wait",
  11: "Chill Shani asleep on its own ring",
  12: "Chill Shani floating with an upside-down map, confused",
};

