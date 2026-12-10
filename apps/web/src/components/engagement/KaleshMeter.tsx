import { Icon, type IconName } from "@/components/ds";

/** Meter band → line icon + solid band colour (the gold→coral gradient is reserved for the primary CTA). */
const BAND: { max: number; icon: IconName; color: string }[] = [
  { max: 25, icon: "moon", color: "var(--success-500)" },
  { max: 50, icon: "sun", color: "var(--gold-400)" },
  { max: 75, icon: "flame", color: "var(--saffron-500)" },
  { max: 101, icon: "alert", color: "var(--coral-500)" },
];

/** `emoji` is accepted for back-compat with the forecast lib and ignored: icons only (PRD 03 §2.3). */
export default function KaleshMeter({ value, label }: { value: number; label: string; emoji?: string }) {
  const b = BAND.find((x) => value < x.max) ?? BAND[3];
  return (
    <div>
      <style>{`@keyframes kk-fill{from{transform:scaleX(0)}}`}</style>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="t-kicker" style={{ color: "var(--text-secondary)" }}>Kalesh meter</p>
          <p className="t-h4 mt-1 flex items-center gap-2"><Icon name={b.icon} size={20} style={{ color: b.color }} />{label}</p>
        </div>
        <p className="t-mono text-[44px] font-bold leading-none desk:text-[56px]" style={{ color: b.color }}>{value}<span className="t-data text-muted">%</span></p>
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-pill bg-surface-3" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={`Kalesh meter ${value}%: ${label}`}>
        <div className="h-full origin-left rounded-pill" style={{ width: `${value}%`, background: b.color, animation: "kk-fill 1.2s var(--ease-out) both" }} />
      </div>
    </div>
  );
}
