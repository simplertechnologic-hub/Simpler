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
- [2026-04-22] **Phase 1 — Agenda Inteligente** entregue: página `/agenda` (calendário mensal/semanal + lista de tarefas do dia + filtros Hoje/Atrasadas/Próx 7 dias/Minhas/Equipe), CRUD completo, prioridades com cores, destaque de atrasadas + indicadores no calendário. Novos endpoints: `POST/GET/PUT/DELETE /api/tasks`, `POST /api/tasks/{id}/complete`, `GET /api/tasks/calendar`, `GET /api/tasks/reminders`. `ReminderWatcher` component faz polling a cada 60s e dispara toasts para lembretes (1h / 10min / no horário / atrasada). Phase 2 (Google Calendar sync) pendente de credenciais OAuth.
- [2026-04-20] Rebrand ImobCRM → Simpler (logo nova em `/public/logo.png`, nome em Sidebar/Header/Login/Register, title da aba).
- [2026-04-18] Added two new charts on Relatórios: "Regiões mais vendidas" (horizontal bar) and "Média de VGV Mensal" (KPI card). Backed by new endpoints `/api/reports/top-regioes` and `/api/reports/vgv-monthly-average` (role-scoped, month/year filter, auto-refresh every 30s).
- [2026-04-18] Fixed "Leads por Etapa" chart on Dashboard: new endpoint `/api/dashboard/leads-by-stage` returns non-cumulative counts (each lead counts only in its current status). Added "Perdido" stage and real-time polling refresh.
- [2026-04-18] Added "Exportar PDF" button on Relatórios page (html2canvas + jsPDF, multi-page A4).
- [2026-04-18] Removed "Contas de Teste" section from Login screen (test users retained in DB, only hidden from UI).
- [2026-04-18] Removed "Ranking de Incorporadoras" table from Relatórios (Top Incorporadoras card preserved).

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
