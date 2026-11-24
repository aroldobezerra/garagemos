# Backend real — implementação

Este documento descreve a camada real adicionada ao clone. O modo demo continua funcionando
com `localStorage`; o modo API é ativado somente quando `NEXT_PUBLIC_USE_API=true`.

## O que foi implementado

### Banco e isolamento

- `supabase/migrations/0001_schema.sql`: schema canônico (36 tabelas) copiado de `replica/schema.sql`.
- `supabase/migrations/0002_backend_functions.sql`: funções e colunas exigidas pelas rotas:
  - `next_service_order_number(org_id)` com `pg_advisory_xact_lock` (sem `MAX()+1` solto);
  - `custom_access_token_hook` para colocar `org_id` e `org_role` no JWT;
  - `summary_for_org(org_id)` para os cartões do dashboard;
  - `ensure_quick_checklist(...)` para respostas rápidas de checklist;
  - bucket privado `atendimento` com políticas por prefixo `org_id/`;
  - colunas `subscription_status` e `stripe_subscription_id` em `organizations`.
- `supabase/seed.sql`: uma oficina fictícia, dois usuários de teste, clientes, veículos, ordens,
  itens, peças, catálogo, agenda e contas. Nenhuma pessoa, empresa, placa ou documento real.
- Scripts: `npm run db:migrate` e `npm run db:seed` usam `DATABASE_URL` e `postgres`.
- RLS em todas as tabelas de negócio. `requireMember()` confirma usuário, membership ativo,
  `org_id` e papel em toda rota. `service_role` aparece apenas em código de servidor.

### Autenticação e sessão

- `lib/supabase/server.ts` + `middleware.ts`: cookies http-only via `@supabase/ssr`.
- `POST /api/auth/onboarding`: cria usuário no Supabase Auth com metadados da oficina, cria
  organização, perfil, vínculo de `owner` e opções iniciais.
- `POST /api/auth/login`: `signInWithPassword` com limite de tentativas por IP.
- `POST /api/auth/logout`: `signOut`.
- `GET /api/data/me`: sessão atual no formato `Session`.
- O cadastro agora pede senha (mínimo de 8 caracteres). Se o projeto exigir confirmação de e-mail,
  a interface orienta a confirmar e entrar depois.

### API de dados

`lib/api/router.ts` concentra as rotas e `lib/api-data.ts` implementa `DataStore` por HTTP.
As telas continuam consumindo o mesmo contrato de `lib/types.ts`.

| Recurso | Rotas |
| --- | --- |
| Sessão | `GET /api/data/me` |
| Opções e equipe | `GET/POST /api/data/settings/options`, `PATCH /api/data/settings/options/:id`, `GET /api/data/settings/team` |
| Clientes | `GET/POST /api/data/clients`, `GET /api/data/clients/:id` |
| Veículos | `GET/POST /api/data/vehicles`, `GET /api/data/vehicles/:id` |
| Ordens | `GET/POST /api/data/service-orders`, `GET/PATCH /api/data/service-orders/:id` |
| Itens | `GET/POST /api/data/service-orders/:id/items`, `PATCH/DELETE .../:itemId` |
| Aprovação | `POST /api/data/service-orders/:id/approval` |
| Peças | `GET/POST /api/data/service-orders/:id/part-requests`, `PATCH .../:requestId` |
| Checklist | `GET/POST /api/data/service-orders/:id/checklist` |
| Fotos | `GET/POST /api/data/service-orders/:id/photos`, `DELETE .../:photoId` |
| Análise | `GET /api/data/service-orders/:id/analysis` |
| Envio | `GET/POST /api/data/service-orders/:id/send` |
| Negociação | `GET/POST /api/data/service-orders/:id/negotiation` |
| Catálogo | `GET/POST /api/data/catalog/:kind`, `PATCH /api/data/catalog/:kind/:id` |
| Agenda e finanças | `GET /api/data/appointments`, `GET/POST /api/data/finance/accounts`, `PATCH .../:id` |
| Resumo | `GET /api/data/reports/summary` |

Regras no servidor:

- `cost_cents` nunca entra nos DTOs de itens — os mappers em `lib/api/mappers.ts` não serializam custo.
- Envio só acontece quando todos os itens estão aprovados; idem por chave por minuto.
- Negociação recalcula total no servidor e grava parcelas.
- Upload usa `data:image/(jpeg|png|webp)`, máximo de 10 MB, e grava em Storage com caminho `org_id/order_id/uuid`.
- Link público é HMAC com expiração de 7 dias; `GET /api/public/order/:token` expõe somente itens aprovados.
- Rate limit de login, cadastro e envio em memória no processo; em produção, complementar com WAF/Vercel.

### E-mail, Stripe e jobs

- `lib/api/email.ts`: Resend para e-mails transacionais. Nenhum e-mail é disparado sem `RESEND_API_KEY`.
- WhatsApp e SMS ficam como `failed — canal não configurado` no job de lembretes; não fingimos entrega.
- `POST /api/billing/checkout`: Checkout Subscription do Stripe em test mode, com `org_id` no metadata.
- `POST /api/stripe/webhook`: assinatura verificada, idempotência em `webhook_events`, atualização de
  `plan`, `subscription_status`, cliente e assinatura.
- `app/api/cron/*`: lembretes enfileirados, criação de avisos de agenda e expiração de trial.
  Todos exigem `Authorization: Bearer $CRON_SECRET`. `vercel.json` registra os três crons.

## Como ativar

1. Crie o projeto Supabase você mesmo e aplique:
   - `npm run db:migrate` com `DATABASE_URL` apontando para o banco do projeto;
   - `npm run db:seed` somente em desenvolvimento.
2. Copie `.env.example` para `.env.local` e preencha **suas** chaves. Nunca commite `.env.local`.
3. Configure o `custom_access_token_hook` no Supabase Auth (`Auth → Hooks → Access Token`) apontando
   para `public.custom_access_token_hook`.
4. Crie os preços no Stripe em **test mode** e preencha `STRIPE_PRICE_BASIC` e `STRIPE_PRICE_PRO`.
5. Registre o webhook `checkout.session.completed`, `customer.subscription.updated`,
   `customer.subscription.deleted` e `invoice.payment_failed` apontando para `/api/stripe/webhook`.
6. Defina `CRON_SECRET` e `ORDER_LINK_SECRET` com valores gerados por você.
7. Com `NEXT_PUBLIC_USE_API=true`, rode `npm run dev`. Para voltar ao demo, use `false`.

## Validação feita

- `npm run typecheck`: passou.
- `npm run build`: passou, incluindo 14 rotas de API e middleware.
- Smoke test do modo demo continua válido para o slice central.
- **Não validado ponta a ponta com Supabase/Stripe/Resend**: nenhuma chave foi fornecida e nenhuma
  conta externa foi criada por esta implementação. O fluxo real depende das chaves do usuário.

## Pendências antes de produção

- Recuperação de senha e confirmação de e-mail com páginas próprias.
- Convites de equipe e aceitação por token.
- Provedor de WhatsApp/SMS se quiser entrega real nesses canais.
- Rate limit distribuído (Vercel WAF/Rate Limit ou Upstash) para substituir o limite em memória.
- Auditoria de ações sensíveis em `audit_logs`.
- Política de retenção/LGPD para fotos e dados de clientes.
- Testes automatizados das rotas com Supabase local.
- `/replica-brand` e confirmação dos termos de uso do sistema de referência antes de comercializar.
