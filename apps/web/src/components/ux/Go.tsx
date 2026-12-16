"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CosmicLoader } from "@/components/loader/CosmicLoader";

/**
 * Server pages that decide "send them elsewhere" after streaming has started can't rely on redirect(): inside a
 * streamed Suspense boundary it left some browsers on a blank page (owner, 16 Dec: /2027). This renders the page
 * loader and replaces the URL on the client instead, with a plain link if JS is slow.
 */
export function Go({ to, label = "Opening" }: { to: string; label?: string }) {
  const router = useRouter();
  useEffect(() => { router.replace(to); }, [router, to]);
  return (
    <div style={{ minHeight: "60vh", display: "grid", placeItems: "center" }}>
      <CosmicLoader kind="page" overlay={false} label={label} />
      <noscript><a href={to}>Continue</a></noscript>
    </div>
  );
}
