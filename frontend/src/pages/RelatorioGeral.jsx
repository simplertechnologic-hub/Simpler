import React from 'react';
import Sidebar from '@/components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Trophy, TrendingUp, Users, Building2 } from 'lucide-react';

const totalLeadsData = [
  { month: 'Jan', leads: 45, vendas: 8 },
  { month: 'Fev', leads: 62, vendas: 12 },
  { month: 'Mar', leads: 58, vendas: 10 },
  { month: 'Abr', leads: 75, vendas: 15 },
  { month: 'Mai', leads: 68, vendas: 14 },
  { month: 'Jun', leads: 82, vendas: 18 },
];

const sourceData = [
  { name: 'WhatsApp', value: 45 },
  { name: 'Facebook Ads', value: 30 },
  { name: 'Instagram', value: 15 },
  { name: 'Indicação', value: 7 },
  { name: 'Outros', value: 3 },
];

const brokersRanking = [
  { id: '1', name: 'João Silva', leads: 47, conversions: 12, rate: '25.5%', avatar: 'https://images.unsplash.com/photo-1576558656222-ba66febe3dec?w=100&h=100&fit=crop' },
  { id: '2', name: 'Maria Santos', leads: 42, conversions: 11, rate: '26.2%', avatar: 'https://images.unsplash.com/photo-1762522927402-f390672558d8?w=100&h=100&fit=crop' },
  { id: '3', name: 'Pedro Oliveira', leads: 38, conversions: 8, rate: '21.1%', avatar: 'https://images.unsplash.com/photo-1651684215020-f7a5b6610f23?w=100&h=100&fit=crop' },
  { id: '4', name: 'Ana Costa', leads: 35, conversions: 7, rate: '20.0%', avatar: 'https://i.pravatar.cc/150?u=4' },
  { id: '5', name: 'Carlos Ferreira', leads: 28, conversions: 5, rate: '17.9%', avatar: 'https://i.pravatar.cc/150?u=5' },
];

const COLORS = ['#059669', '#3b82f6', '#f59e0b', '#8b5cf6', '#64748b'];

const StatCard = ({ title, value, description, icon: Icon, color }) => (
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
    </CardContent>
  </Card>
);

const RelatorioGeral = ({ user, onLogout }) => {
  const stats = [
    { title: 'Total de Leads', value: '390', description: 'Últimos 6 meses', icon: Users, color: 'bg-blue-600' },
    { title: 'Vendas Totais', value: '77', description: 'Fechamentos realizados', icon: Building2, color: 'bg-emerald-600' },
    { title: 'Taxa Média', value: '19.7%', description: 'Conversão geral', icon: TrendingUp, color: 'bg-purple-600' },
    { title: 'Corretores Ativos', value: '5', description: 'Na plataforma', icon: Trophy, color: 'bg-amber-600' },
  ];

  return (
    <div className="flex h-screen bg-[#FAFAFA]">
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8">
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-2" style={{ fontFamily: 'Outfit' }} data-testid="relatorio-geral-title">
              Relatório Geral
            </h1>
            <p className="text-sm text-slate-600">Visão completa da operação - Dashboard Administrativo</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat, index) => (
              <StatCard key={index} {...stat} />
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <Card className="border-slate-200" data-testid="total-leads-chart">
              <CardHeader>
                <CardTitle className="text-xl font-semibold text-slate-900">Leads e Vendas Mensais</CardTitle>
                <CardDescription>Evolução total da operação</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={totalLeadsData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" stroke="#64748b" style={{ fontSize: '12px' }} />
                    <YAxis stroke="#64748b" style={{ fontSize: '12px' }} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                      labelStyle={{ color: '#0f172a', fontWeight: '600' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line type="monotone" dataKey="leads" stroke="#3b82f6" strokeWidth={3} name="Leads" />
                    <Line type="monotone" dataKey="vendas" stroke="#059669" strokeWidth={3} name="Vendas" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="border-slate-200" data-testid="source-distribution">
              <CardHeader>
                <CardTitle className="text-xl font-semibold text-slate-900">Origem dos Leads</CardTitle>
                <CardDescription>Distribuição por canal</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={sourceData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {sourceData.map((entry, index) => (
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

          <Card className="border-slate-200" data-testid="brokers-ranking">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-slate-900">Ranking de Corretores</CardTitle>
              <CardDescription>Performance individual dos corretores</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {brokersRanking.map((broker, index) => (
                  <div key={broker.id} className="flex items-center gap-4 p-4 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-all duration-200">
                    <div className="flex items-center gap-3 flex-1">
                      {index < 3 && (
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          index === 0 ? 'bg-amber-500' : index === 1 ? 'bg-slate-400' : 'bg-amber-700'
                        }`}>
                          <Trophy className="w-4 h-4 text-white" />
                        </div>
                      )}
                      {index >= 3 && (
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                          <span className="text-sm font-bold text-slate-600">{index + 1}</span>
                        </div>
                      )}
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={broker.avatar} />
                        <AvatarFallback className="bg-emerald-600 text-white">{broker.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{broker.name}</p>
                        <p className="text-xs text-slate-500">{broker.leads} leads recebidos</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Conversões</p>
                        <p className="text-lg font-bold text-slate-900">{broker.conversions}</p>
                      </div>
                      <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 border text-sm px-3 py-1">
                        {broker.rate}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default RelatorioGeral;