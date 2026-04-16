import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, GitBranch, Users, Briefcase, FileText, Home,
  BarChart3, Trophy, DollarSign, Brain, Bell, Settings, LogOut, ChevronLeft
} from 'lucide-react';

const Sidebar = ({ user, onLogout, collapsed, setCollapsed }) => {
  const location = useLocation();
  const isActive = (path) => location.pathname === path;

  const mainNav = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/pipeline', label: 'Pipeline', icon: GitBranch, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/clientes', label: 'Clientes', icon: Users, roles: ['dono', 'gerente', 'corretor'] },
    { path: '/processos', label: 'Processos', icon: Briefcase, roles: ['dono', 'gerente', 'corretor'] },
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

  return (
    <aside
      className={`${collapsed ? 'w-20' : 'w-[220px]'} bg-[#0F172A] h-screen flex flex-col transition-all duration-300 flex-shrink-0`}
      data-testid="sidebar"
    >
      {/* Logo */}
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-5 h-16`}>
        {!collapsed && (
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white text-sm font-bold">IM</div>
            <span className="text-white font-semibold text-base tracking-tight">ImobCRM</span>
          </div>
        )}
        {collapsed && (
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white text-sm font-bold">IM</div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-slate-400 hover:text-white transition-colors"
          data-testid="toggle-sidebar"
        >
          <ChevronLeft className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
        {filteredMain.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link key={item.path} to={item.path} data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}>
              <div
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200 group relative ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-blue-400 rounded-r-full" />}
                <Icon className="w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.8} />
                {!collapsed && <span className="font-medium">{item.label}</span>}
                {active && !collapsed && <div className="ml-auto w-2 h-2 bg-blue-300 rounded-full" />}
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
            <Link key={item.path} to={item.path} data-testid={`nav-${item.label.toLowerCase()}`}>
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
