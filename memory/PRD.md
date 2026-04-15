# PRD - ImobCRM (CRM Imobiliário SaaS)

## Problem Statement
Sistema SaaS completo para o mercado imobiliário, funcionando como CRM inteligente com automação e IA.

## Architecture
- Frontend: React 19 + Tailwind CSS + Shadcn/UI + Recharts + @hello-pangea/dnd
- Backend: FastAPI + MongoDB (Motor) + JWT Auth
- Design: Dark sidebar (#0F172A) + Light content area (#F8FAFC) + Blue primary (#3B82F6)

## User Personas
1. **Administrador (ADM)**: Acesso total, visão geral, ranking, comissões, gestão de equipe
2. **Corretor**: Acesso restrito aos próprios dados, performance individual

## Core Requirements
- Pipeline Kanban com drag-and-drop
- Gestão de leads e clientes
- Relatórios BI com gráficos
- Ranking de corretores
- Comissões e VGV
- Coach IA para análise de performance
- Integração WhatsApp (estrutura pronta)

## What's Been Implemented (Abril 2026)
- ✅ Sistema completo com 12+ páginas funcionais
- ✅ Login/Cadastro (mockado + backend JWT preparado)
- ✅ Dashboard com KPIs, gráficos e atividades recentes
- ✅ Pipeline Kanban com 5 estágios e drag-and-drop
- ✅ Gestão de Clientes com filtros (Origem, Status, Corretor)
- ✅ Processos com menu expansivo e histórico
- ✅ Documentos por cliente
- ✅ Imóveis (mockado - integração Órulo)
- ✅ Relatórios BI (Corretor e Admin)
- ✅ Ranking de Corretores
- ✅ Comissões com VGV, região e incorporadora
- ✅ Coach IA (mockado)
- ✅ Notificações e Configurações (placeholder)
- ✅ Design ImobCRM replicado fielmente

## Prioritized Backlog
### P0 (Próxima fase)
- Integrar Coach IA com OpenAI real via emergentintegrations
- Backend real para CRUD de leads/clientes/atividades
- Login real com MongoDB + JWT

### P1
- Integração WhatsApp Business API
- Notificações automáticas (WhatsApp, Email, Google Calendar)
- Upload real de documentos (Object Storage)

### P2
- Integração Órulo (API real de imóveis)
- Multi-tenant (múltiplas imobiliárias)
- Responsividade mobile completa
- Reset mensal automático do ranking
