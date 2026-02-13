import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, BarChart3, ShieldAlert, Binary, Settings, BrainCircuit, Bell, MessageSquare, Activity, Search, Users, Globe, Layers, Wallet } from 'lucide-react';
import { useStore } from '../store/useStore';

const nav = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/r-factor', label: 'R-Factor', icon: BarChart3 },
  { path: '/screener', label: 'Screener (75+)', icon: Search },
  { path: '/technicals', label: 'Technicals', icon: Activity },
  { path: '/options', label: 'Options', icon: Binary },
  { path: '/sectors', label: 'Sector Rotation', icon: Layers },
  { path: '/risk', label: 'Risk Engine', icon: ShieldAlert },
  { path: '/portfolio', label: 'Advanced Portfolio', icon: Wallet },
  { path: '/guru-trades', label: 'Guru Trades', icon: Users },
  { path: '/economy', label: 'Economy', icon: Globe },
  { path: '/ai', label: 'AI Analyst', icon: BrainCircuit },
  { path: '/alerts', label: 'Alerts', icon: Bell },
  { path: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar() {
  const location = useLocation();
  const { sidebarCollapsed, toggleSidebar } = useStore();
  const alertCount = useStore(s => s.alerts.filter(a => !a.read).length);

  return (
    <div className={`${sidebarCollapsed ? 'w-16' : 'w-56'} bg-[#0d1221] border-r border-slate-800/50 flex flex-col transition-all duration-200`}>
      <div className="h-14 flex items-center justify-between px-3 border-b border-slate-800/50">
        {!sidebarCollapsed && (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
              <span className="text-xs font-black">Q</span>
            </div>
            <span className="font-bold text-sm tracking-tight">QUANT<span className="text-indigo-400">OS</span></span>
          </div>
        )}
        <button onClick={toggleSidebar} className="p-1 hover:bg-slate-800 rounded text-slate-500 text-xs">
          <MessageSquare className="w-4 h-4" />
        </button>
      </div>
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {nav.map(item => {
          const Icon = item.icon;
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-all relative
                ${active ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30' : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/50 border border-transparent'}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && <span className="font-medium">{item.label}</span>}
              {item.path === '/alerts' && alertCount > 0 && (
                <span className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 bg-red-500 text-[10px] font-bold rounded-full flex items-center justify-center">
                  {alertCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-slate-800/50">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[10px] font-bold">PM</div>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-300 truncate">Portfolio Mgr</p>
              <p className="text-[10px] text-slate-600">Institutional</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
