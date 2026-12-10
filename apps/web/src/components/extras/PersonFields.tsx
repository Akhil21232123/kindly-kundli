"use client";
/**
 * One person's birth details with the DS inputs used by the main check: nickname · DateSegments · TimeInput
 * (collapsed "Add birth time") · CityCombobox. Nicknames only; nothing here is stored client-side.
 */
import { CityCombobox, DateSegments, TextInput, TimeInput, type City } from "@/components/ds";

export type Person = { nick: string; dob: string; time: string | null; city: City | null };
export type PersonErrors = Partial<Record<keyof Person, string>>;
export const emptyPerson = (): Person => ({ nick: "", dob: "", time: null, city: null });

export function personErrors(p: Person): PersonErrors {
  const e: PersonErrors = {};
  if (!p.nick.trim()) e.nick = "Add a name or nickname (1–24 characters).";
  if (!p.dob) e.dob = "Enter the full date: DD / MM / YYYY.";
  if (!p.city) e.city = "Pick a city from the list so we get the coordinates right.";
  return e;
}
export const personOk = (p: Person) => Object.keys(personErrors(p)).length === 0;
export const toBody = (p: Person) => ({ nick: p.nick.trim(), birth_date: p.dob, birth_time: p.time, place_id: p.city!.id });

export function PersonFields({ p, set, mode, idPrefix, nickLabel = "Your name or nickname", nickPh = "e.g. Riya", errors = {}, dobLabel }: {
  p: Person; set: (p: Person) => void; mode: "self" | "other"; idPrefix: string;
  nickLabel?: string; nickPh?: string; errors?: PersonErrors; dobLabel?: string;
}) {
  return (
    <div className="space-y-4">
      <TextInput id={`${idPrefix}-nick`} label={nickLabel} placeholder={nickPh} maxLength={24} value={p.nick}
        autoComplete={mode === "self" ? "nickname" : "off"} autoCapitalize="words" enterKeyHint="next"
        valid={p.nick.trim().length > 0} error={errors.nick}
        onChange={(e) => set({ ...p, nick: e.target.value })} />
      <DateSegments id={`${idPrefix}-dob`} name={idPrefix} mode={mode} value={p.dob} error={errors.dob}
        label={dobLabel ?? (mode === "self" ? "Your date of birth" : "Their date of birth")}
        onChange={(dob) => set({ ...p, dob })} />
      <TimeInput id={`${idPrefix}-time`} value={p.time} onChange={(time) => set({ ...p, time })} />
      <CityCombobox id={`${idPrefix}-city`} name={`${idPrefix}_city`} value={p.city} error={errors.city}
        onChange={(city) => set({ ...p, city })} />
    </div>
  );
}
