import { useEffect, useState } from 'react';
import { api } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import GateProgressBar from '../components/GateProgressBar';
import { ExternalLink, Plus, Search, ChevronDown } from 'lucide-react';

const CATEGORIES = ['all','controller','sensor','actuator','gateway-node','display','module','robot','drone','infrastructure'];
const STATUSES = ['all','tested','in-progress','planned','deprecated'];
const MCU_LIST = ['all','ESP32-C6','ESP32-S3','ESP32','RP2040','STM32F429','STM32F401','nRF52840','Teensy'];

export default function Hardware({ user }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('all');
  const [status, setStatus] = useState('all');
  const [mcu, setMcu] = useState('all');
  const [selected, setSelected] = useState(null);

  const load = () => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (cat !== 'all') params.set('category', cat);
    if (status !== 'all') params.set('status', status);
    if (mcu !== 'all') params.set('mcu', mcu);
    api.get('/api/hardware?' + params).then(setItems).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [search, cat, status, mcu]);

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-100">Hardware Inventory</h1>
        <span className="text-sm text-gray-500">{items.length} items</span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search…"
            className="pl-8 pr-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-100 placeholder-gray-500 w-48 focus:outline-none focus:border-brand-500"
          />
        </div>
        {[
          { label: 'Category', val: cat, set: setCat, opts: CATEGORIES },
          { label: 'Status', val: status, set: setStatus, opts: STATUSES },
          { label: 'MCU', val: mcu, set: setMcu, opts: MCU_LIST },
        ].map(({ label, val, set, opts }) => (
          <select key={label} value={val} onChange={e => set(e.target.value)}
            className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-300 focus:outline-none focus:border-brand-500 capitalize">
            {opts.map(o => <option key={o} value={o}>{o === 'all' ? `All ${label}s` : o}</option>)}
          </select>
        ))}
      </div>

      {/* Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-xs text-gray-500 uppercase tracking-wide">
              <th className="text-left px-4 py-3">Name</th>
              <th className="text-left px-4 py-3">Category</th>
              <th className="text-left px-4 py-3">MCU</th>
              <th className="text-left px-4 py-3">Framework</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Gates</th>
              <th className="text-left px-4 py-3">Links</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {loading ? (
              <tr><td colSpan={7} className="text-center py-10 text-gray-500">Loading…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-10 text-gray-500">No hardware found</td></tr>
            ) : items.map(h => (
              <tr key={h.id}
                onClick={() => setSelected(h)}
                className="hover:bg-gray-800/50 cursor-pointer transition-colors">
                <td className="px-4 py-3">
                  <div className="font-medium text-gray-200">{h.name}</div>
                  {h.description && <div className="text-xs text-gray-500 mt-0.5 truncate max-w-xs">{h.description}</div>}
                </td>
                <td className="px-4 py-3 text-gray-400 capitalize">{h.category?.replace('-', ' ')}</td>
                <td className="px-4 py-3 text-gray-300 font-mono text-xs">{h.mcu || '—'}</td>
                <td className="px-4 py-3 text-gray-400 text-xs">{h.framework || '—'}</td>
                <td className="px-4 py-3"><StatusBadge status={h.status} /></td>
                <td className="px-4 py-3">
                  <GateProgressBar pass={parseInt(h.gates_pass)||0} total={parseInt(h.gates_total)||0} compact />
                </td>
                <td className="px-4 py-3">
                  {h.github_repo && (
                    <a href={h.github_repo} target="_blank" rel="noreferrer"
                      onClick={e => e.stopPropagation()}
                      className="text-gray-500 hover:text-brand-400 transition-colors">
                      <ExternalLink size={14} />
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-end" onClick={() => setSelected(null)}>
          <div className="w-96 bg-gray-900 border-l border-gray-800 h-full overflow-y-auto p-6 space-y-5"
            onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <h2 className="text-lg font-bold text-gray-100">{selected.name}</h2>
              <button onClick={() => setSelected(null)} className="text-gray-500 hover:text-gray-300 text-xl">×</button>
            </div>
            <StatusBadge status={selected.status} />
            <p className="text-sm text-gray-400">{selected.description || 'No description'}</p>
            <div className="space-y-2 text-sm">
              {[
                ['Category', selected.category],
                ['MCU', selected.mcu],
                ['Framework', selected.framework],
                ['Connectivity', selected.connectivity?.join(', ')],
                ['FUOTA Ready', selected.fuota_ready ? 'Yes' : 'No'],
              ].filter(([,v])=>v).map(([k,v]) => (
                <div key={k} className="flex justify-between py-1.5 border-b border-gray-800">
                  <span className="text-gray-500">{k}</span>
                  <span className="text-gray-300 capitalize">{v}</span>
                </div>
              ))}
            </div>
            {selected.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selected.tags.map(t => (
                  <span key={t} className="px-2 py-0.5 bg-gray-800 rounded text-xs text-gray-400">{t}</span>
                ))}
              </div>
            )}
            {selected.github_repo && (
              <a href={selected.github_repo} target="_blank" rel="noreferrer"
                className="flex items-center gap-2 text-sm text-brand-400 hover:underline">
                <ExternalLink size={14} /> View on GitHub
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
