"use client";
/** mode "create": name the squad + your own details. mode "join": ONLY your own details. Nicknames only. */
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, StickyBar, TextInput } from "@/components/ds";
import { emptyPerson, PersonFields, personErrors, toBody, type Person, type PersonErrors } from "./PersonFields";
import { AgeNotice, Err, Notice, Panel, Reassure } from "./ui";
import { useStickyCta } from "./useStickyCta";

export default function SquadForm({ mode, squadId }: { mode: "create" | "join"; squadId?: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [nameErr, setNameErr] = useState(false);
  const [p, setP] = useState<Person>(emptyPerson);
  const [errs, setErrs] = useState<PersonErrors>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const sticky = useStickyCta(formRef, btnRef);
  const cta = mode === "create" ? "Create squad, free" : "Join the squad";

  async function submit() {
    setErr(null);
    const e = personErrors(p);
    const noName = mode === "create" && !name.trim();
    setNameErr(noName); setErrs(e);
    if (noName) { document.getElementById("squad-name")?.focus(); return; }
    const first = (["nick", "dob", "city"] as const).find((k) => e[k]);
    if (first) { document.getElementById(`squad-${first}`)?.focus(); return; }
    setBusy(true);
    const url = mode === "create" ? "/api/squad" : `/api/squad/${squadId}/join`;
    const body = mode === "create" ? { name: name.trim(), me: toBody(p), consent: true } : { me: toBody(p), consent: true };
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok && !j.already) { setErr(j.error ?? "Something broke. Try again."); setBusy(false); return; }
    router.push(`/squad/${j.id ?? squadId}`);
  }

  return (
    <div ref={formRef}>
      <Panel label={mode === "create" ? "FORM SQ · NEW SQUAD" : "FORM SQ · JOIN"} id={mode === "create" ? "MEMBER 01/03" : "YOUR DETAILS ONLY"} className="x-in" style={{ "--d": "200ms" } as React.CSSProperties}>
        {mode === "create" && (
          <TextInput id="squad-name" label="Squad name" placeholder="e.g. Hostel B Menace" maxLength={24} value={name}
            autoComplete="off" valid={name.trim().length > 0} error={nameErr ? "Give your squad a name." : undefined}
            onChange={(e) => { setName(e.target.value); if (e.target.value.trim()) setNameErr(false); }} />
        )}
        <PersonFields p={p} set={(n) => { setP(n); if (Object.keys(errs).length) setErrs(personErrors(n)); }} mode="self" idPrefix="squad" errors={errs} />
        <Notice>Your birth details stay private. Squad mates only ever see your nickname.</Notice>
        <div className="space-y-3">
          <Button ref={btnRef} variant="primary" size="L" block loading={busy} loadingLabel="Adding you to the squad" onClick={submit}>{cta}</Button>
          <AgeNotice whose="your" />
          <div aria-live="polite">{err && <Err>{err}</Err>}</div>
          <Reassure items={[{ text: "No login" }, { text: mode === "create" ? "Free to start" : "Free to join" }, { text: "Nicknames only" }]} />
        </div>
      </Panel>
      <StickyBar visible={sticky} label={cta} loading={busy} onClick={submit} />
    </div>
  );
}
