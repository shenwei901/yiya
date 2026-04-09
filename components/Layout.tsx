import React, { useState } from 'react';
import { ViewType } from '../types';
import { ICONS, PROJECTS } from '../constants';

interface LayoutProps {
  children: React.ReactNode;
  activeView: ViewType;
  setActiveView: (view: ViewType) => void;
  currentProjectId: string;
  onProjectChange: (id: string) => void;
  currentProject?: any;
}

const Layout: React.FC<LayoutProps> = ({ children, activeView, setActiveView, currentProjectId, onProjectChange }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const currentProject = PROJECTS.find(p => p.id === currentProjectId) || PROJECTS[0];

  // 怡芽项目导航项
  const yiyaNavItems = [
    { id: 'dashboard', label: '核心仪表盘', icon: ICONS.Dashboard },
    { id: 'import', label: '数据导入', icon: ICONS.Import },
    { id: 'costs', label: '成本与返利', icon: ICONS.Currency },
    { id: 'profit-table', label: '汇总利润表', icon: ICONS.Table },
    { id: 'settings', label: '系统配置', icon: ICONS.Settings },
  ];

  // 未来女王项目导航项（按用户要求的顺序）
  const futureQueenNavItems = [
    { id: 'dashboard', label: '利润仪表盘', icon: ICONS.Dashboard },
    { id: 'shop-data', label: '店铺数据', icon: ICONS.Table },
    { id: 'promotion-data', label: '推广数据', icon: ICONS.Dashboard },
    { id: 'new-profit-data', label: '新毛利数据', icon: ICONS.Currency },
    { id: 'daily-profit', label: '每日系统毛利', icon: ICONS.Table },
    { id: 'import', label: '数据导入', icon: ICONS.Import },
    { id: 'future-queen-import', label: '未来女王上传', icon: ICONS.Import },
    { id: 'settings', label: '系统配置', icon: ICONS.Settings },
  ];

  // 根据当前项目选择导航项
  const navItems = currentProjectId === 'future_queen' ? futureQueenNavItems : yiyaNavItems;

  const handleNavClick = (view: ViewType) => {
    setActiveView(view);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 relative">
      {/* Mobile Backdrop */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar - Drawer on Mobile, Fixed on Desktop */}
      <aside className={`
        fixed inset-y-0 left-0 w-72 bg-gradient-to-b from-slate-900 to-slate-800 text-white flex flex-col z-50 transition-transform duration-300 transform
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:relative lg:translate-x-0 lg:flex
      `}>
        <div className="p-8">
          <div className="flex items-center space-x-3">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300 bg-${currentProject.color}-600 shadow-${currentProject.color}-500/30 hover:shadow-${currentProject.color}-500/50 transform hover:scale-105`}>
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              </div>
            <div>
              <h1 className="text-2xl font-black bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent tracking-tight">
                E-Com Hub
              </h1>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{currentProject.name}</p>
            </div>
          </div>
        </div>
        
        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id as ViewType)}
              className={`w-full flex items-center px-5 py-4 text-sm font-bold rounded-2xl transition-all duration-300 transform hover:scale-[1.02] ${activeView === item.id ? `bg-gradient-to-r from-${currentProject.color}-600 to-${currentProject.color}-700 text-white shadow-xl` : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
              <item.icon className={`w-5 h-5 mr-4 ${activeView === item.id ? 'text-white' : 'text-slate-500'}`} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-slate-700/50">
          <div className="flex items-center space-x-4 px-2">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 flex items-center justify-center text-xs font-black text-indigo-400 uppercase shadow-lg">
              {currentProject.id.slice(0, 2)}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-black truncate text-slate-200">运营专家</p>
              <p className="text-[10px] text-slate-500 font-bold truncate uppercase">{currentProject.name}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden w-full">
        <header className="h-20 bg-white/90 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-6 lg:px-10 shrink-0 sticky top-0 z-30 shadow-sm">
          <div className="flex items-center">
            {/* Mobile Menu Trigger */}
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-3 mr-4 bg-slate-50 rounded-xl lg:hidden text-slate-600 hover:bg-slate-100 transition-all duration-200 transform hover:scale-105"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
            </button>
            <h2 className="text-lg lg:text-2xl font-black text-slate-800 tracking-tight">
              {navItems.find(i => i.id === activeView)?.label}
            </h2>
          </div>
          
          <div className="flex items-center space-x-4">
             {/* Project Switcher Component */}
             <div className="flex items-center bg-slate-50 rounded-2xl p-1 border border-slate-200 shadow-sm">
               {PROJECTS.map(proj => (
                 <button
                   key={proj.id}
                   onClick={() => onProjectChange(proj.id)}
                   className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 transform hover:scale-105 ${currentProjectId === proj.id ? `bg-gradient-to-r from-${proj.color}-600 to-${proj.color}-700 text-white shadow-md` : 'text-slate-400 hover:text-slate-600'}`}
                 >
                   {proj.name.split('项目')[0]}
                 </button>
               ))}
             </div>

             <div className="hidden md:flex items-center text-[10px] px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-600 font-black border border-emerald-100 shadow-sm uppercase tracking-wider">
               <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full mr-2 animate-pulse"></span>
               {currentProject.name} Active
             </div>
             
             <button className="p-2.5 text-slate-400 hover:text-indigo-600 transition-all duration-300 transform hover:scale-105">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
             </button>
          </div>
        </header>
        
        <div className="flex-1 overflow-y-auto p-4 lg:p-10 space-y-6">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
