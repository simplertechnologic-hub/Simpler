import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, Menu } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { notificationsAPI } from '@/services/api';

const Header = ({ user, onMenuClick }) => {
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const navigate = useNavigate();

  const load = async () => {
    try {
      const [staleRes, feedRes] = await Promise.all([
        notificationsAPI.get(),
        notificationsAPI.feed().catch(() => ({ data: { notifications: [], unread: 0 } })),
      ]);
      const stale = (staleRes.data.notifications || []).map(n => ({ ...n, _source: 'stale' }));
      const inbox = (feedRes.data.notifications || []).map(n => ({
        id: n.id, type: n.event_type, lead_id: n.lead_id, lead_name: n.lead_name,
        urgency: n.read ? 'normal' : 'medium', message: n.message, _source: 'inbox', read: n.read
      }));
      const combined = [...inbox, ...stale];
      setNotifs(combined);
      setCount((staleRes.data.count || 0) + (feedRes.data.unread || 0));
    } catch (e) { /* silent */ }
  };

  useEffect(() => {
    load();
    const iv = setInterval(load, 60000); // refresh every 60s
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    if (open) document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  const urgencyDot = (u) => u === 'high' ? 'bg-red-500' : u === 'medium' ? 'bg-amber-500' : 'bg-blue-500';

  return (
    <header className="h-14 lg:h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 flex-shrink-0" data-testid="header">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          data-testid="mobile-menu-btn"
        >
          <Menu className="w-5 h-5" strokeWidth={1.8} />
        </button>

        <div className="lg:hidden flex items-center gap-2">
          <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center text-white text-[10px] font-bold">IM</div>
          <span className="text-sm font-semibold text-slate-900">ImobCRM</span>
        </div>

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
        <div className="relative" ref={ref}>
          <button
            onClick={() => setOpen(v => !v)}
            className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            data-testid="notifications-bell"
            aria-label="Notificações"
          >
            <Bell className="w-5 h-5" strokeWidth={1.8} />
            {count > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center" data-testid="notification-count">
                {count > 99 ? '99+' : count}
              </span>
            )}
          </button>
          {open && (
            <div className="absolute right-0 mt-2 w-80 max-h-96 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden" data-testid="notifications-dropdown">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">Notificações</span>
                <span className="text-[10px] text-slate-400">{count} pendente(s)</span>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifs.length === 0 && (
                  <p className="px-4 py-8 text-xs text-slate-400 text-center">Nenhuma notificação — tudo em dia!</p>
                )}
                {notifs.map((n) => (
                  <button
                    key={`${n._source}-${n.id}`}
                    onClick={async () => {
                      if (n._source === 'inbox' && !n.read) {
                        try { await notificationsAPI.markRead(n.id); } catch (e) { /* silent */ }
                      }
                      setOpen(false);
                      navigate('/notificacoes', { state: { selectedId: n.id } });
                      load();
                    }}
                    className="w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-slate-50 border-b border-slate-100 last:border-0 transition-colors"
                    data-testid={`notification-${n.id}`}
                  >
                    <span className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${urgencyDot(n.urgency)}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{n.lead_name || '—'}</p>
                      <p className="text-xs text-slate-500">{n.message}</p>
                    </div>
                  </button>
                ))}
              </div>
              <button
                onClick={() => { setOpen(false); navigate('/notificacoes'); }}
                className="w-full px-4 py-2 text-xs font-medium text-blue-600 hover:bg-blue-50 border-t border-slate-100 text-center transition-colors"
                data-testid="see-all-notifications"
              >
                Ver todas as notificações
              </button>
            </div>
          )}
        </div>

        <button
          onClick={() => navigate('/perfil')}
          className="flex items-center gap-2 lg:gap-3 pl-2 lg:pl-4 border-l border-slate-200 hover:opacity-80 transition-opacity"
          data-testid="header-profile-btn"
          aria-label="Perfil"
        >
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-slate-900 truncate max-w-[120px]">{user?.name || 'Admin'}</p>
            <p className="text-xs text-slate-500 capitalize">{user?.role || 'dono'}</p>
          </div>
          <Avatar className="w-8 h-8 lg:w-9 lg:h-9 bg-blue-600">
            {user?.avatar && <AvatarImage src={user.avatar} alt={user.name} />}
            <AvatarFallback className="bg-blue-600 text-white text-xs lg:text-sm font-semibold">
              {(user?.name || 'A').charAt(0)}
            </AvatarFallback>
          </Avatar>
        </button>
      </div>
    </header>
  );
};

export default Header;
