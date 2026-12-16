import type { Metadata } from "next";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail } from "@/components/home/legal";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Privacy in plain words: birth details auto-delete after 30 days, AI never sees names or birth details, we never sell your data.",
  alternates: { canonical: "https://astroapocalypse.com/privacy" },
};

export default function Privacy() {
  return (
    <Prose kicker="Privacy" title="Privacy, in plain words" lede="We need birth details to do the maths. We use them for that, delete them after 30 days, and never sell them." updated="15 December 2026">
      <Sec title="What we collect">
        <p>Nicknames, dates of birth, optional birth times and birth cities for the people you check. Nothing else is needed for the free parts: no login, no email, no phone number. If you sign up (required to pay), we also keep your email address.</p>
      </Sec>
      <Sec title="Why">
        <p>Only to compute the astrology charts and show you the result. That&apos;s the purpose you agree to when you enter them.</p>
      </Sec>
      <Sec title="Other people's details">
        <p>When you enter someone else&apos;s birth details, you confirm you&apos;re okay using them for a just-for-fun check. Either of you can ask us to delete it.</p>
      </Sec>
      <Sec id="retention" title="How long we keep it">
        <p><b>Birth details are deleted automatically after 30 days.</b> The computed result (signs and score, no birth dates) stays so your share link keeps working, until you delete the check.</p>
      </Sec>
      <Sec id="ai" title="AI">
        <p>The readings are written by an AI model from your computed chart. <b>AI providers receive no names and no birth details</b>, only computed chart facts (for example &ldquo;Chandra in Karka&rdquo;, &ldquo;Nadi 8 of 8&rdquo;). The AI never computes the astrology itself; our engine does.</p>
      </Sec>
      <Sec title="Payments">
        <p>Handled by Razorpay. We never see your UPI PIN, card or bank details. We keep the order and payment IDs for accounting and refunds.</p>
      </Sec>
      <Sec id="sign-in" title="Signing up">
        <p>The free parts need no account. Paying needs one: you sign up with Google first, so what you buy stays with you on any phone. You can also sign up any time to keep your skies. We store your email address and your Google account ID to link your skies, 2027 readings and matches to you. You can sign out or ask us to delete the account any time.</p>
      </Sec>
      <Sec title="Analytics">
        <p>We count anonymous funnel events (page viewed, check started, paid, shared) with a random ID. No names or birth details go into analytics.</p>
      </Sec>
      <Sec title="We never sell your personal data">
        <p>If we ever publish trends, they will be aggregated and de-identified.</p>
      </Sec>
      <Sec title="Age">
        <p>AstroApocalypse is for people 18 and older.</p>
      </Sec>
      <Sec title="Your rights and grievances">
        <p>You can ask for access, correction or deletion of your data. Grievance contact: <Mail />. We reply within 7 days. Data controller: Apocalypse, Mesa School of Business, Bengaluru, Karnataka, India.</p>
      </Sec>
    </Prose>
  );
}
