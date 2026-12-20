import React from 'react';
import { Activity, ShieldCheck, Wrench, GitCompare, FlaskConical, History, BookOpen, Info, ChevronLeft, ChevronRight, LayoutDashboard } from 'lucide-react';

export type PageId = 'overview' | 'monitoring' | 'recommendations' | 'gate' | 'validation' | 'simulation' | 'history' | 'methodology' | 'about';
interface SidebarProps { currentPage: PageId; onNavigate: (page: PageId) => void; isCollapsed: boolean; onToggleCollapse: () => void; }
const GROUPS: { title: string; items: { id: PageId; label: string; icon: React.ReactNode }[] }[] = [
  { title: 'Operations', items: [
    { id: 'overview', label: 'Engine Overview', icon: <LayoutDashboard /> },
    { id: 'monitoring', label: 'Engine Diagnostics', icon: <Activity /> },
    { id: 'recommendations', label: 'Maintenance Recommendations', icon: <Wrench /> },
  ] },
  { title: 'Assurance', items: [
    { id: 'gate', label: 'Reliability Assessment', icon: <ShieldCheck /> },
    { id: 'validation', label: 'Model Validation', icon: <GitCompare /> },
    { id: 'simulation', label: 'Fault Testing', icon: <FlaskConical /> },
  ] },
  { title: 'History', items: [{ id: 'history', label: 'Analysis History', icon: <History /> }] },
  { title: 'Information', items: [
    { id: 'methodology', label: 'How It Works', icon: <BookOpen /> },
    { id: 'about', label: 'About Project', icon: <Info /> },
  ] },
];
export const Sidebar: React.FC<SidebarProps> = ({ currentPage, onNavigate, isCollapsed, onToggleCollapse }) => (
  <aside className={`min-h-[calc(100vh-4rem)] bg-[#0a1422] border-r border-slate-800/80 flex flex-col transition-all duration-200 sticky top-16 z-30 ${isCollapsed ? 'w-16' : 'w-64'}`}>
    <nav className="py-5 px-3 space-y-5 overflow-y-auto flex-1">
      {GROUPS.map(group => <section key={group.title}>
        {!isCollapsed && <h2 className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500">{group.title}</h2>}
        <div className="space-y-1">{group.items.map(item => {
          const active = currentPage === item.id;
          return <button key={item.id} onClick={() => onNavigate(item.id)} title={isCollapsed ? item.label : undefined} className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${active ? 'bg-cyan-950/70 text-cyan-200 border border-cyan-800/60' : 'text-slate-400 border border-transparent hover:text-slate-100 hover:bg-slate-800/60'}`}>
            <span className={active ? 'text-cyan-400' : 'text-slate-500'}>{React.cloneElement(item.icon as React.ReactElement, { className: 'w-4 h-4' })}</span>{!isCollapsed && <span className="truncate">{item.label}</span>}
          </button>;
        })}</div>
      </section>)}
    </nav>
    <div className="p-3 border-t border-slate-800/80 flex items-center"><span className="text-[10px] text-slate-500">{!isCollapsed && 'NASA C-MAPSS FD001'}</span><button onClick={onToggleCollapse} className="ml-auto p-1.5 rounded text-slate-500 hover:text-slate-200" title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}</button></div>
  </aside>
);
