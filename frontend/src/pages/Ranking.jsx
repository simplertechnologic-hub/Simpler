import React from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy } from 'lucide-react';

const RANKING_DATA = [
  { pos: 1, broker: 'Ana Rodrigues', client: 'Marcos Souza', product: 'Condomínio Vista Verde - Apt 42', vgv: 'R$ 680.000,00', color: '#F59E0B' },
  { pos: 2, broker: 'Pedro Santos', client: 'Ricardo Lima', product: 'Edifício Aurora - Apt 1201', vgv: 'R$ 520.000,00', color: '#94A3B8' },
  { pos: 3, broker: 'Maria Oliveira', client: 'Juliana Martins', product: 'Residencial Parque das Flores - Casa 15', vgv: 'R$ 450.000,00', color: '#B45309' },
  { pos: 4, broker: 'Carlos Ferreira', client: 'Fernando Costa', product: 'Edifício Aurora - Apt 802', vgv: 'R$ 380.000,00', color: '#64748B' },
  { pos: 5, broker: 'Lucia Mendes', client: 'Roberto Almeida', product: 'Condomínio Vista Verde - Apt 31', vgv: 'R$ 400.000,00', color: '#64748B' },
];

const Ranking = ({ user, onLogout }) => {
  const currentMonth = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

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
                  {RANKING_DATA.map((row) => (
                    <tr key={row.pos} className="border-b border-slate-100 hover:bg-slate-50 transition-colors" data-testid={`ranking-row-${row.pos}`}>
                      <td className="py-4 px-4">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: row.color }}>
                          {row.pos <= 3 ? <Trophy className="w-4 h-4" /> : row.pos}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-sm font-semibold text-slate-900">{row.broker}</p>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-sm text-slate-600">{row.client}</p>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-sm text-blue-600 font-medium">{row.product}</p>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <p className="text-sm font-bold text-slate-900">{row.vgv}</p>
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
