# PRD - ImobCRM

## Implemented
- ✅ Relatórios + Responsivo + Hierarquia + Dashboard Realtime
- ✅ Pipeline Colaborativo + Gamificação + Revalidação
- ✅ Comissão + Atribuição ao Owner + Migração idempotente
- ✅ Gestão de Equipe — Menu de Ações (Edit/Delete/Change Gerente) + auto-gerenciamento Dono
- ✅ Dashboard Inicial Completo (Funil trapezoidal SVG, Weekly, Feed, Ranking)
- ✅ Formatação BRL global (R$ 4.700.000,00)
- ✅ Coach IA GPT-4o (Emergent LLM Key)
- ✅ **Evolução Mar/2026**:
  - Card do Pipeline clica → redireciona para /negocio/{id}#observacoes (scroll automático)
  - Botão "Excluir Lead" no NegocioDetalhe apenas quando status === 'perdido' (confirmação antes)
  - Upload real de documentos (base64 em MongoDB, até 8MB) em Documentos + no próprio NegocioDetalhe (box Anexos)
    - Lista, download, exclusão vinculados ao lead, com cascade delete no lead
  - Notificações para Gerente/Dono quando corretor executa visit/proposal/closing (salvos em db.notifications, Header Bell unifica inbox + leads parados)
  - Endpoint `/notifications-feed` com markRead
  - Sidebar editável em NegocioDetalhe (pencil toggle → edita nome, telefone, email, CPF, origem, imóvel, observações inline com save on blur)
  - Máscara de CPF (000.000.000-00) no cadastro e no edit (Pipeline e NegocioDetalhe)
  - Dashboard Leads-por-Etapa em tempo real (polling 10s) com badge "Live"

## Credentials
- DONO: adm@gmail.com / adm1234
- GERENTE: gerente@gmail.com / gerente1234
- CORRETOR: corretor@gmail.com / corretor1234

## Backlog (P1)
- WhatsApp Business API (Meta)
- Google Calendar API

## Backlog (P2)
- Exportação PDF dos Relatórios
- WebSocket real (hoje polling)
- Storage externo para arquivos grandes (hoje base64 limite 8MB)
