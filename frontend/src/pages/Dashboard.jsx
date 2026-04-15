import React from 'react';
import Sidebar from '@/components/Sidebar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Home, TrendingUp, Clock } from 'lucide-react';

const StatCard = ({ title, value, description, icon: Icon, trend }) => (
  <Card className="border-slate-200 hover:border-slate-300 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md" data-testid={`stat-card-${title.toLowerCase().replace(/\s+/g, '-')}`}>
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-slate-600">{title}</CardTitle>
      <div className="p-2 bg-emerald-50 rounded-md">
        <Icon className="h-4 w-4 text-emerald-600" strokeWidth={1.5} />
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

const Dashboard = ({ user, onLogout }) => {
  const stats = [
    { title: 'Leads Ativos', value: '47', description: 'Total de leads em acompanhamento', icon: Users, trend: '+12% vs mês anterior' },
    { title: 'Imóveis Disponíveis', value: '23', description: 'Propriedades à venda', icon: Home, trend: '+3 novos hoje' },
    { title: 'Visitas Agendadas', value: '8', description: 'Nesta semana', icon: Clock },
    { title: 'Taxa de Conversão', value: '24%', description: 'Leads convertidos em visitas', icon: TrendingUp, trend: '+5% este mês' },
  ];

  return (
    <div className="flex h-screen bg-[#FAFAFA]">
      <Sidebar user={user} onLogout={onLogout} />
      <main className="flex-1 overflow-y-auto">
        <div className="p-8">
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mb-2" style={{ fontFamily: 'Outfit' }} data-testid="dashboard-title">
              Bem-vindo(a), {user.name}
            </h1>
            <p className="text-sm text-slate-600">Aqui está um resumo da sua performance hoje</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat, index) => (
              <StatCard key={index} {...stat} />
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-slate-200" data-testid="recent-activity-card">
              <CardHeader>
                <CardTitle className="text-xl font-semibold text-slate-900">Atividades Recentes</CardTitle>
                <CardDescription>Suas interações mais recentes</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { action: 'Lead recebido', client: 'Maria Santos', time: 'Há 5 min', status: 'novo' },
                    { action: 'Visita agendada', client: 'Pedro Oliveira', time: 'Há 1 hora', status: 'visita' },
                    { action: 'Proposta enviada', client: 'Ana Costa', time: 'Há 3 horas', status: 'proposta' },
                  ].map((activity, idx) => (
                    <div key={idx} className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <div className={`w-2 h-2 rounded-full ${
                        activity.status === 'novo' ? 'bg-blue-500' :
                        activity.status === 'visita' ? 'bg-amber-500' : 'bg-emerald-500'
                      }`} />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-900">{activity.action}</p>
                        <p className="text-xs text-slate-500">{activity.client}</p>
                      </div>
                      <span className="text-xs text-slate-400">{activity.time}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200" data-testid="quick-actions-card">
              <CardHeader>
                <CardTitle className="text-xl font-semibold text-slate-900">Ações Rápidas</CardTitle>
                <CardDescription>Acesse funcionalidades principais</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <button className="w-full p-4 text-left border border-slate-200 rounded-lg hover:bg-emerald-50 hover:border-emerald-600 transition-all duration-200 group">
                    <p className="text-sm font-medium text-slate-900 group-hover:text-emerald-700">Ver Pipeline de Leads</p>
                    <p className="text-xs text-slate-500 mt-1">Gerencie seus leads no Kanban</p>
                  </button>
                  <button className="w-full p-4 text-left border border-slate-200 rounded-lg hover:bg-emerald-50 hover:border-emerald-600 transition-all duration-200 group">
                    <p className="text-sm font-medium text-slate-900 group-hover:text-emerald-700">Adicionar Novo Lead</p>
                    <p className="text-xs text-slate-500 mt-1">Cadastre manualmente um contato</p>
                  </button>
                  <button className="w-full p-4 text-left border border-slate-200 rounded-lg hover:bg-emerald-50 hover:border-emerald-600 transition-all duration-200 group">
                    <p className="text-sm font-medium text-slate-900 group-hover:text-emerald-700">Enviar Mensagem WhatsApp</p>
                    <p className="text-xs text-slate-500 mt-1">Contate um lead via WhatsApp</p>
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;