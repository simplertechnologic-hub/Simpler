import React, { useState, useEffect, useCallback, useRef } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { TrendingUp, Users, Eye, Clock, ChevronLeft, ChevronRight, Calendar, ArrowUpRight, ArrowDownRight, BarChart3, Building2, Award, FileDown, MapPin, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { reportsAPI } from '@/services/api';
import { formatBRL } from '@/lib/format';

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const FUNNEL_COLORS = { 'novo-lead': '#3B82F6', 'atendimento': '#F59E0B', 'visita': '#F97316', 'proposta': '#8B5CF6', 'fechado': '#10B981', 'perdido': '#EF4444' };
const FUNNEL_LABELS = { 'novo-lead': 'Lead Novo', 'atendimento': 'Em Atendimento', 'visita': 'Visita', 'proposta': 'Proposta', 'fechado': 'Fechado', 'perdido': 'Perdido' };

const Relatorios = ({ user, onLogout }) => {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [brokerId, setBrokerId] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [perfData, setPerfData] = useState([]);
  const [incorporadoras, setIncorporadoras] = useState([]);
  const [regioes, setRegioes] = useState([]);
  const [vgvAvg, setVgvAvg] = useState({ count: 0, total_vgv: 0, average_vgv: 0 });
  const [loading, setLoading] = useState(true);

  const isCorretor = user?.role === 'corretor';
  const isCurrentMonth = month === (now.getMonth() + 1) && year === now.getFullYear();
  const reportRef = useRef(null);
  const [exporting, setExporting] = useState(false);

  const handleExportPDF = async () => {
    if (!reportRef.current) return;
    setExporting(true);
    try {
      const el = reportRef.current;
      const canvas = await html2canvas(el, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#F8FAFC',
        windowWidth: el.scrollWidth,
        windowHeight: el.scrollHeight,
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgW = pdfW;
      const imgH = (canvas.height * imgW) / canvas.width;
      let heightLeft = imgH;
      let position = 0;
      pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
      heightLeft -= pdfH;
      while (heightLeft > 0) {
        position -= pdfH;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
        heightLeft -= pdfH;
      }
      pdf.save(`relatorio-${MONTH_NAMES[month - 1]}-${year}.pdf`);
      toast.success('Relatório exportado em PDF');
    } catch (err) {
      console.error(err);
      toast.error('Falha ao exportar PDF');
    } finally {
      setExporting(false);
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [dr, pr, ir, rr, vr] = await Promise.all([
        reportsAPI.dashboard(month, year, brokerId || undefined),
        isCorretor ? Promise.resolve({ data: [] }) : reportsAPI.performance(),
        reportsAPI.topIncorporadoras().catch(() => ({ data: { incorporadoras: [] } })),
        reportsAPI.topRegioes(month, year).catch(() => ({ data: { regioes: [] } })),
        reportsAPI.vgvMonthlyAverage(month, year).catch(() => ({ data: { count: 0, total_vgv: 0, average_vgv: 0 } })),
      ]);
      setDashboard(dr.data);
      setPerfData(pr.data);
      setIncorporadoras(ir.data.incorporadoras || []);
      setRegioes(rr.data.regioes || []);
      setVgvAvg(vr.data || { count: 0, total_vgv: 0, average_vgv: 0 });
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [month, year, brokerId, isCorretor]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Auto-refresh every 30s to reflect new closed deals in near real-time
  useEffect(() => {
    const t = setInterval(fetchData, 30000);
    return () => clearInterval(t);
  }, [fetchData]);

  const prevMonth = () => { if (month === 1) { setMonth(12); setYear(y => y - 1); } else { setMonth(m => m - 1); } };
  const nextMonth = () => { if (isCurrentMonth) return; if (month === 12) { setMonth(1); setYear(y => y + 1); } else { setMonth(m => m + 1); } };

  const kpis = dashboard?.kpis || {};
  const funnel = dashboard?.funnel || {};
  const evolution = dashboard?.monthly_evolution || [];
  const comparison = dashboard?.comparison || {};
  const brokersList = dashboard?.brokers_list || [];

  const funnelData = Object.entries(funnel).filter(([, v]) => v > 0).map(([k, v]) => ({
    name: FUNNEL_LABELS[k] || k, value: v, color: FUNNEL_COLORS[k] || '#64748B'
  }));

  const diff = comparison.diff || 0;

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="relatorios-title">Relatório Geral</h1>
            <p className="text-sm text-slate-500 mt-0.5">Análise completa de performance da operação</p>
          </div>
          <Button
            onClick={handleExportPDF}
            disabled={exporting || loading}
            className="bg-slate-900 hover:bg-slate-800 text-white h-9 gap-2 text-xs font-semibold"
            data-testid="export-pdf-button"
          >
            <FileDown className="w-4 h-4" />
            {exporting ? 'Gerando...' : 'Exportar PDF'}
          </Button>
        </div>

        <div ref={reportRef}>

        {/* Filters Bar */}
        <div className="flex flex-wrap items-center gap-3 mb-6 p-3 bg-white rounded-xl border border-slate-200" data-testid="filters-bar">
          {/* Month Navigation */}
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={prevMonth} className="h-8 w-8 p-0 border-slate-200" data-testid="prev-month"><ChevronLeft className="w-4 h-4" /></Button>
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span className="text-xs font-semibold text-slate-900">{MONTH_NAMES[month - 1]} {year}</span>
            </div>
            <Button variant="outline" size="sm" onClick={nextMonth} disabled={isCurrentMonth} className="h-8 w-8 p-0 border-slate-200 disabled:opacity-40" data-testid="next-month"><ChevronRight className="w-4 h-4" /></Button>
          </div>

          {/* Broker Filter */}
          {brokersList.length > 0 && (
            <select
              value={brokerId}
              onChange={(e) => setBrokerId(e.target.value)}
              className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
              data-testid="filter-broker"
            >
              <option value="">Todos os Corretores</option>
              {brokersList.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}

          {/* Compare Badge */}
          {diff !== 0 && (
            <Badge className={`text-xs px-2 py-1 gap-1 ${diff > 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'} border`} data-testid="comparison-badge">
              {diff > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              {Math.abs(diff)} vs mês anterior
            </Badge>
          )}
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 lg:gap-4 mb-6">
          <Card className="border border-slate-200 shadow-sm" data-testid="kpi-taxa">
            <CardContent className="p-4 lg:p-5">
              <div className="p-2 lg:p-2.5 rounded-xl bg-blue-50 w-fit mb-2 lg:mb-3">
                <TrendingUp className="w-4 h-4 lg:w-5 lg:h-5 text-blue-600" strokeWidth={1.8} />
              </div>
              <div className="text-xl lg:text-3xl font-bold text-slate-900 tracking-tight">{loading ? '...' : `${kpis.taxa_conversao || 0}%`}</div>
              <p className="text-xs lg:text-sm text-slate-500 mt-0.5">Taxa de Conversão</p>
            </CardContent>
          </Card>
          <Card className="border border-slate-200 shadow-sm" data-testid="kpi-leads">
            <CardContent className="p-4 lg:p-5">
              <div className="p-2 lg:p-2.5 rounded-xl bg-emerald-50 w-fit mb-2 lg:mb-3">
                <Users className="w-4 h-4 lg:w-5 lg:h-5 text-emerald-600" strokeWidth={1.8} />
              </div>
              <div className="text-xl lg:text-3xl font-bold text-slate-900 tracking-tight">{loading ? '...' : kpis.total_leads || 0}</div>
              <p className="text-xs lg:text-sm text-slate-500 mt-0.5">Total de Leads (Mês)</p>
            </CardContent>
          </Card>
          <Card className="border border-slate-200 shadow-sm" data-testid="kpi-visitas">
            <CardContent className="p-4 lg:p-5">
              <div className="p-2 lg:p-2.5 rounded-xl bg-amber-50 w-fit mb-2 lg:mb-3">
                <Eye className="w-4 h-4 lg:w-5 lg:h-5 text-amber-600" strokeWidth={1.8} />
              </div>
              <div className="text-xl lg:text-3xl font-bold text-slate-900 tracking-tight">{loading ? '...' : kpis.visitas || 0}</div>
              <p className="text-xs lg:text-sm text-slate-500 mt-0.5">Visitas Realizadas</p>
            </CardContent>
          </Card>
          <Card className="border border-slate-200 shadow-sm" data-testid="kpi-tempo-visita">
            <CardContent className="p-4 lg:p-5">
              <div className="p-2 lg:p-2.5 rounded-xl bg-orange-50 w-fit mb-2 lg:mb-3">
                <Clock className="w-4 h-4 lg:w-5 lg:h-5 text-orange-600" strokeWidth={1.8} />
              </div>
              <div className="text-xl lg:text-3xl font-bold text-slate-900 tracking-tight">{loading ? '...' : (kpis.tempo_medio_visita ?? '—')}</div>
              <p className="text-xs lg:text-sm text-slate-500 mt-0.5">T.M. Visita (dias)</p>
            </CardContent>
          </Card>
          <Card className="border border-slate-200 shadow-sm" data-testid="kpi-tempo-fechamento">
            <CardContent className="p-4 lg:p-5">
              <div className="p-2 lg:p-2.5 rounded-xl bg-purple-50 w-fit mb-2 lg:mb-3">
                <Clock className="w-4 h-4 lg:w-5 lg:h-5 text-purple-600" strokeWidth={1.8} />
              </div>
              <div className="text-xl lg:text-3xl font-bold text-slate-900 tracking-tight">{loading ? '...' : (kpis.tempo_medio_fechamento ?? '—')}</div>
              <p className="text-xs lg:text-sm text-slate-500 mt-0.5">T.M. Fechamento (dias)</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          {/* Monthly Evolution */}
          <Card className="border border-slate-200 shadow-sm" data-testid="evolution-chart">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900">Evolução Mensal</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={evolution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="leads" stroke="#3B82F6" strokeWidth={2.5} name="Leads" dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="fechamentos" stroke="#10B981" strokeWidth={2.5} name="Fechamentos" dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Funnel Distribution */}
          <Card className="border border-slate-200 shadow-sm" data-testid="funnel-chart">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900">Distribuição no Funil</CardTitle>
            </CardHeader>
            <CardContent>
              {funnelData.length === 0 ? (
                <div className="text-center py-12 text-sm text-slate-400">Sem dados para exibir</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={funnelData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" strokeWidth={3} stroke="#fff">
                        {funnelData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 mt-2">
                    {funnelData.map(item => (
                      <div key={item.name} className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-[11px] text-slate-600">{item.name} ({item.value})</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* NEW: Regiões mais vendidas + Média de VGV mensal */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
          <Card className="border border-slate-200 shadow-sm lg:col-span-2" data-testid="regioes-chart">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-600" /> Regiões mais vendidas
              </CardTitle>
              <span className="text-[11px] text-slate-400 font-medium">Vendas fechadas</span>
            </CardHeader>
            <CardContent>
              {regioes.length === 0 ? (
                <div className="text-center py-12 text-sm text-slate-400">Sem vendas no período</div>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={regioes} layout="vertical" margin={{ left: 12, right: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="region" tick={{ fontSize: 11, fill: '#334155' }} width={110} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                      formatter={(value, name, p) => {
                        if (name === 'sales_count') return [`${value} venda(s)`, 'Vendas'];
                        return [value, name];
                      }}
                      labelFormatter={(label) => label}
                    />
                    <Bar dataKey="sales_count" fill="#3B82F6" radius={[0, 6, 6, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm" data-testid="vgv-average-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" /> Média de VGV Mensal
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-2 flex flex-col justify-between h-[240px]">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                  {MONTH_NAMES[month - 1]} {year}
                </p>
                <p className="text-3xl font-bold text-slate-900 tracking-tight mt-2" data-testid="vgv-avg-value">
                  {loading ? '...' : formatBRL(vgvAvg.average_vgv || 0)}
                </p>
                <p className="text-xs text-slate-500 mt-1">média por negócio fechado</p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Fechamentos</p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">{vgvAvg.count || 0}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">VGV Total</p>
                  <p className="text-base font-bold text-emerald-600 mt-0.5">{formatBRL(vgvAvg.total_vgv || 0)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Performance Table (DONO/GERENTE only) */}
        {!isCorretor && (
          <Card className="border border-slate-200 shadow-sm" data-testid="performance-table">
            <CardHeader className="pb-0">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-600" />
                <CardTitle className="text-base font-semibold text-slate-900">Performance por Corretor</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              {perfData.length === 0 ? (
                <div className="text-center py-8 text-sm text-slate-500">Nenhum dado de performance disponível</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[550px]">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Corretor</th>
                        <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Leads</th>
                        <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Visitas</th>
                        <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Fechamentos</th>
                        <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Taxa</th>
                        <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">T.M. Visita</th>
                        <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">T.M. Fech.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {perfData.map((row, idx) => (
                        <tr key={row.broker_id || idx} className="border-b border-slate-100 hover:bg-slate-50 transition-colors" data-testid={`perf-row-${idx}`}>
                          <td className="py-3.5 px-4 text-sm font-semibold text-slate-900">{row.name}</td>
                          <td className="py-3.5 px-4 text-sm text-center text-slate-700">{row.leads}</td>
                          <td className="py-3.5 px-4 text-sm text-center text-slate-700">{row.visitas}</td>
                          <td className="py-3.5 px-4 text-sm text-center font-semibold text-emerald-600">{row.fechamentos}</td>
                          <td className="py-3.5 px-4 text-sm text-center font-bold text-slate-900">{row.taxa_conversao}%</td>
                          <td className="py-3.5 px-4 text-sm text-center text-slate-600">{row.tempo_medio_visita ?? '—'}</td>
                          <td className="py-3.5 px-4 text-sm text-center text-slate-600">{row.tempo_medio_fechamento ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Corretor individual view */}
        {isCorretor && (
          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="p-6 text-center">
              <p className="text-sm text-slate-600">Seus dados individuais estão refletidos nos KPIs e gráficos acima.</p>
            </CardContent>
          </Card>
        )}

        {/* Top Incorporadoras — summary card (Top 3) */}
        {incorporadoras.length > 0 && (
          <Card className="border border-slate-200 shadow-sm mt-6" data-testid="top-incorporadoras-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" /> Top Incorporadoras
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {incorporadoras.slice(0, 3).map((inc, i) => {
                  const medalBg = ['bg-amber-50 border-amber-200', 'bg-slate-50 border-slate-200', 'bg-orange-50 border-orange-200'][i];
                  const medalColor = ['text-amber-600', 'text-slate-500', 'text-orange-700'][i];
                  return (
                    <div key={inc.developer} className={`p-4 rounded-xl border ${medalBg}`} data-testid={`top-inc-${i}`}>
                      <div className="flex items-center gap-2 mb-2">
                        <Award className={`w-5 h-5 ${medalColor}`} strokeWidth={2} />
                        <span className={`text-xs font-bold uppercase tracking-wide ${medalColor}`}>{i + 1}º lugar</span>
                      </div>
                      <p className="text-sm font-bold text-slate-900 truncate">{inc.developer}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs">
                        <span className="text-slate-600">{inc.sales_count} venda(s)</span>
                        <span className="text-slate-900 font-semibold">{formatBRL(inc.total_vgv)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
        </div>
      </div>
    </Layout>
  );
};

export default Relatorios;
