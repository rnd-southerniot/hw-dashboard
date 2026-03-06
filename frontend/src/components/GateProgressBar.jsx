export default function GateProgressBar({ pass = 0, total = 0, compact = false }) {
  if (!total) return null;
  const pct = Math.round((pass / total) * 100);
  const color = pct === 100 ? 'bg-green-500' : pct >= 50 ? 'bg-yellow-500' : 'bg-gray-600';
  if (compact) return (
    <div className="flex items-center gap-1.5 text-xs text-gray-400">
      <div className="w-16 h-1.5 bg-gray-700 rounded-full overflow-hidden">
        <div className={"h-full rounded-full " + color} style={{ width: pct + '%' }} />
      </div>
      <span>{pass}/{total}</span>
    </div>
  );
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-400 mb-1">
        <span>Gates</span><span>{pass}/{total} ({pct}%)</span>
      </div>
      <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
        <div className={"h-full rounded-full transition-all " + color} style={{ width: pct + '%' }} />
      </div>
    </div>
  );
}
