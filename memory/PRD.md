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
- ✅ **NOVO (Fev/2026) — Revalidação Obrigatória ao Voltar Etapa**:
  - Ao mover lead para etapa anterior, validações de etapas posteriores são resetadas (`whatsapp_contacted`, `visit_scheduled`, `proposal_validated`, `closing_validated`)
  - Dados antigos (`proposal_data`, `closing_data`) são **preservados** para prefill
  - Avanço bloqueado até nova validação; botões mostram "Confirmar Proposta/Fechamento" usando dados existentes
  - Timeline registra "⚠️ Etapa reaberta: [nome]. Revalidação necessária por [usuário]"
  - Indicador visual "⚠️ Pendente de validação" nos cards do pipeline e no topo do NegocioDetalhe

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
