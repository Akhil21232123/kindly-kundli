"use client";
/** Big Decisions: open the report for one of your skies. The engine runs only on the tap; then /decide/<id>. */
import "./ask.css";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { CosmicLoader } from "@/components/loader/CosmicLoader";
import { postJSON } from "@/lib/net";
import { useLiveForm } from "@/lib/live-form";

export function DecideStart({ people, newHref }: { people: { id: string; nick: string; sub: string }[]; newHref: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const alive = useLiveForm(() => setBusy(null));
  async function open(id: string) {
    setErr(null); setBusy(id);
    const r = await postJSON<{ id: string }>("/api/decide", { cosmic_id: id });
    if (!r.ok) { setErr(r.error); setBusy(null); return; }
    if (alive.current) router.push(`/decide/${r.data.id}`); else setBusy(null);
  }
  return (
    <div className="ps-list dk-pick">
      {people.map((p) => (
        <button key={p.id} type="button" className="ps-row" disabled={!!busy} onClick={() => void open(p.id)}>
          <b>{p.nick}</b><span>{busy === p.id ? "Reading 24 months…" : p.sub}</span>
        </button>
      ))}
      <Link href={newHref} className="ps-row"><b>+ Someone new</b><span>Enter birth details</span></Link>
      {err && <p className="hf-error" role="alert">{err}</p>}
      {busy && <CosmicLoader kind="decide" />}
    </div>
  );
}
