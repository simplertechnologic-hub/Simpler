import React, { useState, useEffect, useCallback } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign, TrendingUp, CheckCircle, Clock, ChevronLeft, ChevronRight, Calendar, Bell } from 'lucide-react';
import { commissionsAPI } from '@/services/api';

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

const Comissoes = ({ user, onLogout }) => {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);

  const isCurrentMonth = month === (now.getMonth() + 1) && year === now.getFullYear();

  const fetchData = useCallback(async () => {
    try { const r = await commissionsAPI.get(month, year); setData(r.data); } catch (e) { console.error(e); }
  }, [month, year]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const prevMonth = () => { if (month === 1) { setMonth(12); setYear(y => y - 1); } else { setMonth(m => m - 1); } };
  const nextMonth = () => { if (isCurrentMonth) return; if (month === 12) { setMonth(1); setYear(y => y + 1); } else { setMonth(m => m + 1); } };

  const totalVgv = data?.total_vgv || 0;
  const totalComm = data?.total_commission || 0;
  const received = data?.received || 0;
  const pending = data?.pending || 0;
  const notifications = data?.notifications || [];

  const monthlyData = data?.monthly ? Object.entries(data.monthly).map(([k, v]) => ({ month: k, vgv: v.vgv, comissao: v.comissao })) : [];

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="comissoes-title">Comissões</h1>
            <p className="text-sm text-slate-500 mt-0.5">Inteligência financeira</p>
          </div>
          {/* Month Nav */}
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={prevMonth} className="h-9 w-9 p-0" data-testid="prev-month"><ChevronLeft className="w-4 h-4" /></Button>
            <div className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg min-w-[180px] justify-center">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-semibold text-slate-900">{MONTH_NAMES[month - 1]} {year}</span>
            </div>
            <Button variant="outline" size="sm" onClick={nextMonth} disabled={isCurrentMonth} className="h-9 w-9 p-0" data-testid="next-month"><ChevronRight className="w-4 h-4" /></Button>
          </div>
        </div>

        {/* Notifications */}
        {notifications.length > 0 && (
          <div className="mb-4 p-3 bg-amber-50 rounded-xl border border-amber-200" data-testid="commission-notifications">
            <div className="flex items-center gap-2 mb-2"><Bell className="w-4 h-4 text-amber-600" /><span className="text-sm font-semibold text-amber-800">Verificar recebimentos</span></div>
            {notifications.slice(0, 3).map((n, i) => (
              <p key={i} className="text-xs text-amber-700 ml-6">{n.message} - R$ {n.amount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            ))}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-6">
          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="p-5">
              <div className="p-2.5 rounded-xl bg-blue-50 w-fit mb-3"><DollarSign className="w-5 h-5 text-blue-600" /></div>
              <div className="text-2xl font-bold text-slate-900">R$ {totalVgv.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
              <p className="text-sm text-slate-500 mt-0.5">VGV Total</p>
            </CardContent>
          </Card>
          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="p-5">
              <div className="p-2.5 rounded-xl bg-emerald-50 w-fit mb-3"><TrendingUp className="w-5 h-5 text-emerald-600" /></div>
              <div className="text-2xl font-bold text-slate-900">R$ {totalComm.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
              <p className="text-sm text-slate-500 mt-0.5">Comissão Total</p>
            </CardContent>
          </Card>
          <Card className="border border-slate-200 shadow-sm border-l-4 border-l-emerald-500">
            <CardContent className="p-5">
              <div className="p-2.5 rounded-xl bg-emerald-50 w-fit mb-3"><CheckCircle className="w-5 h-5 text-emerald-600" /></div>
              <div className="text-2xl font-bold text-emerald-600">R$ {received.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
              <p className="text-sm text-slate-500 mt-0.5">Já Recebido</p>
            </CardContent>
          </Card>
          <Card className="border border-slate-200 shadow-sm border-l-4 border-l-amber-500">
            <CardContent className="p-5">
              <div className="p-2.5 rounded-xl bg-amber-50 w-fit mb-3"><Clock className="w-5 h-5 text-amber-600" /></div>
              <div className="text-2xl font-bold text-amber-600">R$ {pending.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
              <p className="text-sm text-slate-500 mt-0.5">A Receber</p>
            </CardContent>
          </Card>
        </div>

        {/* Chart */}
        {monthlyData.length > 0 && (
          <Card className="border border-slate-200 shadow-sm mb-6" data-testid="monthly-chart">
            <CardHeader className="pb-2"><CardTitle className="text-base font-semibold text-slate-900">Resultado Mensal</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={monthlyData} barSize={40}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} formatter={v => [`R$ ${v.toLocaleString('pt-BR')}`, '']} />
                  <Bar dataKey="vgv" fill="#3B82F6" name="VGV" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="comissao" fill="#10B981" name="Comissão" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Sales Table */}
        <Card className="border border-slate-200 shadow-sm" data-testid="sales-table">
          <CardHeader className="pb-0"><CardTitle className="text-base font-semibold text-slate-900">Vendas</CardTitle></CardHeader>
          <CardContent className="pt-4">
            {(data?.sales?.length || 0) === 0 ? (
              <p className="text-center py-8 text-sm text-slate-500">Nenhuma venda neste período</p>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-3">Cliente</th>
                    <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-3">Empreendimento</th>
                    <th className="text-right text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-3">VGV</th>
                    <th className="text-right text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-3">Comissão</th>
                    <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.sales.map((s, i) => {
                    const isReceived = s.commission_receive_date && s.commission_receive_date <= new Date().toISOString();
                    return (
                      <tr key={s.id || i} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-3 px-3 text-sm text-slate-900">{s.client_name}</td>
                        <td className="py-3 px-3 text-sm text-blue-600 font-medium">{s.property_name}</td>
                        <td className="py-3 px-3 text-sm text-right font-semibold">R$ {(s.vgv || 0).toLocaleString('pt-BR')}</td>
                        <td className="py-3 px-3 text-sm text-right font-semibold text-emerald-600">R$ {(s.commission_amount || 0).toLocaleString('pt-BR')}</td>
                        <td className="py-3 px-3 text-center">
                          <Badge className={isReceived ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>
                            {isReceived ? 'Recebido' : 'A receber'}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Comissoes;
