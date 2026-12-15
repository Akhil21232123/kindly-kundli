"use client";
/** Arrived through a friend's invite (/r/<code> or ?ref=): say once, plainly, what it gives. Then never again. */
import { useEffect } from "react";
import { toast } from "@/components/ds";

export function InviteNote() {
  useEffect(() => {
    try { if (!document.cookie.split("; ").includes("aa_invited=1") || localStorage.getItem("aa_invite_seen")) return; } catch { return; }
    const t = window.setTimeout(() => {
      try { localStorage.setItem("aa_invite_seen", "1"); } catch { /* private mode */ }
      toast("A friend invited you. Your first purchase here comes with a free extra match, for you and for them.", { tone: "success" });
    }, 1500);
    return () => clearTimeout(t);
  }, []);
  return null;
}
