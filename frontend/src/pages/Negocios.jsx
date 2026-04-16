import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { leadsAPI } from '@/services/api';

const statusMap = {
  'novo-lead': { label: 'Lead Novo', color: 'bg-blue-100 text-blue-700' },
  'atendimento': { label: 'Em Atendimento', color: 'bg-amber-100 text-amber-700' },
  'contato': { label: 'Em Atendimento', color: 'bg-amber-100 text-amber-700' },
  'visita': { label: 'Visita', color: 'bg-orange-100 text-orange-700' },
  'proposta': { label: 'Proposta', color: 'bg-purple-100 text-purple-700' },
  'fechado': { label: 'Fechado', color: 'bg-emerald-100 text-emerald-700' },
  'perdido': { label: 'Perdido', color: 'bg-red-100 text-red-700' },
};

const Negocios = ({ user, onLogout }) => {
  const [leads, setLeads] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetch = async () => {
      try { const r = await leadsAPI.getAll(); setLeads(r.data); } catch (e) { console.error(e); }
    };
    fetch();
  }, []);

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 sm:p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="negocios-title">Negócios</h1>
          <p className="text-sm text-slate-500 mt-0.5">Todos os clientes e negócios em andamento</p>
        </div>

        <Card className="border border-slate-200 shadow-sm">
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Cliente</th>
                  <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Telefone</th>
                  <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Etapa Atual</th>
                  <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Imóvel</th>
                  <th className="text-left text-xs font-bold uppercase tracking-wider text-slate-500 py-3 px-4">Corretor</th>
                </tr>
              </thead>
              <tbody>
                {leads.map(lead => {
                  const st = statusMap[lead.status] || statusMap['novo-lead'];
                  return (
                    <tr
                      key={lead.id}
                      className="border-b border-slate-100 hover:bg-blue-50/50 transition-colors cursor-pointer"
                      onClick={() => navigate(`/negocios/${lead.id}`)}
                      data-testid={`negocio-row-${lead.id}`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="w-8 h-8"><AvatarFallback className="bg-blue-600 text-white text-xs font-semibold">{lead.name?.charAt(0)}</AvatarFallback></Avatar>
                          <p className="text-sm font-semibold text-slate-900">{lead.name}</p>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-sm text-slate-600">{lead.phone}</td>
                      <td className="py-3.5 px-4"><Badge className={`text-[10px] px-2 py-0.5 font-medium ${st.color}`}>{st.label}</Badge></td>
                      <td className="py-3.5 px-4 text-sm text-blue-600 font-medium">{lead.property_interest || '-'}</td>
                      <td className="py-3.5 px-4 text-sm text-slate-600">Corretor</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {leads.length === 0 && <div className="text-center py-12 text-slate-500 text-sm">Nenhum negócio cadastrado. Crie um cliente na Pipeline.</div>}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default Negocios;
