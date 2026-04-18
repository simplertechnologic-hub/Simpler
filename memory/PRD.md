# PRD - ImobCRM

## Architecture (Feb/2026)
- **Frontend**: React + Tailwind + Shadcn (/app/frontend)
- **Backend**: FastAPI + Motor async (/app/backend/server.py)
- **Database**: MongoDB (local cluster em `MONGO_URL` do .env)
  - Collections: `empresas`, `usuarios`/`users`, `leads`, `sales`, `activities`, `documents`, `notifications`
  - Sem ORM — Motor queries diretas
  - Conexão via `motor.motor_asyncio.AsyncIOMotorClient(MONGO_URL)` + `db[DB_NAME]`
- **Auth**: JWT via `passlib[bcrypt]` (auth.py)
- **Storage**: documentos e avatars em base64 dentro do Mongo (até 8MB doc / 2MB avatar)

## Implemented
- ✅ Multi-tenant por CNPJ + hierarquia Dono/Gerente/Corretor
- ✅ Pipeline (6 etapas) + drag-and-drop + gamificação + revalidação
- ✅ Comissões (atribuição ao owner + filtro defensivo + migração idempotente)
- ✅ Dashboard (Funil SVG, Weekly, Leads por Etapa Live)
- ✅ Gestão de Equipe + Reset Senha + Edit/Delete/Change Gerente
- ✅ Coach IA GPT-4o
- ✅ Documentos (upload real + Expand/Collapse por lead)
- ✅ Notificações automáticas + página `/notificacoes` completa
- ✅ Formatação BRL global
- ✅ Máscara CPF
- ✅ **Evolução Mar/2026**:
  - **Perfil do usuário** (`/perfil`): editar nome/email/telefone + upload de foto (avatar)
  - Avatar clicável no Header → abre `/perfil`
  - **Top Incorporadoras** (card Top 3 + tabela completa no Relatórios) com sales_count, total_vgv, ticket_medio, total_commission
  - **Swap ordem** TM Visita → TM Fechamento (KPIs + tabela Performance)
  - **Hide test users**: `@imobcrm.com` seeds marcados `hidden=true`, filtrados em `GET /users` (3 usuários visíveis vs 5 antes)
  - **Cleanup CNPJ 62581732000170**: verificado — não existia na base
  - Endpoint `POST /api/admin/cleanup-empresa` para deletar empresas por CNPJ (Dono-only)

## Credentials
- DONO: adm@gmail.com / adm1234
- GERENTE: gerente@gmail.com / gerente1234
- CORRETOR: corretor@gmail.com / corretor1234

## Backlog
- **P1**: WhatsApp Business API (Meta) / Google Calendar API
- **P2**: WebSocket real / Storage externo / PDF export
