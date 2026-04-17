# PRD - ImobCRM

## Implemented
- ✅ Relatórios + Responsivo + Hierarquia + Dashboard Inicial
- ✅ Pipeline Colaborativo (Owner/Follow/Stale/Access Control/Change Owner/Reactivation)
- ✅ Gamificação + Revalidação
- ✅ Comissão + Atribuição ao Owner (closed_by_user_id imutável + filtro defensivo)
- ✅ Gestão de Equipe — Menu de Ações (Edit/Delete) em cards
- ✅ Coach IA GPT-4o (Emergent LLM Key)
- ✅ **Migração de Dados de Comissão (Fev/2026)**:
  - `POST /api/admin/migrate-commissions` — idempotente, dono-only, escopo empresa
  - 4 ações: deletar sales órfãs (lead ≠ fechado), recalcular comissão, backfill closed_by_user_id/closed_at/broker_id, limpar flags legadas (tem_comissao, vendido, commission, commission_amount em leads)
  - Executado com sucesso: 7 sales órfãs removidas, 1 atribuição preenchida
  - 2ª execução confirmou idempotência (0 alterações)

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
- Filtros de período no Dashboard
- WebSocket real
- Auditoria de alterações de negócio
- Redefinir senha a partir do menu de equipe
