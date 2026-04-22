import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Users, PhoneCall, Eye, CheckCircle, Clock, TrendingUp, Filter, MessageCircle, Calendar, Send, UserPlus, RefreshCw, FileText, X } from 'lucide-react';
import { statsAPI, leadsAPI, activitiesAPI, dashboardAPI, rankingAPI } from '@/services/api';
import { formatBRL } from '@/lib/format';

const actIcons = {
  call: PhoneCall,
  whatsapp: MessageCircle,
  visit: Calendar,
  note: FileText,
  proposal: Send,
  closing: CheckCircle,
};

const StatCard = ({ title, value, icon: Icon, trend, iconBg, iconColor, onClick }) => (
  <Card
    className={`border border-slate-200 shadow-sm hover:shadow-md transition-all ${onClick ? 'cursor-pointer hover:border-blue-300 hover:-translate-y-0.5' : ''}`}
    data-testid={`stat-${title.toLowerCase().replace(/\s+/g, '-')}`}
    onClick={onClick}
  >
    <CardContent className="p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2.5 rounded-xl ${iconBg}`}>
          <Icon className={`w-5 h-5 ${iconColor}`} strokeWidth={1.8} />
        </div>
        {trend && (
          <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
            <TrendingUp className="w-3 h-3" /> {trend}
          </span>
        )}
      </div>
      <div className="text-3xl font-bold text-slate-900 tracking-tight">{value}</div>
      <p className="text-sm text-slate-500 mt-1">{title}</p>
    </CardContent>
  </Card>
);

// Trapezoidal SVG-style funnel — CSS only, no library
const SalesFunnel = ({ funnel }) => {
  if (!funnel || funnel.length === 0) return <div className="text-center py-8 text-slate-400 text-sm">Sem dados ainda</div>;
  const max = Math.max(...funnel.map(f => f.count), 1);
  const colors = ['#3B82F6', '#F59E0B', '#F97316', '#8B5CF6', '#10B981'];
  const totalLeads = funnel[0]?.count || 1;
  return (
    <div className="space-y-0.5" data-testid="sales-funnel">
      {funnel.map((f, i) => {
        // Top/bottom width ratios for trapezoid
        const topRatio = f.count / max;
        const nextCount = funnel[i + 1]?.count ?? Math.max(f.count * 0.5, 1);
        const bottomRatio = Math.min(nextCount / max, topRatio);
        const topW = Math.max(topRatio * 100, 25);
        const bottomW = Math.max(bottomRatio * 100, 20);
        const topInset = (100 - topW) / 2;
        const bottomInset = (100 - bottomW) / 2;
        const pctOverall = totalLeads > 0 ? ((f.count / totalLeads) * 100).toFixed(1) : 0;
        return (
          <div key={f.stage} className="relative flex items-center gap-3">
            <div className="flex-1 relative h-12">
              <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="w-full h-full">
                <polygon
                  points={`${topInset},0 ${100 - topInset},0 ${100 - bottomInset},40 ${bottomInset},40`}
                  fill={colors[i]}
                  style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.1))' }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center text-white">
                  <div className="text-[11px] font-semibold leading-tight">{f.label}</div>
                  <div className="text-sm font-bold leading-tight">{f.count.toLocaleString('pt-BR')}</div>
                </div>
              </div>
            </div>
            <div className="w-16 text-right">
              <div className="text-sm font-bold text-slate-900">{pctOverall}%</div>
              {f.conversion_from_prev !== null && (
                <div className="text-[10px] text-slate-500">conv. {f.conversion_from_prev}%</div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const Dashboard = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total_leads: 0, em_contato: 0, visitas: 0, fechados: 0 });
  const [leads, setLeads] = useState([]);
  const [funnel, setFunnel] = useState([]);
  const [stageCounts, setStageCounts] = useState([]);
  const [weekly, setWeekly] = useState([]);
  const [feed, setFeed] = useState([]);
  const [ranking, setRanking] = useState([]);
  const [leadsModal, setLeadsModal] = useState(null); // { status, label }
  const pollRef = useRef(null);

  const loadRealtime = async () => {
    try {
      const [feedRes, statsRes, funnelRes, stageRes] = await Promise.all([
        activitiesAPI.getRecent(15),
        statsAPI.get(),
        dashboardAPI.funnel(),
        dashboardAPI.leadsByStage(),
      ]);
      setFeed(feedRes.data);
      setStats(statsRes.data);
      setFunnel(funnelRes.data.funnel || []);
      setStageCounts(stageRes.data.stages || []);
    } catch (e) { /* silent */ }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, leadsRes, funnelRes, stageRes, weeklyRes, feedRes, rankRes] = await Promise.all([
          statsAPI.get(),
          leadsAPI.getAll(),
          dashboardAPI.funnel(),
          dashboardAPI.leadsByStage(),
          dashboardAPI.weekly(),
          activitiesAPI.getRecent(15),
          rankingAPI.get().catch(() => ({ data: { ranking: [] } })),
        ]);
        setStats(statsRes.data);
        setLeads(leadsRes.data);
        setFunnel(funnelRes.data.funnel || []);
        setStageCounts(stageRes.data.stages || []);
        setWeekly(weeklyRes.data.days || []);
        setFeed(feedRes.data || []);
        setRanking(rankRes.data.ranking || []);
      } catch (e) { console.error('Dashboard fetch error:', e); }
    };
    fetchData();
    // Realtime polling every 10s for activity feed + stage counts
    pollRef.current = setInterval(loadRealtime, 10000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  // Origem distribution from real leads (distinct colors per origin)
  const originMap = {};
  leads.forEach(l => {
    const o = (l.origin || 'outros').charAt(0).toUpperCase() + (l.origin || 'outros').slice(1);
    originMap[o] = (originMap[o] || 0) + 1;
  });
  const origemColors = {
    'Whatsapp':  '#22C55E',  // green (WhatsApp brand)
    'Site':      '#3B82F6',  // blue
    'Indicacao': '#A855F7',  // purple
    'Indicação': '#A855F7',
    'Portal':    '#F97316',  // orange
    'Instagram': '#EC4899',  // pink
    'Facebook':  '#0EA5E9',  // cyan
    'Email':     '#EAB308',  // yellow
    'Outros':    '#64748B',  // slate
  };
  const fallback = ['#6366F1', '#14B8A6', '#D946EF', '#F43F5E', '#84CC16'];
  const origemData = Object.entries(originMap).map(([name, value], i) => ({
    name, value,
    color: origemColors[name] || fallback[i % fallback.length],
  }));

  // "Leads por Etapa" uses non-cumulative status counts — each lead counted once in its CURRENT stage
  const leadsEtapaData = stageCounts.map(s => ({ name: s.label, value: s.count }));

  const formatTime = (iso) => {
    if (!iso) return '';
    const dt = new Date(iso);
    const diffMs = Date.now() - dt.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'agora';
    if (mins < 60) return `há ${mins} min`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `há ${hrs}h`;
    return dt.toLocaleDateString('pt-BR');
  };

  const rankColors = ['#F59E0B', '#94A3B8', '#B45309'];

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="dashboard-title">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Visão geral da operação</p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-6">
          <StatCard
            title="Total Leads" value={String(stats.total_leads)} icon={Users} trend="+12%"
            iconBg="bg-blue-50" iconColor="text-blue-600"
            onClick={() => navigate('/pipeline')}
          />
          <StatCard
            title="Em Atendimento" value={String(stats.em_contato)} icon={PhoneCall} trend="+5%"
            iconBg="bg-emerald-50" iconColor="text-emerald-600"
            onClick={() => setLeadsModal({ status: 'atendimento', label: 'Em Atendimento' })}
          />
          <StatCard
            title="Visitas" value={String(stats.visitas)} icon={Eye} trend="+18%"
            iconBg="bg-amber-50" iconColor="text-amber-600"
            onClick={() => setLeadsModal({ status: 'visita', label: 'Visitas' })}
          />
          <StatCard
            title="Fechados" value={String(stats.fechados)} icon={CheckCircle} trend="+2%"
            iconBg="bg-green-50" iconColor="text-green-600"
            onClick={() => setLeadsModal({ status: 'fechado', label: 'Fechados' })}
          />
        </div>

        {/* Sales Funnel (NEW) + Origem */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <Card className="border border-slate-200 shadow-sm" data-testid="sales-funnel-card">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Filter className="w-4 h-4 text-blue-600" /> Funil de Vendas
              </CardTitle>
              <span className="text-[11px] text-slate-400 font-medium">
                {user?.role === 'dono' ? 'Visão empresa' : user?.role === 'gerente' ? 'Visão equipe' : 'Seus leads'}
              </span>
            </CardHeader>
            <CardContent className="pt-2 pb-5">
              <SalesFunnel funnel={funnel} />
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm" data-testid="origem-leads-chart">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900">Origem dos Leads</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={210}>
                <PieChart>
                  <Pie data={origemData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" strokeWidth={3} stroke="#fff">
                    {origemData.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.color} />))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex items-center justify-center gap-4 mt-2 flex-wrap">
                {origemData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-xs text-slate-600">{item.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Leads por Etapa + Ranking */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <Card className="border border-slate-200 shadow-sm" data-testid="leads-etapa-chart">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold text-slate-900">Leads por Etapa</CardTitle>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
              </span>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={leadsEtapaData} barSize={36}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                  <Bar dataKey="value" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm" data-testid="ranking-sidebar">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900">Ranking de Corretores</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {ranking.length === 0 && <p className="text-xs text-slate-400 text-center py-4">Sem vendas neste mês</p>}
                {ranking.map((broker, i) => (
                  <div key={broker.broker_id || i} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0" style={{ backgroundColor: rankColors[i] || '#64748B' }}>{i + 1}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{broker.broker_name}</p>
                      <p className="text-xs text-slate-500">{broker.sales_count} vendas · {formatBRL(broker.total_vgv || 0)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Weekly Activity — REAL data (visitas, propostas, fechamentos) */}
        <Card className="border border-slate-200 shadow-sm mb-6" data-testid="weekly-chart">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold text-slate-900">Atividades da Semana (últimos 7 dias)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={weekly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area type="monotone" dataKey="visits" name="Visitas" stroke="#F97316" fill="#FED7AA" strokeWidth={2} />
                <Area type="monotone" dataKey="proposals" name="Propostas" stroke="#8B5CF6" fill="#DDD6FE" strokeWidth={2} />
                <Area type="monotone" dataKey="closings" name="Fechamentos" stroke="#10B981" fill="#A7F3D0" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Recent Activities — REAL-TIME (polling 10s) */}
        <Card className="border border-slate-200 shadow-sm" data-testid="recent-activities">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
              Atividades Recentes
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Tempo real
              </span>
            </CardTitle>
            <button onClick={loadRealtime} className="text-slate-400 hover:text-slate-600" data-testid="refresh-feed-btn" aria-label="Atualizar">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </CardHeader>
          <CardContent>
            <div className="space-y-0">
              {feed.length === 0 && <p className="text-xs text-slate-400 text-center py-6">Sem atividades ainda</p>}
              {feed.map((a, idx) => {
                const Icon = actIcons[a.activity_type] || Clock;
                return (
                  <div key={a.id || idx} className="flex items-start gap-4 py-3.5 border-b border-slate-100 last:border-0" data-testid={`feed-item-${idx}`}>
                    <div className="p-2 bg-slate-100 rounded-full flex-shrink-0 mt-0.5">
                      <Icon className="w-4 h-4 text-slate-500" strokeWidth={1.8} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-900">{a.description}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {a.broker_name} {a.lead_name ? <>· <span className="text-blue-600 font-medium">{a.lead_name}</span></> : null} · {formatTime(a.created_at)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Leads by status modal (triggered by interactive stat cards) */}
      <Dialog open={!!leadsModal} onOpenChange={(o) => !o && setLeadsModal(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col" data-testid="leads-status-modal">
          <DialogHeader>
            <div className="flex items-center justify-between pr-6">
              <DialogTitle className="flex items-center gap-2">
                {leadsModal?.label}
                <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
                  {leads.filter(l => l.status === leadsModal?.status).length}
                </Badge>
              </DialogTitle>
            </div>
          </DialogHeader>
          <div className="overflow-y-auto -mx-6 px-6 divide-y divide-slate-100">
            {leads.filter(l => l.status === leadsModal?.status).length === 0 ? (
              <div className="text-center py-10 text-sm text-slate-400">Nenhum lead nesta etapa</div>
            ) : (
              leads.filter(l => l.status === leadsModal?.status).map(l => (
                <Link
                  key={l.id}
                  to={`/negocios/${l.id}`}
                  onClick={() => setLeadsModal(null)}
                  className="flex items-center justify-between py-3 hover:bg-slate-50 -mx-2 px-2 rounded-md transition"
                  data-testid={`modal-lead-${l.id}`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{l.name}</p>
                    <p className="text-xs text-slate-500 truncate">{l.property_interest || '—'} · {l.phone || 'sem telefone'}</p>
                  </div>
                  <div className="text-right flex-shrink-0 ml-3">
                    {l.value ? <p className="text-xs font-semibold text-slate-700">{formatBRL(l.value)}</p> : null}
                    <p className="text-[10px] text-slate-400">{l.origin || '—'}</p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default Dashboard;
