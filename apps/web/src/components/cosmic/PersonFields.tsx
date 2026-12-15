"use client";
/** Nickname + birth date + birth city + optional time, in film style. Controlled by the parent. */
import { DateSegments } from "@/components/ds/DateSegments";
import { CityCombobox, type City } from "@/components/ds/CityCombobox";

export type PersonState = { nick: string; dob: string; city: City | null; time: string };
export const emptyPerson: PersonState = { nick: "", dob: "", city: null, time: "" };
export function personError(p: PersonState, who: "you" | "them"): { field: string; msg: string } | null {
  if (!p.nick.trim()) return { field: "nick", msg: who === "you" ? "Add a nickname (no full names needed)." : "Add a nickname for them." };
  if (!p.dob) return { field: "dob", msg: "Add the birth date." };
  if (!p.city) return { field: "place", msg: "Pick the birth city from the list." };
  return null;
}
export const personBody = (p: PersonState) => ({ nick: p.nick.trim(), birth_date: p.dob, birth_time: p.time || null, place_id: p.city!.id, place_name: p.city!.label.split(",")[0] });

export function PersonFields({ p, set, who, err, idPrefix }: { p: PersonState; set: (p: PersonState) => void; who: "you" | "them"; err: { field?: string; msg: string } | null; idPrefix: string }) {
  return (
    <>
      <div className="f-field">
        <label className="f-cap" htmlFor={`${idPrefix}-nick`}>{who === "you" ? "Your nickname" : "Their nickname"}</label>
        <input id={`${idPrefix}-nick`} className="f-input" value={p.nick} maxLength={24} placeholder={who === "you" ? "e.g. Kabir" : "e.g. Riya"} onChange={(e) => set({ ...p, nick: e.target.value })} aria-invalid={err?.field === "nick"} />
        {err?.field === "nick" && <p className="f-field__msg" role="alert">{err.msg}</p>}
      </div>
      <DateSegments value={p.dob} onChange={(dob) => set({ ...p, dob })} mode={who === "you" ? "self" : "other"} name={idPrefix} label={who === "you" ? "Your birth date" : "Their birth date"} error={err?.field === "dob" ? err.msg : undefined} />
      <CityCombobox value={p.city} onChange={(city) => set({ ...p, city })} id={`${idPrefix}-city`} label={who === "you" ? "Your birth city" : "Their birth city"} error={err?.field === "place" ? err.msg : undefined} />
      <div className="f-field">
        <label className="f-cap" htmlFor={`${idPrefix}-time`}>Birth time · optional</label>
        <input id={`${idPrefix}-time`} type="time" className="f-input" value={p.time} onChange={(e) => set({ ...p, time: e.target.value })} />
      </div>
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
