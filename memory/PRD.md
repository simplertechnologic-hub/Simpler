# PRD - ImobCRM

## Implemented
- ✅ Relatórios + Responsivo + Hierarquia + Dashboard Inicial
- ✅ Pipeline Colaborativo (Owner/Follow/Stale/Access Control/Change Owner/Reactivation)
- ✅ Gamificação + Revalidação
- ✅ Comissão + Atribuição ao Owner (closed_by_user_id imutável + filtro defensivo + migração idempotente)
- ✅ Gestão de Equipe — Menu de Ações (Edit/Delete/Change Gerente) em cards
- ✅ Coach IA GPT-4o (Emergent LLM Key)
- ✅ **Grande Entrega Consolidada (Fev/2026)**:
  - **Permissões**: Dono altera gerente_id de corretor via edit_user. Delete lead em cascata (sales + activities + documents)
  - **Documentação**: mocks removidos, lista todos os leads reais do pipeline com upload (stub)
  - **Relatórios**: substituído "Tempo Médio" por `tempo_medio_fechamento` + `tempo_medio_visita` (calculados de activities)
  - **Formatação BRL global**: utility `formatBRL` aplicada em Comissões/Ranking/Dashboard/Imóveis/NegocioDetalhe
  - **Notificações**: endpoint `/api/notifications` + Bell com dropdown no Header (polling 60s; threshold 3d corretor / 5d gerente+dono)
  - **Cadastro Lead**: Origem agora "Campanha de Anúncio" / "Carteira Corretor"
  - **Dashboard Funnel**: redesenho trapezoidal SVG (sem biblioteca) com percentual lateral + conversão
  - **Pipeline Barra Clicável**: removidos botões "Mover para"; barra superior do NegocioDetalhe agora clica para mudar etapa (com validação gamificada); Perdido visível no final
  - **WhatsApp/Visita**: removidos do topo; agora no box "Ações"; WhatsApp abre `wa.me/55{digits}`; Visita com date picker
  - **Dono auto-follow**: todo lead criado inclui automaticamente todos os donos da empresa em followers[]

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
- WebSocket real (polling ok por enquanto)
- Upload real de arquivos em Documentação
