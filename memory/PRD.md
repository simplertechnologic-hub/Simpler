# PRD - ImobCRM

## Implemented
- ✅ Relatório Geral completo: 4 KPIs + Evolução Mensal + Funil + Performance por Corretor
- ✅ Filtros avançados: Mês, Corretor, Comparação com mês anterior
- ✅ Controle de acesso por hierarquia (DONO/GERENTE/CORRETOR multi-tenant)
- ✅ Responsivo completo (mobile/tablet/desktop)
- ✅ Gamificação com etapas bloqueáveis (WhatsApp, Visita, Proposta, Fechamento)
- ✅ Comissões com inteligência financeira (Recebido vs Pendente)
- ✅ Coach IA com OpenAI GPT-4o real (Emergent LLM Key)
- ✅ Pipeline Pipedrive-style com drag-and-drop + etapa Perdidos
- ✅ Collaborative Pipeline (Owner, Followers, 4-day Stale Lead alert)
- ✅ Revalidação Obrigatória ao Voltar Etapa (Fev/2026)
- ✅ Bug Fix — Comissão Recalculada (upsert por lead_id)
- ✅ **Pipeline Colaborativo Completo (Fev/2026)**:
  - Access control: corretor só edita/deleta lead se for owner OU follower; DONO/GERENTE têm bypass (mesma empresa)
  - `change-owner` restrito a DONO/GERENTE + UI de "Trocar Proprietário" em NegocioDetalhe (dropdown de corretores)
  - Log automático "🔄 Lead reativado por [usuário] após inatividade" quando interação ocorre após 4+ dias
  - Todos logs de histórico já implementados: follow/unfollow, troca de proprietário, revalidação, reativação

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
- Histórico de alterações do negócio (VGV, taxa, status) — auditoria
