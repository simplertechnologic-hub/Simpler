# PRD - ImobCRM

## Implemented
- ✅ Sistema completo de multi-tenant por CNPJ + hierarquia Dono/Gerente/Corretor
- ✅ Pipeline Kanban + drag-and-drop + 6 etapas (Lead Novo → Em Atendimento → Visita → Proposta → Fechado → Perdido)
- ✅ Gamificação com revalidação ao voltar etapa
- ✅ Comissões (atribuição ao owner no fechamento, imutável após)
- ✅ Dashboard completo (Funil trapezoidal SVG, Weekly real, Leads por Etapa Live, Ranking real)
- ✅ Gestão de Equipe + Menu de Ações (Edit/Delete/Change Gerente)
- ✅ Coach IA GPT-4o (Emergent LLM Key)
- ✅ Documentos reais (upload/download/delete base64 até 8MB)
- ✅ Notificações automáticas Gerente/Dono (visit/proposal/closing do corretor)
- ✅ Sidebar editável do lead (pencil toggle + save on-blur)
- ✅ Cascade delete (leads → sales + activities + documents + notifications)
- ✅ Formatação BRL global (R$ 4.700.000,00)
- ✅ Máscara CPF
- ✅ **Evolução Mar/2026 (seção 2)**:
  - **Redefinição de senha pelo Dono**: endpoint `PUT /api/users/{id}/reset-password` + UI em Equipe (item "Redefinir senha" no kebab dropdown; dialog com input password visível + botão "Gerar senha"; após salvar, dialog exibe plaintext uma única vez com botão Copiar)
  - Senhas são bcrypt-hashed (não recuperáveis), então "verificar" = definir nova senha e vê-la no momento
  - Restrições: apenas Dono pode redefinir; Dono não pode redefinir outro Dono; Corretor/Gerente 403
  - **Página `/notificacoes` completa**: lista + detalhe lado-a-lado, texto ampliado, "Abrir negócio", "Marcar todas lidas"
  - **Bell no Header**: clique em item redireciona para `/notificacoes` com `state.selectedId` para abrir a notificação direto no detalhe + link "Ver todas"

## Credentials
- DONO: adm@gmail.com / adm1234
- GERENTE: gerente@gmail.com / gerente1234
- CORRETOR: corretor@gmail.com / corretor1234

## Backlog (P1)
- WhatsApp Business API (Meta)
- Google Calendar API

## Backlog (P2)
- WebSocket real (hoje polling 10s/60s)
- Storage externo para arquivos grandes
- PDF export de relatórios
