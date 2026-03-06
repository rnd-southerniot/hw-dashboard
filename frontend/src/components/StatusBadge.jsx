const S = {
  'tested':'bg-green-500/20 text-green-400 border-green-500/30',
  'in-progress':'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'planned':'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'deprecated':'bg-gray-500/20 text-gray-400 border-gray-500/30',
  'active':'bg-green-500/20 text-green-400 border-green-500/30',
  'paused':'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  'complete':'bg-teal-500/20 text-teal-400 border-teal-500/30',
  'wishlist':'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'ordered':'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'received':'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  'testing':'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  'deployed':'bg-green-500/20 text-green-400 border-green-500/30',
};
export default function StatusBadge({ status }) {
  return (
    <span className={"inline-block px-2 py-0.5 rounded-full border text-xs font-medium capitalize " + (S[status] || 'bg-gray-500/20 text-gray-400 border-gray-500/30')}>
      {status}
    </span>
  );
}
