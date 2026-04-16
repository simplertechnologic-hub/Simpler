import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { reportsAPI } from '@/services/api';

const Relatorios = ({ user, onLogout }) => {
  const [data, setData] = useState([]);
  const isCorretor = user?.role === 'corretor';

  useEffect(() => {
    if (isCorretor) return;
    const fetch = async () => {
      try { const r = await reportsAPI.performance(); setData(r.data); } catch (e) { console.error(e); }
    };
    fetch();
  }, [isCorretor]);

  if (isCorretor) {
    return (
      <Layout user={user} onLogout={onLogout}>
        <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">Relatórios</h1>
          <p className="text-sm text-slate-500">Você não tem permissão para visualizar esta tabela.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="relatorios-title">Relatórios</h1>
          <p className="text-sm text-slate-500 mt-0.5">Performance por Corretor</p>
        </div>

        <Card className="border border-slate-200 shadow-sm" data-testid="performance-table">
          <CardHeader className="pb-0">
            <CardTitle className="text-base font-semibold text-slate-900">Performance por Corretor</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {data.length === 0 ? (
              <div className="text-center py-12 text-sm text-slate-500">Nenhum dado de performance disponível</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Corretor</th>
                      <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Leads</th>
                      <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Visitas</th>
                      <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Fechamentos</th>
                      <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Taxa de Conversão</th>
                      <th className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Tempo Médio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((row, idx) => (
                      <tr key={row.broker_id || idx} className="border-b border-slate-100 hover:bg-slate-50 transition-colors" data-testid={`perf-row-${idx}`}>
                        <td className="py-4 px-4 text-sm font-semibold text-slate-900">{row.name}</td>
                        <td className="py-4 px-4 text-sm text-center text-slate-700">{row.leads}</td>
                        <td className="py-4 px-4 text-sm text-center text-slate-700">{row.visitas}</td>
                        <td className="py-4 px-4 text-sm text-center font-semibold text-emerald-600">{row.fechamentos}</td>
                        <td className="py-4 px-4 text-sm text-center font-bold text-slate-900">{row.taxa_conversao}%</td>
                        <td className="py-4 px-4 text-sm text-center text-slate-600">{row.tempo_medio}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Relatorios;
