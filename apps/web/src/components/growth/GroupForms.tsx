"use client";
/** Friend group chart: create a group, join one (one sky per phone), open an individual match, leave. */
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Btn, Caption, Panel } from "@/components/film";
import { TextInput } from "@/components/ds";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { emptyPerson, PersonFields, personBody, personError, type PersonState } from "@/components/cosmic/PersonFields";
import { postJSON } from "@/lib/net";
import { toast } from "@/components/ds";
import "./growth.css";

type Sky = { id: string; nick: string; rashi: string };

/** The "whose sky" part both forms share: tap one of this phone's skies, or type details. */
function SkyPick({ skies, pick, setPick, p, setP, err }: { skies: Sky[]; pick: string | null; setPick: (s: string | null) => void; p: PersonState; setP: (p: PersonState) => void; err: { field?: string; msg: string } | null }) {
  return (
    <>
      {skies.length > 0 && (
        <div className="ps-list" style={{ padding: 0 }} role="radiogroup" aria-label="Your sky">
          {skies.map((k) => (
            <button key={k.id} type="button" role="radio" aria-checked={pick === k.id} className="ps-row" data-on={pick === k.id || undefined} onClick={() => setPick(pick === k.id ? null : k.id)}>
              <b>{pick === k.id ? "✓ " : ""}I&apos;m {k.nick}</b><span>{k.rashi}</span>
            </button>
          ))}
          {!pick && <p className="f-cap" style={{ marginTop: 12 }}>Or enter your details:</p>}
        </div>
      )}
      {!pick && <PersonFields p={p} set={setP} who="you" err={err} idPrefix="gp" />}
    </>
  );
}

export function GroupCreate({ skies, initial }: { skies: Sky[]; initial: string | null }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pick, setPick] = useState<string | null>(initial ?? (skies.length === 1 ? skies[0].id : null));
  const [p, setP] = useState<PersonState>(emptyPerson);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setErr({ field: "name", msg: "Add a group name." });
    if (!pick) { const pe = personError(p, "you"); if (pe) return setErr(pe); }
    setBusy(true); setErr(null);
    const r = await postJSON<{ id: string }>("/api/group", { name: name.trim(), ...(pick ? { sky: pick } : { me: personBody(p) }) });
    if (!r.ok) { setBusy(false); return setErr({ msg: r.error, field: typeof r.data.field === "string" ? r.data.field : undefined }); }
    router.push(`/group/${r.data.id}`);
  }
  return (
    <Panel as="form" className="hf-form" onSubmit={submit} noValidate>
      <TextInput id="gp-name" label="Group name" value={name} onChange={(e) => setName(e.target.value)} maxLength={32} placeholder="Hostel B wing, the trip gang…"
        error={err?.field === "name" ? err.msg : undefined} />
      <SkyPick skies={skies} pick={pick} setPick={setPick} p={p} setP={setP} err={err} />
      {err && err.field !== "name" && !["nick", "dob", "time", "place"].includes(err.field ?? "") && <p className="hf-error" role="alert">{err.msg}</p>}
      <Btn type="submit" block glyph="→" busy={busy}>Make the group</Btn>
      {busy && <CosmicLoader kind="page" label="Setting up your group" />}
      <Caption className="hf-notice">Free · nicknames only · birth details auto-delete in 30 days</Caption>
    </Panel>
  );
}

export function GroupJoin({ id, name, skies }: { id: string; name: string; skies: Sky[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [p, setP] = useState<PersonState>(emptyPerson);
  const [err, setErr] = useState<{ field?: string; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!pick) { const pe = personError(p, "you"); if (pe) return setErr(pe); }
    setBusy(true); setErr(null);
    const r = await postJSON(`/api/group/${id}`, { action: "join", ...(pick ? { sky: pick } : { me: personBody(p) }) });
    if (!r.ok) { setBusy(false); return setErr({ msg: r.error, field: typeof r.data.field === "string" ? r.data.field : undefined }); }
    setBusy(false); setOpen(false);
    router.refresh();
  }
  if (!open) return <Btn block glyph="+" onClick={() => setOpen(true)}>Add my sky to {name}</Btn>;
  return (
    <Panel as="form" className="hf-form" onSubmit={submit} noValidate>
      <div className="hf-top"><Caption tone="bright">Your birth sky</Caption><button type="button" className="f-cap" onClick={() => setOpen(false)}>Close ×</button></div>
      <SkyPick skies={skies} pick={pick} setPick={setPick} p={p} setP={setP} err={err} />
      {err && !["nick", "dob", "time", "place"].includes(err.field ?? "") && <p className="hf-error" role="alert">{err.msg}</p>}
      <Btn type="submit" block glyph="→" busy={busy}>Join the group</Btn>
      {busy && <CosmicLoader kind="page" label="Reading how you fit with everyone" />}
      <Caption className="hf-notice">The group sees your nickname, Chandra rashi and role. Never your birth date, time or city.</Caption>
    </Panel>
  );
}

export function GroupMatch({ id, other, nick }: { id: string; other: number; nick: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const r = await postJSON<{ checkId: string }>(`/api/group/${id}`, { action: "match", with: other });
    if (!r.ok) { setBusy(false); toast(r.error, { tone: "error" }); return; }
    router.push(`/check/${r.data.checkId}`);
  }
  return <Btn variant="line" busy={busy} onClick={() => void go()}>{busy ? "Opening…" : `Our full match with ${nick} →`}</Btn>;
}

export function GroupLeave({ id }: { id: string }) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const r = await postJSON(`/api/group/${id}`, { action: "leave" });
    setBusy(false);
    if (!r.ok) return toast(r.error, { tone: "error" });
    router.refresh();
  }
  if (!ask) return <Btn variant="text" onClick={() => setAsk(true)}>Remove me from this group</Btn>;
  return (
    <Panel className="cr-confirm">
      <p>Your sky leaves the group and the web. Matches you already opened stay in My skies.</p>
      <Btn block variant="line" busy={busy} onClick={() => void go()}>Yes, remove me</Btn>
      <Btn variant="text" onClick={() => setAsk(false)}>Stay</Btn>
    </Panel>
  );
}
