# Architecture: Gestão de Oficina (rebuild do ciclo central do Oficina Integrada)

Base: `replica/recon.md` (42 telas, 10 fluxos, ~29 entidades) e `replica/features.csv` (68 funcionalidades: 37 must / 22 should / 9 could).
Clean room: derivado apenas de comportamento observável e fontes públicas. Nenhuma rota, tabela, string ou asset do original foi copiado.

## Stack

| layer | choice | why |
| --- | --- | --- |
| web | Next.js 15 (App Router) + TypeScript | Uma base de código para SPA, server actions e rotas de API; o mercado de SaaS BR já conhece |
| styling | Tailwind + design tokens de `/replica-design` | Tabelas densas e formulários grandes ficam consistentes sem escrever CSS por tela |
| mobile | Web responsiva primeiro; Expo (React Native) depois | O fluxo da oficina acontece no balcão; app nativo só depois do loop validado |
| database | Supabase Postgres (plan free → pro) | RLS resolve multi-tenancy por oficina no banco, sem serviço de autorização extra |
| ORM | Drizzle | SQL explícito para agregações de O.S./DRE, tipagem forte, migrations enxutas |
| auth | Supabase Auth (e-mail/senha + convite) | Já fornece sessão, recuperar senha e `auth.uid()` para as policies |
| payments | Stripe Checkout + Billing (assinatura SaaS) | O pagamento da assinatura não se confunde com o pagamento da O.S. da oficina |
| email | Resend | Transacional simples, domínio próprio, bom custo inicial |
| SMS / WhatsApp | Provedor próprio (Twilio/Evolution) com chaves do usuário; `wa.me` no slice 1 | Nenhuma dependência dos créditos ou endpoints privados do original |
| jobs | Inngest (ou Vercel Cron no início) | Lembretes e expiração de trial com retry e idempotência sem worker próprio |
| files | Supabase Storage, bucket `atendimento` | Fotos de checklist na mesma autorização RLS do resto dos dados |
| hosting | Vercel | Deploy por commit, preview por branch, cron e functions no mesmo lugar |

Se você já tem stack preferida, trocamos a camada correspondente — o schema e as rotas não dependem do framework.

## Schema

Tabelas: **36**. Access rules: **row level security no Supabase**, com `org_id` em toda tabela de negócio e a claim `org_id` da sessão validada por `public.current_org_id()`. Não há acesso `authenticated` a `webhook_events`; apenas `service_role`.

SQL completo em `replica/schema.sql` (primeira migration). Pontos que o SQL já resolve:

```sql
-- numeracao por oficina, sem MAX()+1 solto
constraint service_orders_number_unique unique (org_id, number);

-- uma aba de caixa aberta por oficina
create unique index cash_registers_one_open_uq on cash_registers (org_id)
  where status = 'open';

-- dois agendamentos nao podem colidir para o mesmo responsavel
constraint appointments_no_overlap exclude using gist (
  responsible_id with =,
  tstzrange(starts_at, ends_at, '[)') with &&
) where (responsible_id is not null and status <> 'cancelled');

-- webhook repetido nao processa duas vezes
constraint webhook_events_unique unique (provider, event_id);
```

Grupos: identidade/tenant (4), configuração (8), clientes/veículos (3), O.S. e orçamento da O.S. (8), orçamento simples (2), agenda/notificações (2), negociação/financeiro/caixa/PDV (9), integração/auditoria (2). FKs usam `cascade` para filhos da O.S., `restrict` para cliente/veículo/domínios históricos e `set null` para catálogo excluído. Todo valor monetário é `integer` centavos + `currency char(3)`, todo horário é `timestamptz` em UTC com `timezone` na oficina.

**Custo nunca vaza:** `budget_items.cost_cents` e `products.cost_cents` são internos. O DTO público da O.S. e do orçamento enviado ao cliente não serializa essas colunas — se expormos via PostgREST, será por view própria, não pela tabela.

## API

Rotas em Next.js Route Handlers + server actions. `who` = membro ativo da oficina da sessão, salvo indicado. Fluxos F01–F10 vêm de `recon.md`. Nenhuma chamada a endpoint privado do original.

| method path | does | who | input | output | flow |
| --- | --- | --- | --- | --- | --- |
| POST /api/onboarding | cria oficina + owner + trial | usuário autenticado; grava com `service_role` numa transação | nome, e-mail, telefone, CPF/CNPJ | org_id, member_id | F01 |
| POST /api/invitations | convida colaborador ou vincula chave legada | owner/manager | e-mail, role, kind | invitation | F01 |
| POST /api/invitations/accept | aceita convite e entra na oficina | usuário autenticado | token | org_id | F01 |
| GET /api/me | perfil + oficinas + preferências | membro | — | perfil, memberships | F01 |
| PATCH /api/me | atualiza nome/avatar/locale | membro | fields | perfil | F01 |
| GET,POST /api/settings/options | lista/cria situações, localizações, setores, formas de pagamento | owner/manager | domain, nome | opções | F02, F29 |
| PATCH,DELETE /api/settings/options/[id] | renomeia/desativa domínio (não apaga se em uso) | owner/manager | fields | opção | F29 |
| GET,POST /api/settings/message-templates | modelos de SMS/e-mail/WhatsApp | owner/manager | kind, channel, corpo | template | F04, F40 |
| GET,POST /api/settings/checklists | modelos de inspeção com foto padrão | owner/manager | título, foto | template | F06, S14 |
| GET,POST /api/settings/checklists/[id]/items | itens do checklist | owner/manager | descrição, posição, tipo | item | F06 |
| GET,POST /api/settings/team | lista/convida equipe | owner/manager | — | membros | F29 |
| PATCH /api/settings/team/[id] | papel, ativo/inativo | owner | role, active | membro | F29 |
| GET,POST /api/clients | busca paginada (nome/endereço/placa/CPF/CNPJ) + cadastro | membro | q, por, page | clientes | F02 |
| GET,PATCH,DELETE /api/clients/[id] | detalhe, edição, inativação | membro | fields | cliente | F02 |
| GET /api/clients/[id]/history | O.S., orçamentos e agendamentos do cliente | membro | — | timeline | F02 |
| GET,POST /api/vehicles | busca por placa/marca/modelo/cliente/código + cadastro | membro | q, por, page | veículos | F02, F08 |
| GET,PATCH,DELETE /api/vehicles/[id] | detalhe e edição | membro | fields | veículo | F02 |
| GET,POST /api/service-orders | lista com busca simples e avançada; abertura da O.S. | membro | filtros, page | O.S. | F02, F03 |
| GET,PATCH /api/service-orders/[id] | painel da O.S.; edição com `version` | membro | fields, version | O.S. + itens | F02 |
| GET,POST /api/service-orders/[id]/items | itens do orçamento (qtd, descrição, func, setor, valor) | membro | item | itens + total | F02, F09 |
| PATCH,DELETE /api/service-orders/[id]/items/[itemId] | edita/remove item, recalcula total | membro | fields | item | F02 |
| POST /api/service-orders/[id]/approval | aprova/nega item ou a O.S. inteira | owner/manager | item_id?, decision | status | F02, F09 |
| GET,POST /api/service-orders/[id]/part-requests | solicitações de peças | membro | categoria, qtd, códigos | solicitações | F05 |
| GET,POST /api/service-orders/[id]/checklist | aplica/renderiza modelos na O.S. | membro | template_id | runs | F06 |
| POST /api/service-orders/[id]/checklist/[runId]/answers | respostas e fotos do checklist | membro | item_id, answer | answer | F06 |
| GET /api/service-orders/[id]/photos | galeria da O.S. | membro | — | fotos | F06 |
| POST /api/service-orders/[id]/photos/upload-url | URL assinada (<=10 min) para upload | membro | filename, mime | url, path | F06 |
| GET /api/service-orders/[id]/analysis | tempo por situação/localização/etapa | membro | — | métricas | F02 |
| POST /api/service-orders/[id]/send | envia por e-mail/WhatsApp/link, com gate de aprovação | membro | channel, recipients, template | notification_id | F02, F09 |
| GET,POST /api/service-orders/[id]/negotiation | negocia desconto/juros/forma/parcelas | owner/manager | fields, version | negociação + parcelas | F09 |
| POST /api/service-orders/[id]/kanban-move | move cartão e registra tempo na etapa | membro | stage_id, version | O.S. | F05 |
| GET /api/service-orders/export | CSV, CSV detalhado, backup detalhado | owner/manager | format, filtros | arquivo | F03 |
| GET,POST /api/simple-budgets | proposta simples com validade (10 dias) | membro | cliente, veículo, validade | orçamento | F10 |
| GET,PATCH /api/simple-budgets/[id] | detalhe, itens e edição | membro | fields | orçamento + itens | F10 |
| POST /api/simple-budgets/[id]/send | envia proposta válida ao cliente | membro | channel | notification_id | F10 |
| GET,POST /api/appointments | agenda dia/semana/mês + cadastro com alerta | membro | range, fields | agendamentos | F04 |
| PATCH,DELETE /api/appointments/[id] | reagenda/cancela (reeschedula alerta) | membro | fields | agendamento | F04 |
| GET /api/notifications | fila e histórico de envios | membro | status, page | notificações | F04 |
| POST /api/notifications/[id]/retry | reenvia falha com novo attempt | owner/manager | — | notificação | F04 |
| GET,POST /api/catalog/services | tabela de serviços e valores | membro | nome, valor | serviços | F02 |
| GET,PATCH,DELETE /api/catalog/services/[id] | edita/desativa serviço | owner/manager | fields | serviço | F02 |
| GET,POST /api/catalog/products | produtos/estoque | membro | nome, código, saldo | produtos | F02 |
| PATCH /api/catalog/products/[id] | preço, custo, saldo mínimo | membro | fields | produto | F02 |
| GET,POST /api/suppliers | fornecedores e contatos | membro | fields | fornecedor | F23 |
| POST /api/inventory/stock-adjustments | baixa/entrada atômica de estoque | membro | product_id, delta | produto | F02 |
| GET,POST /api/finance/accounts | contas a pagar/receber com filtros | membro | kind, status, vencimento | contas | F07, F09 |
| PATCH /api/finance/accounts/[id] | quita/cancela conta | owner/manager | status, paid_at | conta | F07 |
| GET,POST /api/finance/cash-registers | caixa atual e histórico | membro | — | caixas | F07 |
| POST /api/finance/cash-registers/[id]/close | conferência e fechamento | owner/manager | closing_cents | caixa | F07 |
| POST /api/finance/cash-registers/[id]/movements | entrada/saída no caixa | membro | kind, amount | movimento | F07 |
| GET,POST /api/finance/sales | PDV/balcão | membro | itens, forma de pagamento | venda | F07 |
| GET /api/reports/dre | receita bruta/líquida, custos, lucro (opção "só quitadas") | owner/manager | período, only_paid | DRE | F07 |
| GET /api/reports/summary | cards do dashboard (aprovadas, entregues, aguardando) | membro | período | métricas | F02 |
| POST /api/webhooks/stripe | assinatura SaaS: checkout, renovação, cancelamento | Stripe (firma validada) | evento | 200/409 | F01 |
| POST /api/webhooks/provider-status | entrega de SMS/e-mail/WhatsApp | provedor (firma validada) | evento | 200 | F04 |

**Webhooks in:** Stripe (billing da assinatura), Resend/Twilio/Evolution (status de entrega). **Webhooks out:** nenhum no slice 1; links assinados para o cliente, sem push para sistemas de terceiros.

**Jobs:** `reminders:send` (a cada 1 min — lê `notifications` com `scheduled_for <= now()`, dedupe por `idempotency_key`), `appointments:alert` (a cada 5 min — cria notificações para `alert_at`), `subscriptions:sync` (diário — expira trial e sincroniza Stripe), `data:retention` (semanal — remove objetos órfãos do Storage e aplica exclusão LGPD).

Fora da API, quando viabilizados: leitura de placa por OCR/provedor oficial, SEFAZ (NF-e/NFS-e/NFC-e), assinatura eletrônica, cobrança por PIX — todos com chaves do próprio usuário e contrato próprio.

## The parts that bite

- **time zones:** tudo em UTC no banco; `organizations.timezone` (padrão `America/Sao_Paulo`) converte na renderização. DST importa para agendamentos e para o "dia" do caixa/DRE.
- **idempotency:** webhooks e lembretes usam chaves únicas; retry nunca duplica SMS/e-mail nem conta duas vezes no caixa.
- **races:** numeração de O.S./orçamento por `advisory_xact_lock`; negociação e O.S. com `version` (409 no conflito); baixa de estoque condicionada a `stock_qty >= qty`; um caixa aberto por oficina.
- **multi-tenancy:** RLS com `current_org_id()` em toda tabela; Storage exige checar o prefixo `<org_id>/` na policy. Nunca confiar em `org_id` enviado pelo cliente.
- **hidden cost:** `cost_cents` não entra em nenhum DTO de cliente; só relatório interno de margem.
- **approval gate:** `/send` valida itens aprovados no servidor — UI desabilitada não é controle.
- **rate limits:** signup, convite, envio de O.S. e SMS por org; proteger contra abuso de créditos e contra spam.
- **file limits:** 10 MB por foto, 20 fotos por O.S. inicialmente; URL assinada de no máximo 10 minutos; bucket privado.
- **search:** `pg_trgm` em nomes e placas; busca avançada da O.S. monta SQL parametrizado, nunca concatena input do usuário.
- **realtime:** Kanban e dashboard podem usar Supabase Realtime depois; antes, refetch na mutation basta.
- **offline:** app nativo futuro precisa de fila local de fotos e checklist; web assume conexão estável.
- **email deliverability:** SPF/DKIM/DMARC do domínio do produto, bounce handling e links com domínio próprio.
- **LGPD / exclusão:** inativar cliente antes de apagar; exclusão completa remove Storage e grava `audit_logs`. Dados reais da conta de referência nunca entram neste produto.

## Build order

1. **Vertical slice (ugly, end to end):** S01 → S02 → S05 → S07 → S10 → S11 → S12 (só lista de itens + total).
   Tables: `organizations`, `profiles`, `organization_members`, `clients`, `vehicles`, `service_orders`, `budget_items`, `setting_options`.
   Routes: `POST /api/onboarding`, `GET,POST /api/clients`, `GET,POST /api/vehicles`, `GET,POST /api/service-orders`, `GET,POST /api/service-orders/[id]/items`, `GET /api/reports/summary`.
   Prova: criar oficina, cadastrar cliente/veículo, abrir O.S., adicionar item, ver total no painel.

2. **Must-haves por área (F02/F03/F05/F06/F09/F07):**
   - Busca e painel: S04, S06, S09, S11, S12, S16 — `clients`, `vehicles`, `service_orders`, `budget_items`, `service_order_events`; rotas de busca/export/analysis.
   - Execução: S13, S14, S15, S17, S42 — `part_requests`, `checklist_*`, `photos`, `kanban_stages`, `service_order_time_logs`; rotas de checklist/fotos/kanban.
   - Proposta e fechamento: S19, S39 — `payment_negotiations`, `payment_installments`, `notifications`; rotas `/send` e `/negotiation`.
   - Agenda: S18 — `appointments`, `message_templates`, `notifications`; jobs de lembrete.
   - Financeiro e catálogo: S20, S21, S24, S25, S26 — `products`, `service_catalog`, `financial_accounts`, `cash_*`, `sales`; rotas de caixa/contas/PDV.
   - Config/permissões: S29 — `setting_options`, `organization_members`; rotas de settings/team.

3. **Should-haves:** S37/S38 (orçamento simples), S40 (modelos), S22 (baixa de estoque), S23 (fornecedores), S27/S28 (DRE/relatórios), S32 (NPS/aniversariantes), S31 (cautelas), export CSV detalhado e backup, integrações externas com chaves próprias.

4. **Could-haves:** S08 (leitura de placa), S33 (site da oficina), indicadores avançados, app Expo.

5. **Fixes do `/replica-entrepreneur`:** rodar após o slice 1 e aplicar as correções de posicionamento/diferenciação antes de escalar must-haves.

## Resumo

Stack em uma linha: **Next.js + TypeScript + Tailwind, Supabase (Postgres/Auth/Storage), Drizzle, Stripe, Resend, Inngest, Vercel**.
**36 tabelas, 55 rotas/actions**, 4 jobs, 2 webhooks de entrada.
As três partes mais arriscadas: (1) itens da O.S. com aprovação, custo oculto e total coerente sob concorrência; (2) negociação com desconto/juros/parcelas e gate de envio; (3) checklist com fotos + permissões de Storage e lembretes idempotentes.
Próximo passo: **`/replica-design`** para fixar tokens, componentes e estados antes de escrever a primeira tela. Nenhum código de produto foi criado nesta etapa.
