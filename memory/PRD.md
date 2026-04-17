# PRD - ImobCRM

## Implemented
- ✅ Relatórios + Responsivo + Hierarquia + Dashboard Inicial
- ✅ Pipeline Colaborativo (Owner/Follow/Stale/Access Control/Change Owner/Reactivation)
- ✅ Gamificação + Revalidação
- ✅ Comissão + Atribuição ao Owner (closed_by_user_id imutável + filtro defensivo + migração idempotente)
- ✅ Gestão de Equipe — Menu de Ações (Edit/Delete) em cards
- ✅ **Dono — Auto-gerenciamento da própria conta (Fev/2026)**:
  - Kebab menu também aparece no card do Dono (apenas para o próprio Dono logado)
  - Editar próprios dados: nome, e-mail, telefone (role protegida — não alterável nem pelo Dono)
  - Excluir conta com AlertDialog específico ("Excluir minha conta?") + auto-logout após 1.2s
  - Outros usuários continuam bloqueados (403: "Apenas o próprio Dono pode excluir sua conta")
  - Gerente/Corretor ainda não podem auto-excluir
- ✅ Coach IA GPT-4o (Emergent LLM Key)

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
