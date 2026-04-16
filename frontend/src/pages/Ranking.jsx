import React, { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy } from 'lucide-react';
import { rankingAPI } from '@/services/api';

const posColors = ['#F59E0B', '#94A3B8', '#B45309', '#64748B', '#64748B'];

const Ranking = ({ user, onLogout }) => {
  const [rankingData, setRankingData] = useState([]);
  const currentMonth = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  useEffect(() => {
    const fetchRanking = async () => {
      try {
        const res = await rankingAPI.get();
        setRankingData(res.data?.sales || []);
      } catch (e) { console.error('Ranking fetch error:', e); }
    };
    fetchRanking();
  }, []);

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="ranking-title">Ranking de Corretores</h1>
          <p className="text-sm text-slate-500 mt-0.5">Ranking mensal - {currentMonth}</p>
        </div>

        <Card className="border border-slate-200 shadow-sm" data-testid="ranking-table">
          <CardHeader className="pb-0">
            <CardTitle className="text-base font-semibold text-slate-900">Performance do Mês</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">#</th>
                    <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Corretor</th>
                    <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Cliente</th>
                    <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Produto Vendido</th>
                    <th className="text-right text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">VGV</th>
                  </tr>
                </thead>
                <tbody>
                  {rankingData.map((row, idx) => (
                    <tr key={row.id || idx} className="border-b border-slate-100 hover:bg-slate-50 transition-colors" data-testid={`ranking-row-${idx + 1}`}>
                      <td className="py-4 px-4">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: posColors[idx] || '#64748B' }}>
                          {idx < 3 ? <Trophy className="w-4 h-4" /> : idx + 1}
                        </div>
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
                        <p className="text-sm font-bold text-slate-900">R$ {Number(row.vgv).toLocaleString('pt-BR', {minimumFractionDigits: 2})}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Ranking;
