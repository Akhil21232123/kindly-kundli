import type { IconName } from "@/components/ds";
import type { ChipId } from "@/lib/features/decodeCopy";

/** Line icons for the Kalesh Decoder chips (lib copy carries emoji; we never render them as icons). */
export const CHIP_ICON: Record<ChipId, IconName> = { ignoring: "clock", food: "flame", distant: "moon", jealous: "flag", ex: "ex", plans: "pin" };
