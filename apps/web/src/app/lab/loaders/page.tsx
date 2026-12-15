import { CosmicLoader, type LoaderKind } from "@/components/loader/CosmicLoader";

export const metadata = { title: "Loaders (lab)", robots: { index: false } };

/** Internal preview of every loader (previews only; /lab redirects home in production). */
export default function Page() {
  const kinds: LoaderKind[] = ["match", "year", "unlock", "report", "daily", "page"];
  return (
    <main className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))" }}>
      {kinds.map((k) => <div key={k} style={{ border: "1px solid #222" }}><CosmicLoader kind={k} overlay={false} names={k === "match" ? ["Riya", "Aarav"] : undefined} /></div>)}
    </main>
  );
}
