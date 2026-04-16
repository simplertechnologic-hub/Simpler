import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Users, PhoneCall, Eye, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import { statsAPI, leadsAPI, salesAPI } from '@/services/api';

const leadsEtapaData = [
  { name: 'Novo Lead', value: 3 },
  { name: 'Em Contato', value: 2 },
  { name: 'Visita', value: 2 },
  { name: 'Proposta', value: 2 },
  { name: 'Fechado', value: 1 },
];

const origemData = [
  { name: 'WhatsApp', value: 45, color: '#3B82F6' },
  { name: 'Site', value: 25, color: '#60A5FA' },
  { name: 'Indicação', value: 20, color: '#10B981' },
  { name: 'Portal', value: 10, color: '#F59E0B' },
];

const weeklyData = [
  { day: 'Seg', value: 3 },
  { day: 'Ter', value: 4 },
  { day: 'Qua', value: 6 },
  { day: 'Qui', value: 4 },
  { day: 'Sex', value: 3 },
  { day: 'Sáb', value: 2 },
  { day: 'Dom', value: 1 },
];

const rankingCorretores = [
  { pos: 1, name: 'Ana Rodrigues', leads: 4, conversions: 2, rate: '50%', color: '#F59E0B' },
  { pos: 2, name: 'Pedro Santos', leads: 3, conversions: 1, rate: '33%', color: '#94A3B8' },
  { pos: 3, name: 'Maria Oliveira', leads: 2, conversions: 0, rate: '0%', color: '#B45309' },
];

const recentActivities = [
  { text: 'Lead recebido via WhatsApp - IA', author: 'Sistema', date: '15/04/2026', icon: Clock },
  { text: 'Ligação realizada, cliente interessado em visita', author: 'Ana Rodrigues', date: '15/04/2026', icon: Clock },
  { text: 'Visita agendada para 16/04 às 14h', author: 'Pedro Santos', date: '14/04/2026', icon: Clock },
  { text: 'Cliente enviou proposta de R$ 450.000', author: 'Maria Oliveira', date: '12/04/2026', icon: Clock },
  { text: 'Lead fechado! Venda concluída.', author: 'Pedro Santos', date: '10/04/2026', icon: Clock },
];

const StatCard = ({ title, value, icon: Icon, trend, iconBg, iconColor }) => (
  <Card className="border border-slate-200 shadow-sm hover:shadow-md transition-shadow" data-testid={`stat-${title.toLowerCase().replace(/\s+/g, '-')}`}>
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

const Dashboard = ({ user, onLogout }) => {
  const [stats, setStats] = useState({ total_leads: 0, em_contato: 0, visitas: 0, fechados: 0 });
  const [leads, setLeads] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, leadsRes] = await Promise.all([statsAPI.get(), leadsAPI.getAll()]);
        setStats(statsRes.data);
        setLeads(leadsRes.data);
      } catch (e) { console.error('Dashboard fetch error:', e); }
    };
    fetchData();
  }, []);

  // Compute leads by stage from real data
  const stageMap = { 'novo-lead': 0, 'contato': 0, 'visita': 0, 'proposta': 0, 'fechado': 0 };
  const originMap = {};
  leads.forEach(l => {
    stageMap[l.status] = (stageMap[l.status] || 0) + 1;
    const o = (l.origin || 'outros').charAt(0).toUpperCase() + (l.origin || 'outros').slice(1);
    originMap[o] = (originMap[o] || 0) + 1;
  });

  const leadsEtapaData = [
    { name: 'Novo Lead', value: stageMap['novo-lead'] },
    { name: 'Em Contato', value: stageMap['contato'] },
    { name: 'Visita', value: stageMap['visita'] },
    { name: 'Proposta', value: stageMap['proposta'] },
    { name: 'Fechado', value: stageMap['fechado'] },
  ];

  const origemColors = { 'Whatsapp': '#3B82F6', 'Site': '#60A5FA', 'Indicacao': '#10B981', 'Portal': '#F59E0B' };
  const origemData = Object.entries(originMap).map(([name, value]) => ({
    name, value, color: origemColors[name] || '#64748B'
  }));
  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="dashboard-title">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Visão geral da operação</p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-6">
          <StatCard title="Total Leads" value={String(stats.total_leads)} icon={Users} trend="+12%" iconBg="bg-blue-50" iconColor="text-blue-600" />
          <StatCard title="Em Contato" value={String(stats.em_contato)} icon={PhoneCall} trend="+5%" iconBg="bg-emerald-50" iconColor="text-emerald-600" />
          <StatCard title="Visitas" value={String(stats.visitas)} icon={Eye} trend="+18%" iconBg="bg-amber-50" iconColor="text-amber-600" />
          <StatCard title="Fechados" value={String(stats.fechados)} icon={CheckCircle} trend="+2%" iconBg="bg-green-50" iconColor="text-green-600" />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {/* Leads por Etapa */}
          <Card className="border border-slate-200 shadow-sm" data-testid="leads-etapa-chart">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900">Leads por Etapa</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={leadsEtapaData} barSize={40}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                  <Bar dataKey="value" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Origem dos Leads */}
          <Card className="border border-slate-200 shadow-sm" data-testid="origem-leads-chart">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900">Origem dos Leads</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={210}>
                <PieChart>
                  <Pie
                    data={origemData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    dataKey="value"
                    strokeWidth={3}
                    stroke="#fff"
                  >
                    {origemData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex items-center justify-center gap-4 mt-2">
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

        {/* Bottom Row: Weekly Chart + Ranking */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {/* Weekly Activity Chart */}
          <Card className="border border-slate-200 shadow-sm" data-testid="weekly-chart">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900">Atividades da Semana</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="value" stroke="#3B82F6" fill="#DBEAFE" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Ranking */}
          <Card className="border border-slate-200 shadow-sm" data-testid="ranking-sidebar">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900">Ranking de Corretores</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {rankingCorretores.map((broker) => (
                  <div key={broker.pos} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                      style={{ backgroundColor: broker.color }}
                    >
                      {broker.pos}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{broker.name}</p>
                      <p className="text-xs text-slate-500">{broker.leads} leads · {broker.conversions} conversões</p>
                    </div>
                    <span className="text-sm font-bold text-slate-700">{broker.rate}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activities */}
        <Card className="border border-slate-200 shadow-sm" data-testid="recent-activities">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold text-slate-900">Atividades Recentes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-0">
              {recentActivities.map((activity, idx) => (
                <div key={idx} className="flex items-start gap-4 py-4 border-b border-slate-100 last:border-0">
                  <div className="p-2 bg-slate-100 rounded-full flex-shrink-0 mt-0.5">
                    <Clock className="w-4 h-4 text-slate-500" strokeWidth={1.8} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{activity.text}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{activity.author} · {activity.date}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Dashboard;
