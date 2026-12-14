import { SplitFlap } from "@/components/instrument";
import { Meter } from "@/components/extras/ui";

/** Kalesh meter (design v3): split-flap percentage, 20 ink segments (signal from 75%), mono band label. `emoji` is ignored. */
export default function KaleshMeter({ value, label }: { value: number; label: string; emoji?: string }) {
  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="x-label">Kalesh meter</p>
          <p className="x-h3 mt-1">{label}</p>
        </div>
        <p className="x-fig-num" aria-label={`${value}%`}><SplitFlap value={String(value)} className="sf-plain" flips={10} /><small>%</small></p>
      </div>
      <div className="mt-4"><Meter value={Math.round(value / 5)} n={20} hotFrom={15} scale={["0%", "50%", "100%"]} label={`Kalesh meter ${value}%: ${label}`} /></div>
    </div>
  );
}
