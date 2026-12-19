"use client";
/**
 * Owner's "Wrong name or details? Edit": opens the landing form pre-filled with this sky's details (through the
 * form's own session draft), so the person fixes one field and rewinds again. The old sky stays in My profile.
 */
import { useRouter } from "next/navigation";
import { startNav } from "@/components/ux/NavProgress";

/** `onOpen`: reopen the form in place (the landing film's own card) instead of navigating to it. */
export function EditSky({ nick, dob, time, city, onOpen }: { nick: string; dob: string | null; time: string | null; city: { id: number; label: string } | null; onOpen?: () => void }) {
  const router = useRouter();
  return (
    <button type="button" className="f-cap idc-edit" onClick={() => {
      try { sessionStorage.setItem("aa:birth-draft", JSON.stringify({ nick, dob: dob ?? "", time: time ?? "", city })); sessionStorage.setItem("aa:opened", "1"); } catch {}
      if (onOpen) return onOpen();
      startNav("/?start=1"); router.push("/?start=1");
    }}>Wrong name or details? Edit</button>
  );
}
