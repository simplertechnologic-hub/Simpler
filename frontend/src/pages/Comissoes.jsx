import React from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign, TrendingUp, MapPin, Building2 } from 'lucide-react';

const vgvMensalData = [
  { month: 'Jan', vgv: 520000, comissao: 15600 },
  { month: 'Fev', vgv: 680000, comissao: 20400 },
  { month: 'Mar', vgv: 750000, comissao: 22500 },
  { month: 'Abr', vgv: 480000, comissao: 14400 },
];

const regiaoData = [
  { name: 'Zona Sul', value: 45, color: '#3B82F6' },
  { name: 'Zona Oeste', value: 25, color: '#10B981' },
  { name: 'Centro', value: 20, color: '#F59E0B' },
  { name: 'Zona Norte', value: 10, color: '#8B5CF6' },
];

const incorporadoraData = [
  { name: 'MRV', vendas: 8 },
  { name: 'Cyrela', vendas: 5 },
  { name: 'Eztec', vendas: 3 },
  { name: 'Tenda', vendas: 2 },
];

const StatCard = ({ title, value, icon: Icon, iconBg, iconColor }) => (
  <Card className="border border-slate-200 shadow-sm">
    <CardContent className="p-5">
      <div className={`p-2.5 rounded-xl ${iconBg} w-fit mb-3`}>
        <Icon className={`w-5 h-5 ${iconColor}`} strokeWidth={1.8} />
      </div>
      <div className="text-2xl font-bold text-slate-900 tracking-tight">{value}</div>
      <p className="text-sm text-slate-500 mt-0.5">{title}</p>
    </CardContent>
  </Card>
);

const Comissoes = ({ user, onLogout }) => {
  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="comissoes-title">Comissões</h1>
          <p className="text-sm text-slate-500 mt-0.5">Visão geral de todas as comissões</p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard title="VGV Total" value="R$ 2.430.000,00" icon={DollarSign} iconBg="bg-green-50" iconColor="text-green-600" />
          <StatCard title="Comissão Total" value="R$ 72.900,00" icon={TrendingUp} iconBg="bg-blue-50" iconColor="text-blue-600" />
          <StatCard title="Região mais vendida" value="Zona Sul" icon={MapPin} iconBg="bg-amber-50" iconColor="text-amber-600" />
          <StatCard title="Top Incorporadora" value="MRV" icon={Building2} iconBg="bg-purple-50" iconColor="text-purple-600" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <Card className="border border-slate-200 shadow-sm" data-testid="vgv-mensal-chart">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900">VGV Mensal</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={vgvMensalData} barSize={45}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                    formatter={(value) => [`R$ ${value.toLocaleString('pt-BR')}`, 'VGV']}
                  />
                  <Bar dataKey="vgv" fill="#3B82F6" radius={[6, 6, 0, 0]} name="VGV" />
                  <Bar dataKey="comissao" fill="#10B981" radius={[6, 6, 0, 0]} name="Comissão" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm" data-testid="regiao-chart">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900">Região mais vendida</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={230}>
                <PieChart>
                  <Pie
                    data={regiaoData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    dataKey="value"
                    strokeWidth={3}
                    stroke="#fff"
                  >
                    {regiaoData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex items-center justify-center gap-4 mt-2">
                {regiaoData.map((item) => (
                  <div key={item.name} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-xs text-slate-600">{item.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Incorporadoras Table */}
        <Card className="border border-slate-200 shadow-sm" data-testid="incorporadoras-table">
          <CardHeader className="pb-0">
            <CardTitle className="text-base font-semibold text-slate-900">Vendas por Incorporadora</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Incorporadora</th>
                  <th className="text-right text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Vendas</th>
                </tr>
              </thead>
              <tbody>
                {incorporadoraData.map((row) => (
                  <tr key={row.name} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="py-4 px-4 text-sm font-medium text-slate-900">{row.name}</td>
                    <td className="py-4 px-4 text-right text-sm font-semibold text-slate-700">{row.vendas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Comissoes;
