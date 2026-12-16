"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CosmicLoader } from "@/components/loader/CosmicLoader";

/**
 * Server pages that decide "send them elsewhere" after streaming has started can't rely on redirect(): inside a
 * streamed Suspense boundary it left some browsers on a blank page (owner, 16 Dec: /2027). This renders the page
 * loader and replaces the URL on the client instead, with a plain link that appears after 4 s in case the client router never takes over.
 */
export function Go({ to, label = "Opening" }: { to: string; label?: string }) {
  const router = useRouter();
  useEffect(() => { router.replace(to); }, [router, to]);
  return (
    <div style={{ minHeight: "60vh", display: "grid", placeItems: "center" }}>
      <CosmicLoader kind="page" overlay={false} label={label} />
      {/* if the client router never takes over (a chunk failed on a bad network), a plain link shows after 4 s */}
      <a href={to} className="f-cap" style={{ animation: "cl-in .4s ease 4s both", textDecoration: "underline" }}>Taking long? Continue</a>
    </div>
  );
}
