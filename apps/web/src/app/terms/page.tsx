import Logo from "@/components/Logo";
export const metadata = { title: "Terms | AstroApocalypse" };

export default function Terms() {
  return (
    <main className="mx-auto max-w-md space-y-4 px-5 py-10 text-sm leading-relaxed text-cream/85">
      <Logo />
      <h1 className="font-display text-3xl font-extrabold text-cream">Terms</h1>
      <p><b>Entertainment only.</b> Chart positions are computed with standard astronomical methods, and the interpretations are humour. Nothing here is advice about health, money, legal matters, relationships or marriage. Don&apos;t make real decisions based on it.</p>
      <p><b>18+.</b> You must be 18 or older to use AstroApocalypse.</p>
      <p><b>Payments.</b> A full report costs ₹49, charged once through Razorpay. If you paid and the report didn&apos;t unlock, write to us and we&apos;ll fix it or refund you.</p>
      <p><b>Be kind.</b> Don&apos;t use the roast features to harass anyone. Don&apos;t enter someone&apos;s details to track or monitor them.</p>
      <p><b>Need help?</b> If a conversation about a relationship ever feels unsafe, please reach out to someone you trust or call Tele-MANAS at 14416 (free, 24×7).</p>
      <p className="text-cream/50">Last updated: December 2026.</p>
    </main>
  );
}
