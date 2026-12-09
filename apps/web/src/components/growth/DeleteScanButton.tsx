"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteScanButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function del() {
    if (!confirm("Delete this check and both people's details? This can't be undone.")) return;
    setBusy(true);
    const r = await fetch(`/api/scan/${id}`, { method: "DELETE" });
    setBusy(false);
    if (r.ok) router.refresh();
  }
  return (
    <button type="button" onClick={del} disabled={busy} className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-coral">
      {busy ? "Deleting…" : "Delete"}
    </button>
  );
}
