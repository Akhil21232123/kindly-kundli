export default function KaleshMeter({ value, label, emoji }: { value: number; label: string; emoji: string }) {
  return (
    <div>
      <style>{`@keyframes kk-fill{from{width:0}}@keyframes kk-wobble{0%,100%{transform:rotate(0)}25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}`}</style>
      <div className="flex items-end justify-between">
        <div className="text-sm font-semibold uppercase tracking-widest text-cream/70">Kalesh meter</div>
        <div className="font-display text-3xl font-extrabold text-haldi">{value}%</div>
      </div>
      <div className="mt-2 h-5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-haldi to-coral" style={{ width: `${value}%`, animation: "kk-fill 1.2s cubic-bezier(.2,.8,.2,1) both" }} />
      </div>
      <div className="mt-2 flex items-center gap-2 font-bold">
        <span className="inline-block text-xl" style={{ animation: "kk-wobble 1.6s ease-in-out 1.2s 2" }}>{emoji}</span> {label}
      </div>
    </div>
  );
}
