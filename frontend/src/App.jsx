import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { Cpu, FolderGit2, Users, Package, BarChart3, RefreshCw, Github } from 'lucide-react';
import { useState, useEffect } from 'react';
import { api } from './api/client';

import Dashboard from './pages/Dashboard';
import Hardware from './pages/Hardware';
import Projects from './pages/Projects';
import Agents from './pages/Agents';
import Inventory from './pages/Inventory';

const NAV = [
  { to: '/',          label: 'Dashboard',  icon: BarChart3   },
  { to: '/hardware',  label: 'Hardware',   icon: Cpu         },
  { to: '/projects',  label: 'Projects',   icon: FolderGit2  },
  { to: '/agents',    label: 'Agents',     icon: Users       },
  { to: '/inventory', label: 'Inventory',  icon: Package     },
];

function Sidebar({ user, onSync, syncing }) {
  return (
    <aside className="w-56 min-h-screen bg-gray-900 border-r border-gray-800 flex flex-col">
      <div className="px-5 py-4 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <Cpu size={20} className="text-brand-500" />
          <span className="font-bold text-sm tracking-wide">HW Dashboard</span>
        </div>
        <p className="text-xs text-gray-500 mt-0.5">rnd-southerniot</p>
      </div>

      <nav className="flex-1 py-4 px-2 space-y-0.5">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors
               ${isActive
                 ? 'bg-brand-500/20 text-brand-400 font-medium'
                 : 'text-gray-400 hover:text-gray-100 hover:bg-gray-800'}`
            }
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-gray-800 space-y-2">
        <button
          onClick={onSync}
          disabled={syncing}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg
                     text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={13} className={syncing ? 'animate-spin' : ''} />
          {syncing ? 'Syncing…' : 'Sync GitHub'}
        </button>

        {user ? (
          <div className="flex items-center gap-2 px-2">
            <img
              src={`https://github.com/${user.github_login}.png?size=28`}
              className="w-7 h-7 rounded-full bg-gray-700"
              alt={user.name}
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-gray-200 truncate">{user.name}</p>
              <p className="text-xs text-gray-500 truncate">@{user.github_login}</p>
            </div>
          </div>
        ) : (
          <a
            href="/auth/github"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg
                       text-xs bg-gray-800 hover:bg-gray-700 text-gray-300"
          >
            <Github size={13} /> Sign in with GitHub
          </a>
        )}
      </div>
    </aside>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    api.get('/auth/me').then(setUser).catch(() => setUser(null));
  }, []);

  async function handleSync() {
    setSyncing(true);
    try { await api.post('/api/sync'); }
    catch (e) { console.error(e); }
    finally { setTimeout(() => setSyncing(false), 2000); }
  }

  return (
    <BrowserRouter>
      <div className="flex min-h-screen">
        <Sidebar user={user} onSync={handleSync} syncing={syncing} />
        <main className="flex-1 overflow-auto">
          <Routes>
            <Route path="/"          element={<Dashboard />} />
            <Route path="/hardware"  element={<Hardware user={user} />} />
            <Route path="/projects"  element={<Projects user={user} />} />
            <Route path="/agents"    element={<Agents user={user} />} />
            <Route path="/inventory" element={<Inventory user={user} />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
