# PRD - ImobCRM (CRM Imobiliário SaaS)

## Problem Statement
Sistema SaaS completo para mercado imobiliário com CRM inteligente, automação e IA.

## Architecture
- Frontend: React 19 + Tailwind CSS + Shadcn/UI + Recharts + @hello-pangea/dnd
- Backend: FastAPI + MongoDB (Motor) + JWT Auth + emergentintegrations
- AI: OpenAI GPT-4o via Emergent Universal Key
- Storage: Emergent Object Storage
- Design: Dark sidebar (#0F172A) + Light content (#F8FAFC) + Blue primary (#3B82F6)

## What's Been Implemented (Abril 2026 - Fase 2)
### Backend Real (FastAPI + MongoDB)
- ✅ JWT Authentication (register/login/me)
- ✅ CRUD completo: Leads, Activities, Sales
- ✅ Stats API (total_leads, em_contato, visitas, fechados)
- ✅ Ranking API (vendas mensais com filtro mês/ano)
- ✅ Commissions API (VGV, comissões, regiões, incorporadoras)
- ✅ Document Upload (Emergent Object Storage)
- ✅ Coach IA (OpenAI GPT-4o real)
- ✅ WhatsApp Webhook (estrutura completa com auto-create lead)
- ✅ Monthly Ranking Reset/Archive
- ✅ Seed Data (3 corretores, 9 leads, 5 vendas, atividades)

### Frontend (12+ páginas com dados reais)
- ✅ Dashboard com KPIs reais do MongoDB
- ✅ Pipeline Kanban com leads reais + drag-and-drop atualiza backend
- ✅ Clientes com filtros (Origem, Status, Corretor para admin)
- ✅ Processos com menu expansivo
- ✅ Documentos com upload real
- ✅ Imóveis (mockado - Órulo)
- ✅ Relatórios BI
- ✅ Ranking com dados reais de vendas
- ✅ Comissões com VGV real
- ✅ Coach IA com OpenAI GPT-4o REAL
- ✅ Notificações/Configurações (placeholders)

## Prioritized Backlog
### P0
- Conectar WhatsApp Business API com credenciais reais do cliente
- Implementar notificações automáticas diárias

### P1
- Integração Órulo (API real de imóveis)
- Multi-tenant (múltiplas imobiliárias)
- Responsividade mobile completa

### P2
- Google Calendar integration real
- Email notifications (SendGrid/Resend)
- Exportação de relatórios em PDF
