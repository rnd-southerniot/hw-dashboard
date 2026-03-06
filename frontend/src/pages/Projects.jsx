import { useEffect, useState } from 'react';
import { api } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import { Cpu, Users, FolderGit2 } from 'lucide-react';

export default function Projects({ user }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get('/api/projects').then(setProjects).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-6 text-gray-500">Loading…</div>;

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-100">Projects</h1>
        <span className="text-sm text-gray-500">{projects.length} total</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {projects.length === 0 ? (
          <p className="text-gray-500 col-span-3">No projects yet. Create one to get started.</p>
        ) : projects.map(p => (
          <div key={p.id}
            onClick={() => setSelected(p)}
            className="bg-gray-900 border border-gray-800 rounded-xl p-5 cursor-pointer hover:border-gray-700 transition-colors">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h2 className="font-semibold text-gray-200">{p.name}</h2>
                {p.description && <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{p.description}</p>}
              </div>
              <StatusBadge status={p.status} />
            </div>
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1"><Cpu size={12}/> {p.hardware?.length || 0} hw</span>
              <span className="flex items-center gap-1"><Users size={12}/> {p.agents?.length || 0} agents</span>
              {p.chirpstack_app && <span className="text-brand-400">ChirpStack</span>}
            </div>
            {p.agents?.length > 0 && (
              <div className="flex -space-x-2 mt-3">
                {p.agents.slice(0,5).map(a => (
                  <img key={a.id}
                    src={"https://github.com/" + a.github_login + ".png?size=28"}
                    className="w-7 h-7 rounded-full border-2 border-gray-900 bg-gray-700"
                    title={a.name} alt={a.name} />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-end" onClick={() => setSelected(null)}>
          <div className="w-[480px] bg-gray-900 border-l border-gray-800 h-full overflow-y-auto p-6 space-y-5"
            onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-100">{selected.name}</h2>
                <StatusBadge status={selected.status} />
              </div>
              <button onClick={() => setSelected(null)} className="text-gray-500 hover:text-gray-300 text-xl">×</button>
            </div>
            <p className="text-sm text-gray-400">{selected.description || 'No description'}</p>
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Hardware</h3>
              <div className="space-y-1.5">
                {selected.hardware?.map(h => (
                  <div key={h.id} className="flex items-center gap-2 px-3 py-2 bg-gray-800 rounded-lg">
                    <Cpu size={13} className="text-brand-400" />
                    <span className="text-sm text-gray-300">{h.name}</span>
                    <StatusBadge status={h.status} />
                  </div>
                ))}
                {!selected.hardware?.length && <p className="text-sm text-gray-500">No hardware assigned</p>}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Team</h3>
              <div className="space-y-1.5">
                {selected.agents?.map(a => (
                  <div key={a.id} className="flex items-center gap-2 px-3 py-2 bg-gray-800 rounded-lg">
                    <img src={"https://github.com/" + a.github_login + ".png?size=28"} className="w-6 h-6 rounded-full" alt={a.name} />
                    <span className="text-sm text-gray-300">{a.name}</span>
                    <span className="text-xs text-gray-500 ml-auto">{a.role}</span>
                  </div>
                ))}
                {!selected.agents?.length && <p className="text-sm text-gray-500">No agents assigned</p>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
