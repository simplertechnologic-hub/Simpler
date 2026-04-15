import React, { useState } from 'react';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Brain, Lightbulb, BookOpen, Target, Users, TrendingUp, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const CoachIA = ({ user, onLogout }) => {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);

  const isAdmin = user?.role === 'admin';

  const generateAnalysis = async () => {
    setLoading(true);
    toast.info('Analisando sua performance...');

    // Simulate AI response for now (will integrate with real AI later)
    setTimeout(() => {
      if (isAdmin) {
        setAnalysis({
          strengths: [
            'Equipe com boa taxa de conversão média (25%)',
            'Tempo de resposta rápido em leads do WhatsApp',
            'Corretores com alta performance em imóveis de médio porte',
          ],
          weaknesses: [
            'Gap na conversão de leads de Portal (apenas 12%)',
            'Follow-up inconsistente após visitas agendadas',
            'Poucos leads na faixa acima de R$ 1M',
          ],
          suggestions: [
            'Implementar reunião semanal de 15min para acompanhamento do pipeline',
            'Criar script padronizado de follow-up pós-visita',
            'Investir em treinamento sobre imóveis de alto padrão',
            'Estabelecer metas semanais individuais de contatos',
          ],
          content: [
            { type: 'Vídeo', title: 'Liderança em Vendas - G4 Educação', source: 'YouTube' },
            { type: 'Livro', title: 'Os 7 Hábitos das Pessoas Altamente Eficazes', source: 'Stephen Covey' },
            { type: 'Curso', title: 'Gestão de Equipes de Alta Performance', source: 'G4 Educação' },
            { type: 'Vídeo', title: 'Como Liderar Equipes Comerciais', source: 'Pablo Marçal' },
          ],
        });
      } else {
        setAnalysis({
          strengths: [
            'Excelente atendimento inicial (nota 9/10)',
            'Boa taxa de conversão em visitas (35%)',
            'Forte performance em leads do WhatsApp',
            'Agendamento de visitas acima da média',
          ],
          weaknesses: [
            'Follow-up após proposta precisa melhorar',
            'Poucos fechamentos em imóveis acima de R$ 800k',
            'Tempo médio de resposta de 2h (ideal: 30min)',
          ],
          suggestions: [
            'Ligar para leads de proposta em até 24h após envio',
            'Estudar técnicas de negociação para imóveis premium',
            'Configurar respostas automáticas no WhatsApp',
            'Agendar 2 visitas por dia como meta fixa',
          ],
          content: [
            { type: 'Vídeo', title: 'Técnicas de Fechamento para Corretores', source: 'YouTube' },
            { type: 'Livro', title: 'O Corretor de Imóveis de Sucesso', source: 'Guilherme Machado' },
            { type: 'Curso', title: 'Vendas Consultivas no Mercado Imobiliário', source: 'Udemy' },
            { type: 'Vídeo', title: 'Mentalidade de Vendedor de Alta Performance', source: 'Pablo Marçal' },
          ],
          bestClients: ['Casais 30-40 anos', 'Investidores', 'Primeira compra'],
          bestDevelopers: ['MRV', 'Cyrela'],
        });
      }
      setLoading(false);
      toast.success('Análise gerada com sucesso!');
    }, 2000);
  };

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-6 lg:p-8 animate-fade-in">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight" data-testid="coach-title">Coach IA</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {isAdmin ? 'Análise de performance da equipe' : 'Análise individual de performance'}
            </p>
          </div>
          <Button
            onClick={generateAnalysis}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 gap-2 text-white"
            data-testid="generate-analysis-btn"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
            {loading ? 'Analisando...' : 'Gerar Análise'}
          </Button>
        </div>

        {!analysis && !loading && (
          <Card className="border border-slate-200 shadow-sm">
            <CardContent className="p-12 text-center">
              <div className="p-4 bg-blue-50 rounded-2xl w-fit mx-auto mb-4">
                <Brain className="w-10 h-10 text-blue-600" strokeWidth={1.5} />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Análise de Performance com IA</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                {isAdmin
                  ? 'Clique em "Gerar Análise" para receber um diagnóstico completo da performance da sua equipe, com sugestões de melhoria e conteúdos recomendados.'
                  : 'Clique em "Gerar Análise" para receber um diagnóstico personalizado da sua performance, com estratégias práticas e conteúdos recomendados.'}
              </p>
            </CardContent>
          </Card>
        )}

        {analysis && (
          <div className="space-y-4">
            {/* Strengths & Weaknesses */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card className="border border-slate-200 shadow-sm border-l-4 border-l-emerald-500" data-testid="strengths-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                    <Target className="w-4 h-4 text-emerald-600" /> Pontos Fortes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2.5">
                    {analysis.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 flex-shrink-0" />
                        {s}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card className="border border-slate-200 shadow-sm border-l-4 border-l-amber-500" data-testid="weaknesses-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-amber-600" /> Pontos a Melhorar
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2.5">
                    {analysis.weaknesses.map((w, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 flex-shrink-0" />
                        {w}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>

            {/* Suggestions */}
            <Card className="border border-slate-200 shadow-sm" data-testid="suggestions-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-blue-600" /> Sugestões de Melhoria
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {analysis.suggestions.map((s, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                      <span className="text-xs font-bold text-blue-600 bg-blue-100 rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0">{i + 1}</span>
                      <p className="text-sm text-slate-700">{s}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recommended Content */}
            <Card className="border border-slate-200 shadow-sm" data-testid="content-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-purple-600" /> Conteúdos Recomendados
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {analysis.content.map((c, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 transition-all cursor-pointer">
                      <div className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase ${
                        c.type === 'Vídeo' ? 'bg-red-100 text-red-700' :
                        c.type === 'Livro' ? 'bg-green-100 text-green-700' :
                        'bg-purple-100 text-purple-700'
                      }`}>
                        {c.type}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{c.title}</p>
                        <p className="text-xs text-slate-500">{c.source}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Best Clients & Developers (Corretor only) */}
            {!isAdmin && analysis.bestClients && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card className="border border-slate-200 shadow-sm" data-testid="best-clients-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-600" /> Tipos de Clientes com Maior Conversão
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {analysis.bestClients.map((c, i) => (
                        <span key={i} className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm font-medium border border-blue-200">{c}</span>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-slate-200 shadow-sm" data-testid="best-developers-card">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base font-semibold text-slate-900 flex items-center gap-2">
                      <Target className="w-4 h-4 text-emerald-600" /> Incorporadoras com Melhor Performance
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {analysis.bestDevelopers.map((d, i) => (
                        <span key={i} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-sm font-medium border border-emerald-200">{d}</span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default CoachIA;
