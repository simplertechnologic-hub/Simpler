# PRD - ImobCRM (CRM Imobiliário SaaS Multi-Tenant)

## Architecture
- Frontend: React 19 + Tailwind + Shadcn/UI + Recharts + @hello-pangea/dnd
- Backend: FastAPI + MongoDB + JWT + emergentintegrations (OpenAI GPT-4o)
- Storage: Emergent Object Storage
- Design: Dark sidebar (#0F172A) + Light content (#F8FAFC) + Blue primary (#3B82F6)

## Multi-Tenant Hierarchy (IMPLEMENTED)
- **DONO**: Acesso total à empresa (leads, vendas, corretores, gerentes, ranking, comissões)
- **GERENTE**: Vê self + corretores vinculados + dados da equipe
- **CORRETOR**: Vê apenas seus próprios dados
- Isolamento por CNPJ/empresa_id
- Cadastro inteligente: DONO cria empresa, GERENTE/CORRETOR entram por CNPJ
- Sistema de aprovação de usuários pendentes

## What's Implemented (Abril 2026)
- ✅ Hierarquia DONO/GERENTE/CORRETOR multi-tenant
- ✅ Cadastro aberto com 3-step wizard (Perfil → CNPJ → Dados)
- ✅ Filtros de hierarquia em TODAS as queries (leads, sales, ranking, commissions, stats)
- ✅ Página de Gestão de Equipe (criar/aprovar/rejeitar usuários)
- ✅ 12+ páginas: Dashboard, Pipeline Kanban, Clientes, Processos, Documentos, Imóveis, Relatórios, Ranking mensal, Comissões, Coach IA, Equipe
- ✅ Coach IA com OpenAI GPT-4o real
- ✅ Object Storage para documentos
- ✅ WhatsApp webhook (estrutura pronta)
- ✅ JWT auth real com MongoDB
- ✅ Seed data: 1 empresa, 1 dono, 1 gerente, 3 corretores, 9 leads, 5 vendas

## Credentials
- DONO: adm@gmail.com / adm1234
- GERENTE: gerente@gmail.com / gerente1234
- CORRETOR: corretor@gmail.com / corretor1234
- CNPJ Demo: 12.345.678/0001-99

## Backlog
### P0: WhatsApp Business API com credenciais reais
### P1: Integração Órulo, mobile PWA, export PDF
### P2: Google Calendar real, multi-idioma
