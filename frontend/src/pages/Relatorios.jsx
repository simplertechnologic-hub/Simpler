import React from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Users, Target, DollarSign, TrendingUp } from 'lucide-react';

const leadsData = [
  { month: 'Jan', recebidos: 12, fechamentos: 3 },
  { month: 'Fev', recebidos: 18, fechamentos: 5 },
  { month: 'Mar', recebidos: 15, fechamentos: 4 },
  { month: 'Abr', recebidos: 22, fechamentos: 7 },
  { month: 'Mai', recebidos: 20, fechamentos: 6 },
  { month: 'Jun', recebidos: 25, fechamentos: 8 },
];

const funilData = [
  { name: 'Novo Lead', value: 35, color: '#3B82F6' },
  { name: 'Em Contato', value: 25, color: '#F59E0B' },
  { name: 'Visita', value: 20, color: '#F97316' },
  { name: 'Proposta', value: 12, color: '#8B5CF6' },
  { name: 'Fechado', value: 8, color: '#10B981' },
];

const StatCard = ({ title, value, icon: Icon, iconBg, iconColor, trend }) => (
  <Card className="border border-slate-200 shadow-sm">
    <CardContent className="p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2.5 rounded-xl ${iconBg}`}>
          <Icon className={`w-5 h-5 ${iconColor}`} strokeWidth={1.8} />
        </div>
        {trend && <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600"><TrendingUp className="w-3 h-3" /> {trend}</span>}
      </div>
      <div className="text-3xl font-bold text-slate-900 tracking-tight">{value}</div>
      <p className="text-sm text-slate-500 mt-0.5">{title}</p>
    </CardContent>
  </Card>
);

const Relatorios = ({ user, onLogout }) => {
  const isAdmin = user?.role === 'admin';

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="relatorios-title">
            {isAdmin ? 'Relatório Geral' : 'Meu Relatório'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isAdmin ? 'Visão completa da operação' : `Performance individual - ${user?.name}`}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard title="Leads Recebidos" value={isAdmin ? '390' : '47'} icon={Users} iconBg="bg-blue-50" iconColor="text-blue-600" trend="+12%" />
          <StatCard title="Taxa de Conversão" value={isAdmin ? '19.7%' : '25.5%'} icon={Target} iconBg="bg-emerald-50" iconColor="text-emerald-600" trend="+5%" />
          <StatCard title="Fechamentos" value={isAdmin ? '77' : '12'} icon={DollarSign} iconBg="bg-purple-50" iconColor="text-purple-600" trend="+3" />
          <StatCard title="Tempo Médio" value="12 dias" icon={TrendingUp} iconBg="bg-amber-50" iconColor="text-amber-600" trend="-3 dias" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <Card className="border border-slate-200 shadow-sm" data-testid="leads-chart">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900">Leads Recebidos vs Fechamentos</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={leadsData} barSize={30}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="recebidos" fill="#3B82F6" name="Recebidos" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="fechamentos" fill="#10B981" name="Fechamentos" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm" data-testid="funil-chart">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900">Distribuição no Funil</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={230}>
                <PieChart>
                  <Pie data={funilData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" strokeWidth={3} stroke="#fff">
                    {funilData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex items-center justify-center flex-wrap gap-3 mt-2">
                {funilData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-xs text-slate-600">{item.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default Relatorios;
