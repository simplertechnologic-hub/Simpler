# PRD - ImobCRM

## Implemented
- ✅ Relatório Geral completo: 4 KPIs + Evolução Mensal + Funil + Performance por Corretor
- ✅ Filtros avançados: Mês, Corretor, Comparação com mês anterior
- ✅ Controle de acesso por hierarquia (DONO/GERENTE/CORRETOR multi-tenant)
- ✅ Responsivo completo (mobile/tablet/desktop)
- ✅ Gamificação com etapas bloqueáveis (WhatsApp, Visita, Proposta, Fechamento)
- ✅ Comissões com inteligência financeira (Recebido vs Pendente)
- ✅ Coach IA com OpenAI GPT-4o real (Emergent LLM Key)
- ✅ Pipeline Pipedrive-style com drag-and-drop
- ✅ Collaborative Pipeline (Owner, Followers, 4-day Stale Lead alert)
- ✅ **Revalidação Obrigatória ao Voltar Etapa** (Fev/2026):
  - Retrocesso reseta flags de validação; dados preservados para prefill
  - Timeline: "⚠️ Etapa reaberta"; badge "Pendente validação" nos cards
- ✅ **Bug Fix — Comissão Recalculada corretamente (Fev/2026)**:
  - `POST /api/sales` agora é **upsert por lead_id** (update se existe, create se não)
  - `commission_amount` sempre recalculado: `vgv * commission_rate / 100`
  - Nunca há soma/acumulação; edição de VGV substitui o valor totalmente
  - Dedupe executado no banco (1 duplicata removida)

## Credentials
- DONO: adm@gmail.com / adm1234
- GERENTE: gerente@gmail.com / gerente1234
- CORRETOR: corretor@gmail.com / corretor1234

## Backlog (P1)
- Integração WhatsApp Business API (Meta): Phone Number ID, Access Token, App Secret, Verify Token
- Integração Google Calendar API (hoje mockado)

## Backlog (P2)
- Exportação PDF dos Relatórios
- Integração Orulo API para sincronização de imóveis
- Relatório "Leads Reabertos" (KPI de qualidade de processo)
