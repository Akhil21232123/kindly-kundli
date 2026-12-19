/**
 * Shared pieces of the pay screens (match paywall, Your year ahead unlock). Honest persuasion only: what is inside, a
 * sealed visual that gives nothing away (no digits, no digit count, no blur; "36" is the scale, not the score), plain
 * reassurance, and a real count from the database when there is one. No timers, no scarcity, no reviews.
 */
/** Two Moons drifting toward each other inside a wax-brass seal ring. Reveals nothing about the score. */
export function SealedScore({ names }: { names?: [string, string] }) {
  return (
    <div className="pw-seal" role="img" aria-label={names ? `${names[0]} and ${names[1]}: score sealed until opened` : "Sealed until opened"}>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <path id="pw-seal-arc" d="M100 100 m-78 0 a78 78 0 1 1 156 0 a78 78 0 1 1 -156 0" />
          <radialGradient id="pw-seal-glow"><stop offset="0" stopColor="#D8B56A" stopOpacity=".35" /><stop offset="1" stopColor="#D8B56A" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx="100" cy="100" r="96" fill="url(#pw-seal-glow)" className="pw-seal__glow" />
        <g className="pw-seal__ring">
          <circle cx="100" cy="100" r="90" className="pw-seal__rim" />
          <circle cx="100" cy="100" r="66" className="pw-seal__rim pw-seal__rim--in" />
          <text className="pw-seal__txt"><textPath href="#pw-seal-arc">GUNA MILAN · OUT OF 36 · SEALED · GUNA MILAN · OUT OF 36 · SEALED ·</textPath></text>
        </g>
        <circle cx="86" cy="100" r="30" className="pw-seal__a" />
        <circle cx="114" cy="100" r="30" className="pw-seal__b" />
        <g className="pw-seal__lock">
          <path d="M91 99 v-7 a9 9 0 0 1 18 0 v7" />
          <rect x="86" y="99" width="28" height="22" rx="4" />
          <circle cx="100" cy="109" r="2.6" />
        </g>
      </svg>
    </div>
  );
}

/** One line of plain reassurance under a pay button. `opened` = a real DB count (only sent once it is meaningful). */
export function PayTrust({ opened, forBoth = true }: { opened: number | null; forBoth?: boolean }) {
  return (
    <div className="pw-trust">
      <ul>
        <li><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>Pay with any UPI app</li>
        {forBoth && <li><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="7" cy="10" r="4" /><circle cx="13" cy="10" r="4" /></svg>Opens for both of you</li>}
        <li><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" /></svg>One-time · no auto-debit</li>
      </ul>
      {opened != null && <p className="pw-proof">{opened.toLocaleString("en-IN")} matches opened so far</p>}
    </div>
  );
}
