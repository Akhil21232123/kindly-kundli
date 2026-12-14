"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, TextInput } from "@/components/ds";
import { Panel } from "@/components/extras/ui";

export default function NicknameForm() {
  const router = useRouter();
  const [nick, setNick] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    if (nick.trim().length < 3) { setErr("At least 3 characters."); return; }
    setBusy(true); setErr(null);
    const r = await fetch("/api/engagement/nickname", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nickname: nick }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error ?? "Try another."); return; }
    router.refresh();
  }
  return (
    <Panel label="Leaderboard nickname" id="SET ONCE">
      <p className="x-body x-2">A handle, not your real name. You can set it once.</p>
      <form className="flex items-start gap-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <TextInput id="lb-nick" label="Nickname" labelHidden fieldClassName="flex-1" maxLength={16} placeholder="e.g. shani_ka_shishya"
          autoComplete="off" value={nick} error={err ?? undefined} onChange={(e) => setNick(e.target.value)} />
        <Button type="submit" variant="secondary" loading={busy} loadingLabel="Saving">Save</Button>
      </form>
    </Panel>
  );
}
