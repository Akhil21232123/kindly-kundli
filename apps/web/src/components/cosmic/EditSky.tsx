"use client";
/**
 * Owner's "Wrong name or details? Edit": opens the landing form pre-filled with this sky's details (through the
 * form's own session draft), so the person fixes one field and rewinds again. The old sky stays in My skies.
 */
import { useRouter } from "next/navigation";

export function EditSky({ nick, dob, time, city }: { nick: string; dob: string | null; time: string | null; city: { id: number; label: string } | null }) {
  const router = useRouter();
  return (
    <button type="button" className="f-cap idc-edit" onClick={() => {
      try { sessionStorage.setItem("aa:birth-draft", JSON.stringify({ nick, dob: dob ?? "", time: time ?? "", city })); sessionStorage.setItem("aa:opened", "1"); } catch {}
      router.push("/?start=1");
    }}>Wrong name or details? Edit</button>
  );
}
