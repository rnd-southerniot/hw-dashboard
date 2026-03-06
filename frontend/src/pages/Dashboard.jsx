import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Cpu, FolderGit2, Users, Package, CheckCircle2, Clock } from 'lucide-react';

function StatCard({ icon: Icon, label, value, sub, color = 'text-brand-500' }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-400">{label}</p>
          <p className="text-3xl font-bold mt-1 text-gray-100">{value ?? '—'}</p>
          {sub && <p className="text-xs text-gray-500 mt-1">{sub}</p>}
        </div>
        <div className={"p-2.5 rounded-lg bg-gray-800 " + color}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [hw, setHw] = useState([]);
  const [projects, setProjects] = useState([]);
  const [agents, setAgents] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [syncStatus, setSyncStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/api/hardware'),
      api.get('/api/projects'),
      api.get('/api/agents'),
      api.get('/api/inventory'),
      api.get('/api/sync/status'),
    ]).then(([h, p, a, i, s]) => {
      setHw(h); setProjects(p); setAgents(a); setInventory(i); setSyncStatus(s);
    }).finally(() => setLoading(false));
  }, []);

  const tested = hw.filter(h => h.status === 'tested').length;
  const pending = inventory.filter(i => ['wishlist','ordered'].includes(i.status)).length;
  const lastSync = syncStatus?.timestamp
    ? new Date(syncStatus.timestamp).toLocaleString()
    : 'Never';

  const categories = hw.reduce((acc, h) => {
    acc[h.category] = (acc[h.category] || 0) + 1;
    return acc;
  }, {});

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-gray-500">Loading…</div>
  );

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-100">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">Last GitHub sync: {lastSync}</p>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={Cpu}       label="Hardware Items" value={hw.length}       sub={`${tested} tested`}          color="text-blue-400" />
        <StatCard icon={FolderGit2} label="Projects"      value={projects.length}  sub={`${projects.filter(p=>p.status==='active').length} active`} color="text-purple-400" />
        <StatCard icon={Users}     label="Agents"         value={agents.length}    color="text-green-400" />
        <StatCard icon={Package}   label="Upcoming"       value={inventory.length} sub={`${pending} pending`}        color="text-yellow-400" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Hardware by category */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-gray-300 mb-4">Hardware by Category</h2>
          <div className="space-y-2">
            {Object.entries(categories).sort((a,b) => b[1]-a[1]).map(([cat, count]) => (
              <div key={cat} className="flex items-center justify-between">
                <span className="text-sm text-gray-400 capitalize">{cat.replace('-', ' ')}</span>
                <div className="flex items-center gap-2">
                  <div className="w-32 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                    <div className="h-full bg-brand-500 rounded-full" style={{ width: (count/hw.length*100) + '%' }} />
                  </div>
                  <span className="text-xs text-gray-500 w-5 text-right">{count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent hardware */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-gray-300 mb-4">Recently Updated</h2>
          <div className="space-y-2">
            {hw.slice(0, 6).map(h => (
              <div key={h.id} className="flex items-center justify-between py-1.5 border-b border-gray-800 last:border-0">
                <div>
                  <p className="text-sm text-gray-200">{h.name}</p>
                  <p className="text-xs text-gray-500">{h.mcu || h.category}</p>
                </div>
                <span className={
                  "text-xs px-2 py-0.5 rounded-full " +
                  (h.status === 'tested' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400')
                }>
                  {h.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
