import Logo from "@/components/Logo";
export const metadata = { title: "Privacy | AstroApocalypse" };

export default function Privacy() {
  const contact = process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL ?? "grievance@astroapocalypse.com";
  return (
    <main className="mx-auto max-w-md space-y-4 px-5 py-10 text-sm leading-relaxed text-cream/85">
      <Logo />
      <h1 className="font-display text-3xl font-extrabold text-cream">Privacy, in plain words</h1>
      <p><b>What we collect:</b> nicknames, dates of birth, optional birth times and birth cities for the people you check. Nothing else is needed to use the free check.</p>
      <p><b>Why:</b> only to compute the astrology charts and show you the result. That&apos;s the purpose you consent to.</p>
      <p><b>Other people&apos;s details:</b> when you enter someone else&apos;s birth details, you confirm you&apos;re okay using them for a just-for-fun check. Either of you can ask us to delete it.</p>
      <p><b>How long:</b> birth details are deleted automatically after 30 days. The computed result (signs and score, no birth dates) stays so your share link keeps working, until you delete the check.</p>
      <p><b>Payments:</b> handled by Razorpay. We never see your UPI PIN, card or bank details. We keep the order and payment IDs for accounting and refunds.</p>
      <p><b>Analytics:</b> we count anonymous funnel events (page viewed, check started, paid, shared) with a random cookie ID. No names or birth details go into analytics.</p>
      <p><b>We never sell your personal data.</b> If we ever publish trends, they will be aggregated and de-identified.</p>
      <p><b>AI:</b> some joke lines are written by an AI model from your computed signs and score only. Names and birth details are not sent.</p>
      <p><b>Age:</b> AstroApocalypse is for people 18 and older.</p>
      <p><b>Your rights:</b> access, correction and deletion of your data, and a grievance contact: <a className="underline" href={`mailto:${contact}`}>{contact}</a>. We reply within 7 days.</p>
      <p className="text-cream/50">Last updated: December 2026.</p>
    </main>
  );
}
