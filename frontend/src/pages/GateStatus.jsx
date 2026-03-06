import { useState, useEffect } from 'react';
import { api } from '../api/client.js';
import { PageHeader, Loading } from './Dashboard.jsx';

const GATE_STATUS_STYLE = {
  pass:    { color: '#22c55e', icon: '✓', bg: 'rgba(34,197,94,0.08)'  },
  fail:    { color: '#ef4444', icon: '✗', bg: 'rgba(239,68,68,0.08)'  },
  pending: { color: '#4b5563', icon: '○', bg: 'transparent'            },
};

function GateRow({ gate }) {
  const s = GATE_STATUS_STYLE[gate.status] || GATE_STATUS_STYLE.pending;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '6px 10px', borderRadius: 3,
      background: s.bg, marginBottom: 3,
    }}>
      <span style={{ fontFamily: 'JetBrains Mono', fontSize: 13, color: s.color, width: 16 }}>{s.icon}</span>
      <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--text-muted)', width: 24 }}>G{gate.gate_number}</span>
      <span style={{ fontFamily: 'IBM Plex Sans', fontSize: 12, color: 'var(--text-primary)', flex: 1 }}>{gate.gate_name || `Gate ${gate.gate_number}`}</span>
      {gate.verified_at && (
        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: 'var(--text-muted)' }}>
          {new Date(gate.verified_at).toLocaleDateString()}
        </span>
      )}
    </div>
  );
}

function HardwareGateCard({ hw }) {
  const [gates, setGates] = useState(null);
  const [open,  setOpen]  = useState(false);
  const passed  = parseInt(hw.gates_passed) || 0;
  const total   = parseInt(hw.gates_total)  || 0;
  const pct     = total ? Math.round((passed / total) * 100) : 0;
  const allPass = total > 0 && passed === total;

  async function toggle() {
    if (!open && !gates) {
      const d = await api.getGates(hw.id).catch(() => ({ data: [] }));
      setGates(d.data || []);
    }
    setOpen(o => !o);
  }

  return (
    <div className="hw-card" style={{ marginBottom: 8 }}>
      <div
        onClick={toggle}
        style={{ padding: '12px 16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12 }}
      >
        {/* Status dot */}
        <div style={{
          width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
          background: allPass ? '#22c55e' : total === 0 ? '#4b5563' : '#3b82f6',
          boxShadow: allPass ? '0 0 6px #22c55e' : 'none',
        }} />

        {/* Name */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: 'var(--text-primary)' }}>{hw.name}</div>
          <div style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>
            {hw.github_repo?.replace('https://github.com/', '') || hw.slug}
          </div>
        </div>

        {/* Progress */}
        {total > 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <div style={{ width: 80, height: 4, background: 'var(--bg-hover)', borderRadius: 2 }}>
              <div style={{
                height: 4, width: `${pct}%`, borderRadius: 2,
                background: allPass ? '#22c55e' : '#3b82f6',
                transition: 'width 0.4s ease',
              }} />
            </div>
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: allPass ? '#22c55e' : 'var(--text-secondary)', minWidth: 40 }}>
              {passed}/{total}
            </span>
          </div>
        ) : (
          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--text-muted)' }}>no gates</span>
        )}

        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: 'var(--text-muted)' }}>
          {open ? '▲' : '▼'}
        </span>
      </div>

      {open && gates && (
        <div style={{ padding: '4px 16px 12px', borderTop: '1px solid var(--border-dim)' }}>
          {gates.length === 0 ? (
            <div style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: 'var(--text-muted)', padding: '8px 0' }}>
              No gate data. Run sync or add gates manually.
            </div>
          ) : (
            gates.map(g => <GateRow key={g.id} gate={g} />)
          )}
        </div>
      )}
    </div>
  );
}

export default function GateStatus() {
  const [hardware, setHardware] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState('all');

  useEffect(() => {
    api.listHardware({ limit: 100 }).then(d => {
      setHardware(d.data || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <Loading />;

  const withGates    = hardware.filter(h => parseInt(h.gates_total) > 0);
  const fullyPassed  = withGates.filter(h => h.gates_passed === h.gates_total);
  const inProgress   = withGates.filter(h => h.gates_passed > 0 && h.gates_passed < h.gates_total);
  const notStarted   = withGates.filter(h => parseInt(h.gates_passed) === 0);

  let filtered = hardware;
  if (filter === 'with-gates') filtered = withGates;
  if (filter === 'complete')   filtered = fullyPassed;
  if (filter === 'pending')    filtered = [...inProgress, ...notStarted];

  return (
    <div>
      <PageHeader
        title="GATE STATUS"
        sub={`${fullyPassed.length} complete · ${inProgress.length} in progress · ${notStarted.length} not started`}
      />

      {/* Summary bar */}
      <div style={{ display: 'flex', gap: 20, marginBottom: 20, padding: '12px 16px', background: 'var(--bg-card)', border: '1px solid var(--border-dim)', borderRadius: 6 }}>
        {[
          { label: 'FULLY PASSED', value: fullyPassed.length, color: '#22c55e' },
          { label: 'IN PROGRESS',  value: inProgress.length,  color: '#3b82f6' },
          { label: 'NOT STARTED',  value: notStarted.length,  color: '#6b7280' },
          { label: 'NO GATES',     value: hardware.length - withGates.length, color: '#374151' },
        ].map(s => (
          <div key={s.label} style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ fontFamily: 'Space Mono', fontSize: 24, color: s.color }}>{s.value}</div>
            <div style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: 'var(--text-muted)', letterSpacing: '0.1em', marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filter pills */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
        {[['all','ALL'],['with-gates','WITH GATES'],['complete','COMPLETE'],['pending','PENDING']].map(([v,l]) => (
          <button key={v} onClick={() => setFilter(v)} style={{
            padding: '4px 12px',
            background: filter === v ? 'var(--accent-dim)' : 'var(--bg-card)',
            border: `1px solid ${filter === v ? 'var(--accent)' : 'var(--border)'}`,
            borderRadius: 3, color: filter === v ? '#86efac' : 'var(--text-muted)',
            fontFamily: 'JetBrains Mono', fontSize: 10, letterSpacing: '0.06em',
            cursor: 'pointer',
          }}>{l}</button>
        ))}
      </div>

      {/* Hardware cards */}
      {filtered.map(hw => <HardwareGateCard key={hw.id} hw={hw} />)}
    </div>
  );
}
