import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Building2, LayoutDashboard, Users, Briefcase, FileText, Home, BarChart3, PieChart, UserCog, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const Sidebar = ({ user, onLogout }) => {
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'corretor'] },
    { path: '/clientes', label: 'Clientes', icon: Users, roles: ['admin', 'corretor'] },
    { path: '/processos', label: 'Processos', icon: Briefcase, roles: ['admin', 'corretor'] },
    { path: '/documentos', label: 'Documentos', icon: FileText, roles: ['admin', 'corretor'] },
    { path: '/imoveis', label: 'Imóveis', icon: Home, roles: ['admin', 'corretor'] },
    { path: '/meu-relatorio', label: 'Meu Relatório', icon: BarChart3, roles: ['corretor'] },
    { path: '/relatorio-geral', label: 'Relatório Geral', icon: PieChart, roles: ['admin'] },
    { path: '/usuarios', label: 'Usuários', icon: UserCog, roles: ['admin'] },
  ];

  const filteredNavItems = navItems.filter(item => item.roles.includes(user.role));

  return (
    <aside className="w-64 bg-white border-r border-slate-200 h-screen flex flex-col" data-testid="sidebar">
      <div className="p-6 flex items-center gap-3">
        <div className="p-2 bg-emerald-600 rounded-lg">
          <Building2 className="w-6 h-6 text-white" strokeWidth={1.5} />
        </div>
        <h1 className="text-2xl font-bold text-slate-900" style={{ fontFamily: 'Outfit' }}>Haus CRM</h1>
      </div>
      
      <Separator className="bg-slate-200" />
      
      <nav className="flex-1 p-4 space-y-1">
        {filteredNavItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link key={item.path} to={item.path} data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}>
              <Button
                variant="ghost"
                className={`w-full justify-start gap-3 h-11 transition-all duration-200 ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-l-4 border-emerald-600'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={1.5} />
                <span className="text-sm font-medium">{item.label}</span>
              </Button>
            </Link>
          );
        })}
      </nav>

      <Separator className="bg-slate-200" />

      <div className="p-4 space-y-3">
        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
          <Avatar className="w-10 h-10">
            <AvatarImage src="https://images.unsplash.com/photo-1576558656222-ba66febe3dec?w=100&h=100&fit=crop" />
            <AvatarFallback className="bg-emerald-600 text-white">{user.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">{user.name}</p>
            <p className="text-xs text-slate-500 capitalize">{user.role}</p>
          </div>
        </div>
        <Button
          variant="outline"
          className="w-full justify-start gap-3 text-slate-600 hover:text-red-600 hover:bg-red-50 border-slate-200 transition-all duration-200"
          onClick={onLogout}
          data-testid="logout-button"
        >
          <LogOut className="w-4 h-4" strokeWidth={1.5} />
          <span className="text-sm">Sair</span>
        </Button>
      </div>
    </aside>
  );
};

export default Sidebar;