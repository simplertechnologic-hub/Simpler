import React from 'react';
import { Search, Bell, Menu } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';

const Header = ({ user, onMenuClick }) => {
  return (
    <header className="h-14 lg:h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 flex-shrink-0" data-testid="header">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {/* Mobile hamburger */}
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          data-testid="mobile-menu-btn"
        >
          <Menu className="w-5 h-5" strokeWidth={1.8} />
        </button>

        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-2">
          <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center text-white text-[10px] font-bold">IM</div>
          <span className="text-sm font-semibold text-slate-900">ImobCRM</span>
        </div>

        {/* Search - hidden on mobile */}
        <div className="relative w-full max-w-md hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Buscar leads, clientes, imóveis..."
            className="pl-10 h-10 bg-slate-50 border-slate-200 rounded-lg text-sm focus:ring-blue-500/20 focus:border-blue-500"
            data-testid="search-input"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 lg:gap-4">
        <button className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors" data-testid="notifications-bell">
          <Bell className="w-5 h-5" strokeWidth={1.8} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </button>

        <div className="flex items-center gap-2 lg:gap-3 pl-2 lg:pl-4 border-l border-slate-200">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-slate-900 truncate max-w-[120px]">{user?.name || 'Admin'}</p>
            <p className="text-xs text-slate-500 capitalize">{user?.role || 'dono'}</p>
          </div>
          <Avatar className="w-8 h-8 lg:w-9 lg:h-9 bg-blue-600">
            <AvatarFallback className="bg-blue-600 text-white text-xs lg:text-sm font-semibold">
              {(user?.name || 'A').charAt(0)}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  );
};

export default Header;
