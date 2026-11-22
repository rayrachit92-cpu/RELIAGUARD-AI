import React from 'react';
import {
  LayoutDashboard,
  Activity,
  ShieldCheck,
  TrendingDown,
  GitFork,
  FlaskConical,
  GitCompare,
  BarChart3,
  PieChart,
  FileText,
  BookOpen,
  Info,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export type PageId =
  | 'overview'
  | 'monitoring'
  | 'integrity'
  | 'prediction'
  | 'gate'
  | 'simulation'
  | 'lstm-vs-gru'
  | 'performance'
  | 'analytics'
  | 'reports'
  | 'methodology'
  | 'about';

interface SidebarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

const NAV_ITEMS: { id: PageId; label: string; icon: React.ReactNode; badge?: string }[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'monitoring', label: 'Engine Monitoring', icon: <Activity className="w-4 h-4" /> },
  { id: 'integrity', label: 'Sensor Integrity', icon: <ShieldCheck className="w-4 h-4" /> },
  { id: 'prediction', label: 'RUL Prediction', icon: <TrendingDown className="w-4 h-4" /> },
  { id: 'gate', label: 'Reliability Gate', icon: <GitFork className="w-4 h-4" />, badge: 'Core' },
  { id: 'simulation', label: 'Fault Simulation Lab', icon: <FlaskConical className="w-4 h-4" /> },
  { id: 'lstm-vs-gru', label: 'LSTM vs GRU', icon: <GitCompare className="w-4 h-4" /> },
  { id: 'performance', label: 'Model Performance', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'analytics', label: 'Analytics', icon: <PieChart className="w-4 h-4" /> },
  { id: 'reports', label: 'Reports', icon: <FileText className="w-4 h-4" /> },
  { id: 'methodology', label: 'Methodology', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'about', label: 'About Project', icon: <Info className="w-4 h-4" /> },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  isCollapsed,
  onToggleCollapse,
}) => {
  return (
    <aside
      className={`h-[calc(100vh-4rem)] bg-aerospace-950/90 border-r border-slate-800/80 backdrop-blur-md flex flex-col justify-between transition-all duration-300 sticky top-16 z-30 ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Navigation List */}
      <div className="py-4 px-2 space-y-1 overflow-y-auto">
        {!isCollapsed && (
          <div className="px-3 pb-2 text-[10px] font-mono uppercase tracking-wider text-slate-500">
            SYSTEM NAVIGATION
          </div>
        )}

        {NAV_ITEMS.map((item) => {
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-mono transition-all text-left group ${
                isActive
                  ? 'bg-cyan-950/80 border border-cyan-500/40 text-cyan-300 shadow-glow-cyan font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border border-transparent'
              }`}
            >
              <span
                className={`transition-colors ${
                  isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-cyan-400'
                }`}
              >
                {item.icon}
              </span>

              {!isCollapsed && (
                <div className="flex-1 flex items-center justify-between">
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <span className="text-[9px] px-1.5 py-0.2 rounded font-bold uppercase bg-cyan-900/60 text-cyan-300 border border-cyan-500/30">
                      {item.badge}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer / Collapse Toggle */}
      <div className="p-3 border-t border-slate-800/80 flex items-center justify-between">
        {!isCollapsed && (
          <div className="text-[10px] font-mono text-slate-500">
            <span>NASA C-MAPSS FD001</span>
          </div>
        )}
        <button
          onClick={onToggleCollapse}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors ml-auto"
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  );
};
