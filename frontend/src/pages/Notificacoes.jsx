import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bell, Clock, CheckCheck, MessageCircle, Calendar, Send, CheckCircle, FileText, ExternalLink } from 'lucide-react';
import { notificationsAPI } from '@/services/api';

const ICON_BY_TYPE = {
  activity_visit: Calendar,
  activity_proposal: Send,
  activity_closing: CheckCircle,
  stale_lead: Clock,
};

const COLOR_BY_TYPE = {
  activity_visit: 'bg-orange-50 text-orange-600 border-orange-200',
  activity_proposal: 'bg-purple-50 text-purple-600 border-purple-200',
  activity_closing: 'bg-emerald-50 text-emerald-600 border-emerald-200',
  stale_lead: 'bg-red-50 text-red-600 border-red-200',
  default: 'bg-slate-50 text-slate-600 border-slate-200',
};

const formatRelative = (iso) => {
  if (!iso) return '';
  const dt = new Date(iso);
  const diffMs = Date.now() - dt.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'agora mesmo';
  if (mins < 60) return `há ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `há ${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `há ${days}d`;
  return dt.toLocaleDateString('pt-BR');
};

const Notificacoes = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [inbox, setInbox] = useState([]);
  const [stale, setStale] = useState([]);
  const [selectedId, setSelectedId] = useState(location.state?.selectedId || null);

  const load = async () => {
    try {
      const [feedRes, staleRes] = await Promise.all([
        notificationsAPI.feed(),
        notificationsAPI.get(),
      ]);
      setInbox(feedRes.data.notifications || []);
      setStale(staleRes.data.notifications || []);
    } catch (e) { /* silent */ }
  };

  useEffect(() => { load(); }, []);

  const markAllRead = async () => {
    try {
      await Promise.all(inbox.filter(n => !n.read).map(n => notificationsAPI.markRead(n.id)));
      load();
    } catch (e) { /* silent */ }
  };

  const handleClick = async (n, isInbox) => {
    setSelectedId(n.id);
    if (isInbox && !n.read) {
      try { await notificationsAPI.markRead(n.id); load(); } catch (e) { /* silent */ }
    }
  };

  // Build a unified list (inbox first, then stale)
  const unified = [
    ...inbox.map(n => ({
      _kind: 'inbox', id: n.id, event_type: n.event_type, message: n.message, lead_id: n.lead_id,
      lead_name: n.lead_name, sender_name: n.sender_name, created_at: n.created_at, read: n.read
    })),
    ...stale.map(n => ({
      _kind: 'stale', id: n.id, event_type: 'stale_lead', message: n.message, lead_id: n.lead_id,
      lead_name: n.lead_name, sender_name: null, created_at: null, read: true,
      days_inactive: n.days_inactive, urgency: n.urgency, status: n.status
    })),
  ];
  const unreadCount = inbox.filter(n => !n.read).length;
  const selected = unified.find(n => n.id === selectedId) || unified[0];

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="notificacoes-title">Notificações</h1>
            <p className="text-sm text-slate-500 mt-0.5">{unified.length} total · {unreadCount} não lida(s)</p>
          </div>
          {unreadCount > 0 && (
            <Button size="sm" variant="outline" className="gap-1.5 h-8 text-xs" onClick={markAllRead} data-testid="mark-all-read-btn">
              <CheckCheck className="w-3.5 h-3.5" /> Marcar todas como lidas
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* List */}
          <Card className="border border-slate-200 shadow-sm lg:col-span-5">
            <CardContent className="p-0 max-h-[calc(100vh-220px)] overflow-y-auto">
              {unified.length === 0 && (
                <div className="py-16 text-center text-sm text-slate-400">
                  <Bell className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  Nenhuma notificação — tudo em dia!
                </div>
              )}
              {unified.map(n => {
                const Icon = ICON_BY_TYPE[n.event_type] || Bell;
                const color = COLOR_BY_TYPE[n.event_type] || COLOR_BY_TYPE.default;
                const isActive = selected?.id === n.id;
                return (
                  <button
                    key={`${n._kind}-${n.id}`}
                    onClick={() => handleClick(n, n._kind === 'inbox')}
                    className={`w-full text-left flex items-start gap-3 px-4 py-4 border-b border-slate-100 transition-colors ${isActive ? 'bg-blue-50' : 'hover:bg-slate-50'}`}
                    data-testid={`notification-item-${n.id}`}
                  >
                    <div className={`p-2 rounded-lg border flex-shrink-0 ${color}`}>
                      <Icon className="w-4 h-4" strokeWidth={1.8} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-slate-900 truncate">{n.lead_name || 'Sistema'}</p>
                        {!n.read && <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />}
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{n.message}</p>
                      <p className="text-[11px] text-slate-400 mt-1">{n.sender_name || '—'} · {formatRelative(n.created_at)}</p>
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* Detail */}
          <Card className="border border-slate-200 shadow-sm lg:col-span-7">
            <CardContent className="p-6">
              {!selected ? (
                <div className="py-16 text-center text-sm text-slate-400">Selecione uma notificação para ver o detalhe</div>
              ) : (
                <div className="space-y-4" data-testid="notification-detail">
                  <div className="flex items-start gap-3">
                    <div className={`p-3 rounded-xl border flex-shrink-0 ${COLOR_BY_TYPE[selected.event_type] || COLOR_BY_TYPE.default}`}>
                      {(() => {
                        const Icon = ICON_BY_TYPE[selected.event_type] || Bell;
                        return <Icon className="w-5 h-5" strokeWidth={1.8} />;
                      })()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className="text-lg font-bold text-slate-900">{selected.lead_name || 'Notificação'}</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {selected.sender_name ? `Enviado por ${selected.sender_name}` : 'Sistema'}
                        {selected.created_at ? ` · ${formatRelative(selected.created_at)}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                    <p className="text-base text-slate-800 leading-relaxed whitespace-pre-wrap">{selected.message}</p>
                    {selected._kind === 'stale' && (
                      <div className="mt-4 flex items-center gap-2 flex-wrap text-xs">
                        <span className="px-2 py-1 rounded-md bg-red-100 text-red-700 font-semibold">
                          {selected.days_inactive} dias sem interação
                        </span>
                        {selected.status && (
                          <span className="px-2 py-1 rounded-md bg-slate-200 text-slate-700 capitalize">
                            Etapa: {selected.status.replace('-', ' ')}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {selected.lead_id && (
                    <Button
                      className="bg-blue-600 hover:bg-blue-700 text-white gap-2"
                      onClick={() => navigate(`/negocios/${selected.lead_id}#observacoes`)}
                      data-testid="open-lead-btn"
                    >
                      <ExternalLink className="w-4 h-4" /> Abrir negócio
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default Notificacoes;
