"use client";
/** Nickname + birth date + birth city + optional time, in film style. Controlled by the parent. */
import { DateSegments } from "@/components/ds/DateSegments";
import { CityCombobox, type City } from "@/components/ds/CityCombobox";
import { BirthTime, CityTz } from "./BirthTime";

export type PersonState = { nick: string; dob: string; city: City | null; time: string; noTime?: boolean };
export const emptyPerson: PersonState = { nick: "", dob: "", city: null, time: "", noTime: false };
export function personError(p: PersonState, who: "you" | "them"): { field: string; msg: string } | null {
  if (!p.nick.trim()) return { field: "nick", msg: who === "you" ? "Add your full name." : "Add their full name." };
  if (!p.dob) return { field: "dob", msg: "Add the birth date." };
  if (!p.city) return { field: "place", msg: "Pick the birth city from the list." };
  if (!p.time && !p.noTime) return { field: "time", msg: "Add the birth time, or tick \"I don't know the exact time\"." };
  return null;
}
export const personBody = (p: PersonState) => ({ nick: p.nick.trim(), birth_date: p.dob, birth_time: p.time || null, place_id: p.city!.id, place_name: p.city!.label.split(",")[0] });

export function PersonFields({ p, set, who, err, idPrefix }: { p: PersonState; set: (p: PersonState) => void; who: "you" | "them"; err: { field?: string; msg: string } | null; idPrefix: string }) {
  return (
    <>
      <div className="f-field">
        <label className="f-cap" htmlFor={`${idPrefix}-nick`}>{who === "you" ? "Your full name" : "Their full name"}</label>
        <input id={`${idPrefix}-nick`} className="f-input" value={p.nick} maxLength={60} autoComplete={who === "you" ? "name" : "off"} placeholder={who === "you" ? "e.g. Kabir Rao" : "e.g. Riya Sharma"} onChange={(e) => set({ ...p, nick: e.target.value })} aria-invalid={err?.field === "nick"} />
        {err?.field === "nick" && <p className="f-field__msg" role="alert">{err.msg}</p>}
      </div>
      <DateSegments value={p.dob} onChange={(dob) => set({ ...p, dob })} mode={who === "you" ? "self" : "other"} name={idPrefix} label={who === "you" ? "Your birth date" : "Their birth date"} error={err?.field === "dob" ? err.msg : undefined} />
      <CityCombobox value={p.city} onChange={(city) => set({ ...p, city })} id={`${idPrefix}-city`} label={who === "you" ? "Your birth city" : "Their birth city"} error={err?.field === "place" ? err.msg : undefined} />
      <CityTz cityId={p.city?.id} dob={p.dob} />
      <BirthTime idPrefix={idPrefix} value={p.time} unknown={!!p.noTime} label={who === "you" ? "Your birth time" : "Their birth time"}
        error={err?.field === "time" ? err.msg : undefined} onChange={(time, noTime) => set({ ...p, time, noTime })} />
      <button type="button" className="f-reset" onClick={() => set({ ...emptyPerson })}>Clear these details</button>
    </>
  );
}

export const RELS: [string, string][] = [["crush", "Crush"], ["partner", "Partner"], ["ex", "Ex"], ["bestie", "Bestie"], ["roommate", "Roommate"], ["cofounder", "Co-founder"]];
export function RelPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="rel" role="radiogroup" aria-label="Who are they to you?" onKeyDown={(e) => {
      // radio-group keys: arrows move and select, one tab stop for the whole group
      const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const i = (Math.max(0, RELS.findIndex(([v]) => v === value)) + d + RELS.length) % RELS.length;
      onChange(RELS[i][0]);
      (e.currentTarget.children[i] as HTMLElement | undefined)?.focus();
    }}>
      {RELS.map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} tabIndex={value === v ? 0 : -1} className="rel-o" onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}
