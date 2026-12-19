import type { Metadata } from "next";
import Link from "next/link";
import { Prose, Sec } from "@/components/home/Prose";
import { Mail } from "@/components/home/legal";
import { BUSINESS_ADDRESS, BUSINESS_NAME, GRIEVANCE_OFFICER } from "@/lib/site/business";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How AstroApocalypse handles your data under India's DPDP Act 2023: birth details auto-deleted after 30 days, the AI never sees names or birth details, and we never sell data.",
  alternates: { canonical: "/privacy" },
};

const TOC: [string, string][] = [
  ["collect", "What we collect"], ["why", "Why"], ["keep", "How long"], ["share", "Who processes it"], ["ai", "AI"],
  ["cookies", "Cookies"], ["children", "Children"], ["rights", "Your rights"], ["grievance", "Grievance officer"],
];

export default function Privacy() {
  return (
    <Prose kicker="Privacy policy" title="Your data, in plain words"
      lede={<>We need birth details to compute a chart. We use them for that, delete them automatically after 30 days, and never sell them. This policy explains the rest, as required by India&apos;s Digital Personal Data Protection Act, 2023 and the IT (Reasonable Security Practices) Rules, 2011.</>}
      updated="16 December 2026">
      <nav aria-label="On this page"><ul className="pz__toc">{TOC.map(([id, t]) => <li key={id}><a href={`#${id}`}>{t}</a></li>)}</ul></nav>

      <Sec title="Who we are">
        <p>AstroApocalypse is run by <b>{BUSINESS_NAME}</b>, {BUSINESS_ADDRESS} (&ldquo;we&rdquo;). For your personal data we are the <b>data fiduciary</b>: we decide why and how it is used. Questions about this policy: <Mail />.</p>
      </Sec>

      <Sec id="collect" title="What we collect">
        <table className="pz__table">
          <thead><tr><th>What</th><th>When</th></tr></thead>
          <tbody>
            <tr><td>Full name, birth date, birth time (or that it is unknown) and birth city, for you and for anyone you add</td><td>When you make a sky, a match or a year-ahead forecast</td></tr>
            <tr><td>The computed chart (rashi, nakshatra, graha positions, dasha periods, scores)</td><td>Worked out by our engine from the above</td></tr>
            <tr><td>The city you pick for today&apos;s panchang</td><td>When you use Daily Kalesh</td></tr>
            <tr><td>The question you type, and the topic you pick</td><td>When you use Ask one question</td></tr>
            <tr><td>Your name, college and email</td><td>Only if you apply to be a campus ambassador. Seen only by us, to reach you</td></tr>
            <tr><td>Email address, name and Google account ID</td><td>Only if you sign up with Google (required before paying)</td></tr>
            <tr><td>Orders: what you bought, the amount, the Razorpay order and payment IDs, and the payment status and method type (for example &ldquo;UPI&rdquo;)</td><td>When you pay. We never see or store your card number, UPI PIN or bank details</td></tr>
            <tr><td>A random device ID and anonymous usage events (page viewed, check started, paid, shared), with screen size and campaign tags</td><td>When you use the site. No names or birth details go into these</td></tr>
            <tr><td>Whatever you write to us</td><td>When you email us</td></tr>
          </tbody>
        </table>
        <p>We do not ask for your real name, phone number, address, photo or government ID, and we do not collect your location (the sky on the home page is drawn over central India for everyone).</p>
      </Sec>

      <Sec id="why" title="Why we use it, and on what basis">
        <ul>
          <li><b>To compute and show your readings</b> (chart, match, year ahead, Daily Kalesh) and keep your share links working. Basis: your consent, which you give by entering the details and tapping to compute.</li>
          <li><b>To keep what you buy with you</b> on any phone you sign in on, and to unlock paid reports. Basis: your consent and the purchase you ask for.</li>
          <li><b>To process payments, refunds and referral rewards</b>, and to stop misuse (for example someone referring themselves). Basis: your consent, and legitimate uses allowed by law.</li>
          <li><b>To keep tax and accounting records of orders.</b> Basis: compliance with Indian law.</li>
          <li><b>To understand which pages work</b>, using anonymous counts only.</li>
        </ul>
        <p>We do not use your data for advertising, we do not build profiles to sell, and <b>we never sell personal data</b>. You can withdraw consent at any time by asking us to delete your data (see <a href="#rights">your rights</a>); that stops future use but doesn&apos;t undo what was lawfully done before.</p>
      </Sec>

      <Sec title="Other people's details">
        <p>When you add someone else (a partner, a friend), you confirm they would be fine with a just-for-fun check. Their name and birth details follow the same 30-day deletion, and they can write to us to have their data removed. Shared links never show anyone&apos;s birth date, time or city.</p>
        <p><b>Anonymous compatibility links:</b> the person who opens one adds their own details only if they want to. The sender&apos;s name stays hidden unless the sender chooses to show it. &ldquo;Not interested&rdquo; closes the link and deletes the match and the sky made through it. <b>Friend group charts:</b> each person adds only their own sky; the group sees nicknames, Chandra rashis and roles, never birth details or scores, and anyone can remove themselves.</p>
      </Sec>

      <Sec id="keep" title="How long we keep it">
        <ul>
          <li><b>Birth date, time and city: 30 days.</b> An automatic job deletes them 30 days after they were entered. What stays is the computed result (rashi, nakshatra, scores, with the exact birth moment removed), so your share link and paid report keep working until you ask us to delete them.</li>
          <li><b>The name you enter for a chart:</b> kept with that saved reading (so you can find it and the numerology still adds up) until you ask us to delete it. Share cards and link previews show the first name only.</li>
          <li><b>Account (email, name, Google ID):</b> until you ask us to delete your account.</li>
          <li><b>Campus ambassador applications:</b> until you ask us to delete them.</li>
          <li><b>Questions you ask (Ask one question):</b> the question text and its computed reading, kept so you can open your answer again, shown only to you, until you ask us to delete them.</li>
          <li><b>Orders and payment records:</b> as long as Indian tax and accounting law requires (generally up to 8 years). These contain no birth details.</li>
          <li><b>Usage events:</b> anonymous, kept to see how the site is used over time.</li>
          <li><b>Emails to us:</b> as long as needed to answer you, then deleted.</li>
        </ul>
      </Sec>

      <Sec id="share" title="Who processes it for us">
        <p>We use a small number of service providers (data processors) under contract, only to run the site. They may not use your data for their own purposes.</p>
        <ul>
          <li><b>Supabase</b>: our database and Google sign-in (data hosted in Mumbai, India).</li>
          <li><b>Vercel</b>: hosts the website.</li>
          <li><b>Railway</b>: runs our astrology engine, which receives a birth date, time and place, computes the chart and keeps nothing.</li>
          <li><b>Razorpay</b>: takes payments and refunds. Your card or UPI details go to Razorpay, never to us.</li>
          <li><b>Google</b>: when you choose &ldquo;Continue with Google&rdquo;, Google shares your email and name with us.</li>
          <li><b>An AI provider</b> (Anthropic&apos;s Claude, directly or through OpenRouter, with Google&apos;s Gemini as a backup): see <a href="#ai">AI</a>. It never receives personal details.</li>
        </ul>
        <p>Some of these providers may process data outside India, which the DPDP Act allows except to countries the Government restricts. We may also disclose data if Indian law or a lawful order requires it.</p>
      </Sec>

      <Sec id="ai" title="AI">
        <p>Our engine computes the astrology. An AI model only rewrites the computed facts in plain English. <b>The AI never receives names, nicknames, or anyone&apos;s birth date, time or place</b>; people are labelled &ldquo;Person A&rdquo; and &ldquo;Person B&rdquo;. It receives computed chart facts only (for example &ldquo;Chandra in Karka&rdquo;, &ldquo;Nadi 8 of 8&rdquo;, or for Daily Kalesh today&apos;s tithi and local times), never the name of a city. Names are put back on our server after the text comes back.</p>
        <p>For <b>Ask one question</b>, the AI also receives the question you typed, so that it can answer it. Please don&apos;t put names or contact details in it; we refuse phone numbers, emails and links.</p>
      </Sec>

      <Sec id="cookies" title="Cookies and storage on your device">
        <p>We use only cookies the site needs to work. No advertising cookies, no third-party trackers, so there is no cookie banner.</p>
        <ul>
          <li><b>kk_anon</b>: a random device ID so the skies you made on this phone stay yours (1 year).</li>
          <li><b>aa_dev</b>: a random ID used only to stop self-referrals (2 years).</li>
          <li><b>aa_ref, aa_invited</b>: remember a friend&apos;s invite link (30 days).</li>
          <li><b>aa_gift</b>: remembers a gift you opened, until it is used (at most 14 days).</li>
          <li><b>Sign-in cookies</b> (Supabase): keep you signed in, only after you sign up.</li>
        </ul>
        <p>Your browser&apos;s session storage also holds a few short-lived things (for example a half-filled form), which disappear when you close the tab.</p>
      </Sec>

      <Sec id="children" title="Children">
        <p>AstroApocalypse is made for adults. If you are under 18, use it only with a parent or guardian&apos;s okay, as our <Link href="/terms">terms</Link> say. We don&apos;t target children, track their behaviour or show them ads. If a parent tells us their child used the site without permission, we delete that data.</p>
      </Sec>

      <Sec title="Security">
        <p>Everything travels over HTTPS. The database is access-controlled and only the people who run the site can reach it. Payments are handled by Razorpay, which is PCI-DSS compliant. If a breach ever affected your data, we would tell you and the Data Protection Board of India as the law requires.</p>
      </Sec>

      <Sec id="rights" title="Your rights">
        <p>Under the DPDP Act you can ask us to:</p>
        <ul>
          <li><b>See</b> a summary of the personal data we hold about you and who processed it.</li>
          <li><b>Correct, complete or update</b> it.</li>
          <li><b>Erase</b> it, including your account and the skies, checks and readings linked to it.</li>
          <li><b>Withdraw consent</b> at any time.</li>
          <li><b>Nominate</b> someone to use these rights for you if you die or can&apos;t act yourself.</li>
          <li><b>Have a grievance addressed</b> (below).</li>
        </ul>
        <p>Write to <Mail /> from the email on your account (or include your check or sky link if you never signed up). We reply within 7 days.</p>
      </Sec>

      <Sec id="grievance" title="Grievance officer">
        <p>{GRIEVANCE_OFFICER ? <><b>{GRIEVANCE_OFFICER}</b>, Grievance Officer</> : <b>Grievance Officer</b>}, {BUSINESS_NAME}, {BUSINESS_ADDRESS}. Email: <Mail /> with &ldquo;Grievance&rdquo; in the subject. We acknowledge within 48 hours and aim to resolve within 30 days. If you&apos;re not satisfied, you can complain to the Data Protection Board of India.</p>
      </Sec>

      <Sec title="Changes">
        <p>If we change this policy, we update the date below and, for important changes, say so on the site before they apply.</p>
      </Sec>
    </Prose>
  );
}
