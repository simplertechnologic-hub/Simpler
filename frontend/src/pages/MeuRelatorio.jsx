import React from 'react';
import Sidebar from '@/components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, Target, Users, DollarSign } from 'lucide-react';

const leadsData = [
  { month: 'Jan', recebidos: 12, convertidos: 3 },
  { month: 'Fev', recebidos: 18, convertidos: 5 },
  { month: 'Mar', recebidos: 15, convertidos: 4 },
  { month: 'Abr', recebidos: 22, convertidos: 7 },
  { month: 'Mai', recebidos: 20, convertidos: 6 },
  { month: 'Jun', recebidos: 25, convertidos: 8 },
];

const conversionData = [
  { name: 'Novo Lead', value: 35 },
  { name: 'Em Contato', value: 25 },
  { name: 'Visita Agendada', value: 20 },
  { name: 'Proposta Enviada', value: 12 },
  { name: 'Fechado', value: 8 },
];

const performanceData = [
  { week: 'Sem 1', atendimentos: 15, visitas: 5, vendas: 1 },
  { week: 'Sem 2', atendimentos: 18, visitas: 7, vendas: 2 },
  { week: 'Sem 3', atendimentos: 22, visitas: 6, vendas: 1 },
  { week: 'Sem 4', atendimentos: 20, visitas: 8, vendas: 3 },
];

const COLORS = ['#3b82f6', '#f59e0b', '#8b5cf6', '#10b981', '#059669'];

const StatCard = ({ title, value, description, icon: Icon, trend, color }) => (
  <Card className="border-slate-200 hover:border-slate-300 transition-all duration-200" data-testid={`stat-${title.toLowerCase().replace(/\s+/g, '-')}`}>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-slate-600">{title}</CardTitle>
      <div className={`p-2 ${color} rounded-md`}>
        <Icon className="h-4 w-4 text-white" strokeWidth={1.5} />
      </div>
    </CardHeader>
    <CardContent>
      <div className="text-3xl font-bold text-slate-900" style={{ fontFamily: 'Outfit' }}>{value}</div>
      <p className="text-xs text-slate-500 mt-1">{description}</p>
      {trend && (
        <div className="flex items-center gap-1 mt-2">
          <TrendingUp className="w-3 h-3 text-emerald-600" />
          <span className="text-xs font-medium text-emerald-600">{trend}</span>
        </div>
      )}
    </CardContent>
  </Card>
);

const MeuRelatorio = ({ user, onLogout }) => {
  const stats = [
    { title: 'Leads Recebidos', value: '132', description: 'Total no semestre', icon: Users, color: 'bg-blue-600', trend: '+23% vs semestre anterior' },
    { title: 'Taxa de Conversão', value: '24.2%', description: 'Leads para visitas', icon: Target, color: 'bg-emerald-600', trend: '+5.2%' },
    { title: 'Vendas Fechadas', value: '7', description: 'Neste semestre', icon: DollarSign, color: 'bg-purple-600', trend: '+2 vs semestre anterior' },
    { title: 'Tempo Médio', value: '12 dias', description: 'Para fechar venda', icon: TrendingUp, color: 'bg-amber-600', trend: '-3 dias' },
  ];

  return (
    <div className="flex h-screen bg-[#FAFAFA]">
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8">
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-2" style={{ fontFamily: 'Outfit' }} data-testid="meu-relatorio-title">
              Meu Relatório
            </h1>
            <p className="text-sm text-slate-600">Análise individual de performance - {user.name}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat, index) => (
              <StatCard key={index} {...stat} />
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <Card className="border-slate-200" data-testid="leads-chart">
              <CardHeader>
                <CardTitle className="text-xl font-semibold text-slate-900">Leads Recebidos vs Convertidos</CardTitle>
                <CardDescription>Últimos 6 meses</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={leadsData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" stroke="#64748b" style={{ fontSize: '12px' }} />
                    <YAxis stroke="#64748b" style={{ fontSize: '12px' }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                      labelStyle={{ color: '#0f172a', fontWeight: '600' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="recebidos" fill="#3b82f6" name="Recebidos" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="convertidos" fill="#059669" name="Convertidos" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="border-slate-200" data-testid="conversion-funnel">
              <CardHeader>
                <CardTitle className="text-xl font-semibold text-slate-900">Funil de Conversão</CardTitle>
                <CardDescription>Distribuição de leads por estágio</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={conversionData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {conversionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card className="border-slate-200" data-testid="performance-timeline">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-slate-900">Performance Semanal</CardTitle>
              <CardDescription>Atendimentos, visitas e vendas por semana</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="week" stroke="#64748b" style={{ fontSize: '12px' }} />
                  <YAxis stroke="#64748b" style={{ fontSize: '12px' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                    labelStyle={{ color: '#0f172a', fontWeight: '600' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" dataKey="atendimentos" stroke="#3b82f6" strokeWidth={2} name="Atendimentos" />
                  <Line type="monotone" dataKey="visitas" stroke="#f59e0b" strokeWidth={2} name="Visitas" />
                  <Line type="monotone" dataKey="vendas" stroke="#059669" strokeWidth={2} name="Vendas" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default MeuRelatorio;