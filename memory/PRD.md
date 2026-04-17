# PRD - ImobCRM

## Implemented
- ✅ Relatórios Geral + Filtros + Acesso por hierarquia
- ✅ Responsivo (mobile/tablet/desktop)
- ✅ Gamificação com etapas bloqueáveis + Revalidação ao voltar etapa
- ✅ Pipeline Pipedrive-style + drag-and-drop + Perdidos + Collaborative
- ✅ Dashboard Inicial Completo (Funil, Weekly real, Feed tempo real, Ranking real)
- ✅ Coach IA GPT-4o (Emergent LLM Key)
- ✅ Comissão + Atribuição ao Owner (closed_by_user_id imutável, filtro defensivo)
- ✅ **Gestão de Equipe — Menu de Ações em Cards (Fev/2026)**:
  - Kebab menu overlay (absolute top-right, opacity-0 → hover)
  - Dropdown: Editar usuário + Excluir usuário (destrutivo vermelho)
  - Edit Dialog: Nome, E-mail, Telefone, Função (Gerente/Corretor, apenas para Dono)
  - Delete AlertDialog com confirmação
  - Regras de negócio:
    - Dono NÃO pode ser excluído (403)
    - Dono NÃO pode excluir a si mesmo
    - Gerente só pode editar/excluir seus corretores
    - Role do Dono não pode ser alterada
  - Validação frontend: email regex, campos obrigatórios
  - Layout 100% preservado (cards sem mudança de tamanho/posição)
  - Backend: `DELETE /api/users/{id}` + `PUT /api/users/{id}/edit` estendido para role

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
