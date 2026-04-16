# PRD - ImobCRM (CRM Imobiliário SaaS Multi-Tenant)

## Architecture
- Frontend: React 19 + Tailwind + Shadcn/UI + Recharts + @hello-pangea/dnd
- Backend: FastAPI + MongoDB + JWT + emergentintegrations (OpenAI GPT-4o)
- Storage: Emergent Object Storage

## What's Implemented (Abril 2026 - Reestruturação)
- ✅ **Pipeline**: Centraliza operação com "+ Novo Cliente" modal completo
- ✅ **Negócios**: Nova aba substituindo Processos/Clientes - lista todos leads com click-to-detail
- ✅ **Negócio Detalhe**: Página estilo Pipedrive com 3 colunas (dados cliente, ações/notas, timeline)
- ✅ **Imóveis**: CRUD próprio - cadastro, listagem e exclusão (sem mock)
- ✅ **Relatórios**: Tabela "Performance por Corretor" (Leads, Visitas, Fechamentos, Taxa, Tempo)
- ✅ **Clientes removido**, **Processos renomeado para Negócios**
- ✅ Hierarquia DONO/GERENTE/CORRETOR em todos os endpoints
- ✅ Coach IA real com OpenAI GPT-4o
- ✅ Object Storage para documentos
- ✅ WhatsApp webhook estrutura completa

## Credentials
- DONO: adm@gmail.com / adm1234
- GERENTE: gerente@gmail.com / gerente1234
- CORRETOR: corretor@gmail.com / corretor1234
