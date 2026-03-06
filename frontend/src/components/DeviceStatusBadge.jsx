const S = {
  ENABLED:  { label:'Online',  cls:'bg-green-500/20 text-green-400 border-green-500/30' },
  DISABLED: { label:'Offline', cls:'bg-gray-500/20 text-gray-400 border-gray-500/30' },
  NEVER:    { label:'Never seen', cls:'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
};
export default function DeviceStatusBadge({ status }) {
  const s = S[status] || S.NEVER;
  return (
    <span className={"inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-medium " + s.cls}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />{s.label}
    </span>
  );
}
