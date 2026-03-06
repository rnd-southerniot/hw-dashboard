import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function Agents({ user }) {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/agents').then(setAgents).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-6 text-gray-500">Loading…</div>;

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-100">Team Agents</h1>
        <span className="text-sm text-gray-500">{agents.length} members</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {agents.length === 0 ? (
          <p className="text-gray-500">No agents yet. Sign in with GitHub to register.</p>
        ) : agents.map(a => (
          <div key={a.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5 flex items-center gap-4">
            <img src={"https://github.com/" + a.github_login + ".png?size=64"} className="w-14 h-14 rounded-full bg-gray-700" alt={a.name} />
            <div className="min-w-0">
              <p className="font-semibold text-gray-200 truncate">{a.name}</p>
              <p className="text-sm text-gray-500">@{a.github_login}</p>
              <p className="text-xs text-brand-400 capitalize mt-0.5">{a.role}</p>
              {a.skills?.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {a.skills.map(s => <span key={s} className="px-1.5 py-0.5 bg-gray-800 rounded text-xs text-gray-400">{s}</span>)}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
