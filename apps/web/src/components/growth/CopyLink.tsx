"use client";

import { useState } from "react";

export default function CopyLink({ path }: { path: string }) {
  const [done, setDone] = useState(false);
  async function share() {
    const url = location.origin + path;
    if (navigator.share) { try { await navigator.share({ title: "AstroApocalypse", text: "I challenge you: check your kundli with mine 👀", url }); return; } catch { /* fall through */ } }
    await navigator.clipboard.writeText(url);
    setDone(true);
    setTimeout(() => setDone(false), 1500);
  }
  return (
    <button type="button" onClick={share} className="btn-primary">{done ? "Link copied" : "Share my challenge link"}</button>
  );
}
