import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, GitBranch, Users, Handshake, FileText, Home,
  BarChart3, Trophy, DollarSign, Brain, Bell, Settings, LogOut, ChevronLeft, X, CalendarDays
} from 'lucide-react';

const Sidebar = ({ user, onLogout, collapsed, setCollapsed, onNavClick }) => {
  const location = useLocation();
  const isActive = (path) => location.pathname === path || (path === '/negocios' && location.pathname.startsWith('/negocios/'));

  const mainNav = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/pipeline', label: 'Pipeline', icon: GitBranch, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/agenda', label: 'Agenda', icon: CalendarDays, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/negocios', label: 'Negócios', icon: Handshake, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/documentos', label: 'Documentos', icon: FileText, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/imoveis', label: 'Imóveis', icon: Home, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/relatorios', label: 'Relatórios', icon: BarChart3, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/ranking', label: 'Ranking', icon: Trophy, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/comissoes', label: 'Comissões', icon: DollarSign, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/coach', label: 'Coach IA', icon: Brain, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/equipe', label: 'Equipe', icon: Users, roles: ['dono', 'gerente'] },
  ];

  const bottomNav = [
    { path: '/notificacoes', label: 'Notificações', icon: Bell },
    { path: '/configuracoes', label: 'Configurações', icon: Settings },
  ];

  const filteredMain = mainNav.filter(item => item.roles.includes(user?.role));

  const handleNavClick = () => {
    if (onNavClick) onNavClick();
  };

  return (
    <aside
      className={`${collapsed ? 'w-20' : 'w-[220px]'} bg-[#0F172A] h-screen flex flex-col transition-all duration-300 flex-shrink-0`}
      data-testid="sidebar"
    >
      {/* Logo */}
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-5 h-16`}>
        {!collapsed && (
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Simpler" className="w-8 h-8 rounded-lg object-contain bg-white p-0.5" />
            <span className="text-white font-semibold text-base tracking-tight">Simpler</span>
          </div>
        )}
        {collapsed && (
          <img src="/logo.png" alt="Simpler" className="w-8 h-8 rounded-lg object-contain bg-white p-0.5" />
        )}
        {/* Close button on mobile, collapse on desktop */}
        <button
          onClick={() => { if (window.innerWidth < 1024 && onNavClick) onNavClick(); else setCollapsed(!collapsed); }}
          className="text-slate-400 hover:text-white transition-colors"
          data-testid="toggle-sidebar"
        >
          {window.innerWidth < 1024 ? (
            <X className="w-5 h-5 lg:hidden" />
          ) : (
            <ChevronLeft className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
          )}
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
        {filteredMain.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link key={item.path} to={item.path} onClick={handleNavClick} data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}>
              <div
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 group relative ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-blue-400 rounded-r-full" />}
                <Icon className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.8} />
                {!collapsed && <span className="font-medium truncate">{item.label}</span>}
                {active && !collapsed && <div className="ml-auto w-2 h-2 bg-blue-300 rounded-full flex-shrink-0" />}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Navigation */}
      <div className="px-3 py-2 border-t border-white/10 space-y-0.5">
        {bottomNav.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.path} to={item.path} onClick={handleNavClick} data-testid={`nav-${item.label.toLowerCase()}`}>
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-all duration-200">
                <Icon className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.8} />
                {!collapsed && <span className="font-medium">{item.label}</span>}
              </div>
            </Link>
          );
        })}
        <button
          onClick={onLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-400 hover:text-red-400 hover:bg-white/5 transition-all duration-200 w-full"
          data-testid="logout-button"
        >
          <LogOut className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.8} />
          {!collapsed && <span className="font-medium">Sair</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
