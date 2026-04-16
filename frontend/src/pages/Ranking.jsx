import React, { useState, useEffect, useCallback } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trophy, ChevronLeft, ChevronRight, Calendar, DollarSign, Users, Award, RotateCcw } from 'lucide-react';
import { rankingAPI } from '@/services/api';

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const posColors = ['#F59E0B', '#94A3B8', '#B45309'];

const Ranking = ({ user, onLogout }) => {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const isCurrentMonth = selectedMonth === (now.getMonth() + 1) && selectedYear === now.getFullYear();

  const fetchRanking = useCallback(async () => {
    setLoading(true);
    try {
      const res = await rankingAPI.get(selectedMonth, selectedYear);
      setData(res.data);
    } catch (e) {
      console.error('Ranking fetch error:', e);
      setData({ month: selectedMonth, year: selectedYear, total_vgv: 0, total_sales: 0, leader: 'N/A', ranking: [], sales: [] });
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => { fetchRanking(); }, [fetchRanking]);

  const goToPreviousMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(prev => prev - 1);
    } else {
      setSelectedMonth(prev => prev - 1);
    }
  };

  const goToNextMonth = () => {
    // Don't go beyond current month
    if (isCurrentMonth) return;
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(prev => prev + 1);
    } else {
      setSelectedMonth(prev => prev + 1);
    }
  };

  const goToCurrentMonth = () => {
    setSelectedMonth(now.getMonth() + 1);
    setSelectedYear(now.getFullYear());
  };

  const monthLabel = `${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`;

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="ranking-title">
              Ranking de Corretores
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">Performance mensal por VGV</p>
          </div>
        </div>

        {/* Month Navigator */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6" data-testid="month-navigator">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={goToPreviousMonth}
              className="h-9 w-9 p-0 border-slate-200 hover:bg-slate-50"
              data-testid="prev-month-btn"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>

            <div className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-white border border-slate-200 rounded-lg min-w-[160px] sm:min-w-[200px] justify-center">
              <Calendar className="w-4 h-4 text-blue-600" strokeWidth={1.8} />
              <span className="text-sm font-semibold text-slate-900" data-testid="month-label">{monthLabel}</span>
              {!isCurrentMonth && (
                <Badge className="bg-amber-100 text-amber-700 text-[10px] px-1.5 py-0 font-medium ml-1">
                  Passado
                </Badge>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={goToNextMonth}
              disabled={isCurrentMonth}
              className="h-9 w-9 p-0 border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              data-testid="next-month-btn"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {!isCurrentMonth && (
              <Button
                variant="outline"
                size="sm"
                onClick={goToCurrentMonth}
                className="gap-1.5 border-blue-200 text-blue-600 hover:bg-blue-50 h-9"
                data-testid="current-month-btn"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Mês Atual
              </Button>
            )}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:gap-4 mb-6">
          <Card className="border border-slate-200 shadow-sm" data-testid="kpi-vendas">
            <CardContent className="p-5">
              <div className="p-2.5 rounded-xl bg-blue-50 w-fit mb-3">
                <DollarSign className="w-5 h-5 text-blue-600" strokeWidth={1.8} />
              </div>
              <div className="text-2xl font-bold text-slate-900 tracking-tight">
                {loading ? '...' : (data?.total_sales || 0)}
              </div>
              <p className="text-sm text-slate-500 mt-0.5">Vendas no mês</p>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm" data-testid="kpi-vgv">
            <CardContent className="p-5">
              <div className="p-2.5 rounded-xl bg-emerald-50 w-fit mb-3">
                <Award className="w-5 h-5 text-emerald-600" strokeWidth={1.8} />
              </div>
              <div className="text-2xl font-bold text-slate-900 tracking-tight">
                {loading ? '...' : `R$ ${(data?.total_vgv || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
              </div>
              <p className="text-sm text-slate-500 mt-0.5">VGV total do mês</p>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm" data-testid="kpi-lider">
            <CardContent className="p-5">
              <div className="p-2.5 rounded-xl bg-amber-50 w-fit mb-3">
                <Trophy className="w-5 h-5 text-amber-600" strokeWidth={1.8} />
              </div>
              <div className="text-2xl font-bold text-slate-900 tracking-tight truncate">
                {loading ? '...' : (data?.leader || 'N/A')}
              </div>
              <p className="text-sm text-slate-500 mt-0.5">Líder do mês</p>
            </CardContent>
          </Card>
        </div>

        {/* Ranking Table */}
        <Card className={`border shadow-sm ${!isCurrentMonth ? 'border-amber-200 bg-amber-50/20' : 'border-slate-200'}`} data-testid="ranking-table">
          <CardHeader className="pb-0">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold text-slate-900">
                Ranking - {monthLabel}
              </CardTitle>
              {!isCurrentMonth && (
                <Badge className="bg-amber-100 text-amber-700 text-xs px-2 py-0.5 font-medium border border-amber-200">
                  Histórico
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            {loading ? (
              <div className="text-center py-12">
                <div className="inline-block w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm text-slate-500 mt-3">Carregando ranking...</p>
              </div>
            ) : data?.sales?.length === 0 ? (
              <div className="text-center py-12" data-testid="empty-ranking">
                <div className="p-4 bg-slate-100 rounded-2xl w-fit mx-auto mb-3">
                  <Trophy className="w-8 h-8 text-slate-400" strokeWidth={1.5} />
                </div>
                <p className="text-sm font-medium text-slate-600">Nenhuma venda registrada neste mês</p>
                <p className="text-xs text-slate-400 mt-1">As vendas aparecem aqui conforme são registradas</p>
                {!isCurrentMonth && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToCurrentMonth}
                    className="mt-4 gap-1.5 border-blue-200 text-blue-600 hover:bg-blue-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Ver mês atual
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4 w-16">#</th>
                      <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Corretor</th>
                      <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Cliente</th>
                      <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Empreendimento</th>
                      <th className="text-right text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">VGV</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.sales
                      .sort((a, b) => (b.vgv || 0) - (a.vgv || 0))
                      .map((row, idx) => (
                      <tr
                        key={row.id || idx}
                        className={`border-b border-slate-100 hover:bg-slate-50 transition-colors ${idx < 3 ? 'bg-slate-50/50' : ''}`}
                        data-testid={`ranking-row-${idx + 1}`}
                      >
                        <td className="py-4 px-4">
                          {idx < 3 ? (
                            <div
                              className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-sm"
                              style={{ backgroundColor: posColors[idx] }}
                            >
                              <Trophy className="w-4 h-4" />
                            </div>
                          ) : (
                            <div className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-100 text-slate-600 text-sm font-bold">
                              {idx + 1}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <p className="text-sm font-semibold text-slate-900">{row.broker_name || 'Corretor'}</p>
                        </td>
                        <td className="py-4 px-4">
                          <p className="text-sm text-slate-600">{row.client_name}</p>
                        </td>
                        <td className="py-4 px-4">
                          <p className="text-sm text-blue-600 font-medium">{row.property_name}</p>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <p className="text-sm font-bold text-slate-900">
                            R$ {Number(row.vgv).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Aggregated Ranking by Broker */}
                {data.ranking && data.ranking.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-slate-200">
                    <h4 className="text-sm font-semibold text-slate-900 mb-3">Ranking Agregado por Corretor</h4>
                    <div className="space-y-2">
                      {data.ranking.map((broker, idx) => (
                        <div
                          key={broker.broker_id}
                          className={`flex items-center gap-4 p-3 rounded-xl border transition-colors ${
                            idx === 0 ? 'bg-amber-50/50 border-amber-200' : 'bg-slate-50 border-slate-100'
                          }`}
                          data-testid={`broker-rank-${idx + 1}`}
                        >
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                            style={{ backgroundColor: posColors[idx] || '#64748B' }}
                          >
                            {idx < 3 ? <Trophy className="w-4 h-4" /> : idx + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-900">{broker.broker_name}</p>
                            <p className="text-xs text-slate-500">{broker.sales_count} venda(s) no mês</p>
                          </div>
                          <div className="text-right">
                            <p className="text-base font-bold text-slate-900">
                              R$ {Number(broker.total_vgv).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </p>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">VGV Total</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Ranking;
