import React from 'react';
import { Search, Bell } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';

const Header = ({ user }) => {
  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 flex-shrink-0" data-testid="header">
      <div className="flex items-center gap-4 flex-1">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar leads, clientes, imóveis..."
            className="pl-10 h-10 bg-slate-50 border-slate-200 rounded-lg text-sm focus:ring-blue-500/20 focus:border-blue-500"
            data-testid="search-input"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors" data-testid="notifications-bell">
          <Bell className="w-5 h-5" strokeWidth={1.8} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
          <div className="text-right">
            <p className="text-sm font-medium text-slate-900">{user?.name || 'Administrador'}</p>
            <p className="text-xs text-slate-500 capitalize">{user?.role || 'admin'}</p>
          </div>
          <Avatar className="w-9 h-9 bg-blue-600">
            <AvatarFallback className="bg-blue-600 text-white text-sm font-semibold">
              {(user?.name || 'A').charAt(0)}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
};

export default Header;
