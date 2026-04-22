# ImobCRM — Real Estate CRM SaaS (PRD)

## Problem Statement
Build a modern, scalable, multi-tenant Real Estate CRM SaaS with:
- Pipedrive-style visual pipeline with gamified stage progression
- Multi-tenant company isolation by CNPJ
- Role hierarchy: DONO (Admin), GERENTE (Manager), CORRETOR (Broker)
- Intelligent commissions dashboard and performance reports
- OpenAI-powered "Coach IA" for broker performance analysis
- Full mobile responsiveness

## Architecture
- Frontend: React + TailwindCSS + Shadcn UI + react-beautiful-dnd
- Backend: FastAPI + Motor (MongoDB) + JWT Auth
- Real-time: 15s polling for dashboard updates
- File storage: base64 in MongoDB (documents + avatars)
- LLM: OpenAI GPT-4o via Emergent LLM Key (Coach IA)

## Key Features Implemented
- Multi-tenant isolation + role hierarchy (Dono/Gerente/Corretor)
- Collaborative drag-and-drop pipeline with gamification validation
- Mandatory revalidation on backward pipeline movement
- Collaborative followers + 4-day inactive red alert + "Perdidos" stage
- Real-time Dashboard (trapezoidal funnel, weekly activity, live feed)
- Commission recalculation tied strictly to "fechado" status + closing owner
- Team management via kebab menus (edit role, delete, reset password by Dono)
- Global BRL currency + CPF masks
- Real document uploads (base64) + inline edit sidebar on Negócio Detalhe
- Notifications (bell icon + `/notificacoes` page)
- User Profile (`/perfil`) with avatar upload
- Reports: KPIs, funil, evolução mensal, Top Incorporadoras (Top 3 card)
- Database cleanup (hidden dummy users, removed specific CNPJ)
- Legacy commissions migration

## Changelog (recent)
- [2026-04-22] **Pipeline ↔ Agenda integration**: agendamento de visita no Pipeline cria/atualiza task `task_type=visita, source=pipeline`. Managers (Dono+Gerente direto) recebem notificações automáticas em: agendamento, reagendamento, cancelamento e 1h antes. Endpoints: `POST /api/leads/{id}/schedule-visit`, `DELETE /api/leads/{id}/visit-task`. Cascade delete do lead remove a task de pipeline. Badges "Visita" e "Pipeline" na Agenda.
- [2026-04-22] **Dashboard updates**: Card "Em Contato" → "Em Atendimento". Cards agora interativos: "Total Leads" navega para /pipeline; "Em Atendimento"/"Visitas"/"Fechados" abrem modal flutuante com lista dos leads naquele status. Origem dos Leads com cores distintas por canal (WhatsApp verde, Site azul, Indicação roxo, Portal laranja...).
- [2026-04-22] **Sidebar**: Agenda reposicionada abaixo de Negócios.
- [2026-04-22] **Ranking empresa-wide**: todos os usuários ativos da empresa (dono+gerente+corretor não ocultos) aparecem no ranking, mesmo com 0 vendas. Ranking é visível a todos, não apenas a quem tem vendas.
- [2026-04-22] **Cadastro de cliente (Pipeline)**: removida opção "Eu mesmo" no dropdown de corretor; agora mostra "Selecione o corretor".
- [2026-04-22] **Comissão por data de fechamento**: `month`/`year` da venda são derivados do `signature_date` (data de assinatura), não mais do mês atual. Fechamento em março aparece no bucket de março.
- [2026-04-22] **Phase 1 — Agenda Inteligente** entregue: página `/agenda` (calendário mensal/semanal + lista + filtros + CRUD). Endpoints `/api/tasks/*`. `ReminderWatcher` component (polling 60s).
- [2026-04-20] Rebrand ImobCRM → Simpler.
- [2026-04-18] Reports: 2 novos gráficos (Regiões mais vendidas, Média de VGV Mensal), exportação PDF, remoção do Ranking de Incorporadoras.
- [2026-04-18] Fixed "Leads por Etapa" chart (non-cumulative por status atual).
- [2026-04-18] Removed "Contas de Teste" section from Login screen.

## Backlog
### P1
- **Phase 2 — Google Calendar sync** (aguardando Client ID + Client Secret OAuth do Google Cloud)
- Real WhatsApp Business API (Meta) integration
### P2
- "Alterar Senha" in user Profile with current password confirmation
- Órulo API integration for property synchronization
### Technical Debt
- Refactor `server.py` (>1700 lines) into modular routers under `/app/backend/routes/`

## Key DB Schema
- empresas, usuarios, leads, sales, activities, documents, notifications

## Critical Notes
- Language: Portuguese (always respond in PT-BR)
- Auth token key: `localStorage.getItem('hauscrm_token')`
- MongoDB: always exclude `_id` from responses
- Preview URL: REACT_APP_BACKEND_URL in `/app/frontend/.env`
