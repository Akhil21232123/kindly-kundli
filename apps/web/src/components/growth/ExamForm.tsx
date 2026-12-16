"use client";
/** Exam-day planner form: pick the exam date and the city you'll be in; the page computes that day's windows. */
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Btn, Panel } from "@/components/film";
import { CityCombobox, type City } from "@/components/ds";
import "./growth.css";

export function ExamForm({ min, max, date, city }: { min: string; max: string; date: string | null; city: City | null }) {
  const router = useRouter();
  const [d, setD] = useState(date ?? "");
  const [c, setC] = useState<City | null>(city);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!d || d < min || d > max) return setErr("Pick an exam date within the next year.");
    if (!c) return setErr("Pick the city you'll be in from the list.");
    setErr(null);
    const sp = new URLSearchParams({ date: d, place: String(c.id), city: c.label.split(",")[0] });
    start(() => router.push(`/daily/exam?${sp}#result`));
  }
  return (
    <Panel as="form" className="ex-form" onSubmit={submit} noValidate>
      <div className="ds-field">
        <label htmlFor="ex-date" className="ds-field__label">Exam date</label>
        <div className="ds-control"><input id="ex-date" type="date" className="ds-input" min={min} max={max} value={d} onChange={(e) => setD(e.target.value)} required /></div>
      </div>
      <CityCombobox id="ex-city" label="City you'll be in" name="exam_city" placeholder="Start typing a city" value={c} onChange={setC} />
      {err && <p className="hf-error" role="alert">{err}</p>}
      <Btn type="submit" block glyph="→" busy={pending}>{pending ? "Working out the day…" : "Find my best time"}</Btn>
    </Panel>
  );
}
