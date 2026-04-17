# PRD - ImobCRM

## Implemented
- ✅ Relatórios Geral + Filtros + Acesso por hierarquia
- ✅ Responsivo (mobile/tablet/desktop)
- ✅ Gamificação com etapas bloqueáveis + Revalidação ao voltar etapa
- ✅ Pipeline Pipedrive-style + drag-and-drop + Perdidos
- ✅ Collaborative Pipeline (Owner, Followers, Stale alert, Access Control, Change Owner UI, Reactivation log)
- ✅ Dashboard Inicial Completo (Funil pirâmide invertida, Weekly real, Feed tempo real, Ranking real)
- ✅ Coach IA GPT-4o (Emergent LLM Key)
- ✅ **Comissão + Atribuição de Vendas (Fev/2026)** — versão final:
  - Sale só existe enquanto lead.status === 'fechado' (delete automático ao sair + filtro defensivo em GET)
  - Comissão sempre recalculada: `vgv * rate / 100` (sem acumulação, upsert por lead_id)
  - `broker_id` = **owner_id do lead no momento do fechamento** (não o criador/closer)
  - `closed_by_user_id` + `closed_at` salvos imutavelmente
  - Troca de owner pós-venda NÃO afeta atribuição histórica
  - Filtro defensivo `filter_sales_by_closed_leads` aplicado em `/sales`, `/ranking`, `/commissions`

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
- Filtros de período no Dashboard (Hoje/7d/30d/Mês)
- WebSocket real (hoje polling 10s)
- Auditoria completa de alterações de negócio
