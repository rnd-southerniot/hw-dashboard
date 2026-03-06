import { useEffect, useState } from 'react';
import { api } from '../api/client';
import StatusBadge from '../components/StatusBadge';

const COLUMNS = [
  { key: 'wishlist',  label: 'Wishlist'  },
  { key: 'ordered',   label: 'Ordered'   },
  { key: 'received',  label: 'Received'  },
  { key: 'testing',   label: 'Testing'   },
  { key: 'deployed',  label: 'Deployed'  },
];

export default function Inventory({ user }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/inventory').then(setItems).finally(() => setLoading(false));
  }, []);

  const byStatus = (s) => items.filter(i => i.status === s);

  if (loading) return <div className="p-6 text-gray-500">Loading…</div>;

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-100">Upcoming Inventory</h1>
        <span className="text-sm text-gray-500">{items.length} items</span>
      </div>
      <div className="grid grid-cols-5 gap-3">
        {COLUMNS.map(col => (
          <div key={col.key} className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{col.label}</span>
              <span className="text-xs text-gray-600">{byStatus(col.key).length}</span>
            </div>
            <div className="space-y-2 min-h-16">
              {byStatus(col.key).map(item => (
                <div key={item.id} className="bg-gray-900 border border-gray-800 rounded-lg p-3">
                  <p className="text-sm font-medium text-gray-200">{item.name}</p>
                  {item.category && <p className="text-xs text-gray-500 mt-0.5">{item.category}</p>}
                  {item.target_hardware_name && (
                    <p className="text-xs text-brand-400 mt-1">→ {item.target_hardware_name}</p>
                  )}
                  {item.estimated_date && (
                    <p className="text-xs text-gray-600 mt-1">{item.estimated_date}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
