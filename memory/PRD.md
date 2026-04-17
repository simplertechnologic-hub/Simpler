# PRD - ImobCRM

## Implemented
- ✅ Relatórios Geral + Filtros + Acesso por hierarquia
- ✅ Responsivo (mobile/tablet/desktop)
- ✅ Gamificação com etapas bloqueáveis (WhatsApp/Visita/Proposta/Fechamento)
- ✅ Comissões — Recebido vs Pendente
- ✅ Coach IA GPT-4o (Emergent LLM Key)
- ✅ Pipeline Pipedrive-style + drag-and-drop + etapa Perdidos
- ✅ Collaborative Pipeline (Owner, Followers, 4-day Stale alert)
- ✅ Revalidação Obrigatória ao Voltar Etapa (Fev/2026)
- ✅ Bug Fix — Comissão Recalculada (upsert por lead_id)
- ✅ Pipeline Colaborativo Completo (Access Control, Change Owner UI, Reactivation log)
- ✅ **Comissão Derivada de Status (Fev/2026)**:
  - Ao sair de 'fechado' (qualquer destino incluindo Perdido), a venda (`sales` record) é **deletada** automaticamente
  - Log automático "💸 Comissão removida devido à mudança de status ([old] → [new])"
  - Retornar a 'fechado' + nova confirmação recria a venda via upsert (`handleClosing`)
  - Comissão existe apenas enquanto `status === 'fechado'`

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
- Notificações em tempo real para followers
