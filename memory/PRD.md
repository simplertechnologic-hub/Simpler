# PRD - ImobCRM

## Implemented
- ✅ Relatórios Geral + Filtros + Acesso por hierarquia
- ✅ Responsivo (mobile/tablet/desktop)
- ✅ Gamificação com etapas bloqueáveis + Revalidação ao voltar etapa
- ✅ Comissões — Recebido vs Pendente + Upsert por lead_id + Derivação por status
- ✅ Coach IA GPT-4o (Emergent LLM Key)
- ✅ Pipeline Pipedrive-style + drag-and-drop + Perdidos
- ✅ Collaborative Pipeline (Owner, Followers, Stale alert, Access Control, Change Owner UI, Reactivation log)
- ✅ **Dashboard Inicial Completo (Fev/2026)**:
  - Funil de Vendas (pirâmide invertida) com contagem cumulativa + taxas de conversão entre etapas
  - Endpoint `/api/dashboard/funnel` scoped por role (dono/gerente/corretor)
  - Atividades da Semana (últimos 7 dias) — real: visitas, propostas, fechamentos
  - Endpoint `/api/dashboard/weekly` scoped por role
  - Atividades Recentes em Tempo Real (polling 10s) com badge pulsante
  - Endpoint `/api/activities` (global feed) scoped por role
  - Ranking de Corretores com dados reais (substituiu mock)
  - Badge dinâmico "Visão empresa/equipe/seus leads" conforme role

## Credentials
- DONO: adm@gmail.com / adm1234
- GERENTE: gerente@gmail.com / gerente1234
- CORRETOR: corretor@gmail.com / corretor1234

## Backlog (P1)
- WhatsApp Business API (Meta)
- Google Calendar API

## Backlog (P2)
- Exportação PDF dos Relatórios
- Integração Orulo API
- Relatório "Leads Reabertos" / Auditoria de alterações
- Notificações push para followers
- WebSocket real (hoje é polling 10s — eficiente mas não instantâneo)
