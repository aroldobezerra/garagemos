# Build log

Registro das telas implementadas no clone. Rotas marcadas como `partial` têm dados locais ou valuation pendente; rotas `no` estão mapeadas em `lib/screens.ts` e/ou reservadas com `StubScreen`.

## Rodada 1 — slice vertical web

| ID | Tela | Rota | Estado | Observação |
|---|---|---|---|---|
| S01 | Cadastro da oficina | `/comecar` | yes | Trial sem cartão |
| S02 | Entrar | `/entrar` | yes | Login demo |
| S03 | Acesso legado | `/acesso-legado` | no | Chave antiga fora de escopo |
| S04 | Clientes | `/clientes` | yes | Busca simples |
| S05 | Novo cliente | `/clientes/novo` | yes | PF/PJ e contatos |
| S06 | Veículos | `/veiculos` | yes | Busca por placa/modelo/cliente |
| S07 | Novo veículo | `/veiculos/novo` | yes | Ficha completa |
| S08 | Leitura de placa | `/leitura-de-placa` | no | Provedor externo |
| S09 | Ordens de serviço | `/ordens-de-servico` | partial | Busca simples |
| S10 | Nova ordem | `/ordens-de-servico/novo` | yes | Cliente + veículo |
| S11 | Painel da ordem | `/ordens-de-servico/[id]` | yes | Responsável, prazos, flags |
| S12 | Orçamento da ordem | `/ordens-de-servico/[id]/itens` | yes | Inclui negociação |

## Rodada 2 — execução e operação

| ID | Tela | Rota | Estado | Observação |
|---|---|---|---|---|
| S13 | Solicitações de peças | `/ordens-de-servico/[id]/pecas` | yes | Registro local |
| S14 | Checklist | `/ordens-de-servico/[id]/checklists` | yes | Modelo fixo de 5 itens |
| S15 | Fotos | `/ordens-de-servico/[id]/fotos` | partial | `dataUrl` local, até 700 KB |
| S16 | Análise | `/ordens-de-servico/[id]/analise` | partial | Tempo total, não por etapa |
| S17 | Quadro | `/kanban` | partial | Sem arrastar cartões |
| S18 | Agenda | `/agenda` | partial | Lista com filtro |
| S19 | Envio | `/ordens-de-servico/[id]/envio` | partial | Sem disparo externo |
| S20/S21 | Catálogo | `/catalogo/servicos`, `/catalogo/produtos` | yes | Inclusão e ativação |
| S24 | Contas | `/financeiro/contas` | yes | Inclusão e baixa |
| S28 | Relatórios | `/relatorios` | yes | Indicadores do store |
| S29 | Configurações | `/configuracoes` | yes | Listas e equipe |
| S39 | Pagamento | `/ordens-de-servico/[id]/pagamento` | yes | Desconto, juros, parcelas |

## Rodada 3 — rotas reservadas

S03, S08, S22, S23, S25, S26, S27, S30–S38, S40–S42 usam `StubScreen`. A rota não finge estar pronta.

## Decisões de implementação

- `lib/types.ts` define o contrato DataStore; `lib/fake-data.ts` implementa o mesmo contrato com `localStorage`. Trocar por backend não muda as telas.
- Toda tela usa tokens de design. Não há hex ou px literais em componentes.
- Formulários usam React Hook Form + zod, `defaultValues` completos e `useWatch`.
- Integrações externas (placa, storage, e-mail, WhatsApp, PIX, fiscal) ficam fora do slice central e aparecem como `partial` ou `no`.

## Validação final

- `npm install` concluído: `package-lock.json` e `node_modules/.bin/tsc` presentes.
- `npm run typecheck`: passou sem erros após correção de tipagem dos formulários, schemas numéricos e mapeamento de opções do checklist.
- `npm run build`: passou (38 páginas estáticas geradas). O aviso de lockfiles múltiplos foi removido com `outputFileTracingRoot: process.cwd()`.
- Contraste rerodado em 24 pares: 0 falhas AA (inclui `overlay` nos tokens).
- Login de demonstração validado no navegador: qualquer senha com 6 caracteres entra no dashboard.
- Smoke test do fluxo central no Chrome headless: 9/9 verificações — login, abertura de ordem, item de R$ 240,00, aprovação, negociação com 10% (R$ 216,00), pagamento, envio registrado, persistência da ordem e zero erros de página.
- 24 screenshots capturados em `replica/clone-screens/` (12 telas em 1440×900 e 390×844), com `manifest.json`; nenhuma página apresentou erro de runtime.
- Commits por grupo criados: documentação, dados e shell, acesso, cadastros, ciclo central, execução, operação, relatórios, rotas reservadas e correções de build.

## Rodada 4 — backend real

- Migrations em `supabase/migrations/0001_schema.sql` e `0002_backend_functions.sql`; seed fictício em `supabase/seed.sql`.
- Scripts `npm run db:migrate` e `npm run db:seed` com `DATABASE_URL`.
- Supabase Auth com cookies http-only, onboarding com senha, login, logout e `GET /api/data/me`.
- `lib/api/router.ts` implementa todas as operações do `DataStore`; `lib/api-data.ts` é o adaptador HTTP.
- `components/data-provider.tsx` escolhe store real ou demo por `NEXT_PUBLIC_USE_API` sem mudar telas.
- RLS por `org_id`, papéis verificados no servidor, custos fora dos DTOs, numeração com lock, links HMAC, webhook Stripe idempotente, cron com segredo e Storage privado.
- Resend para e-mail; WhatsApp/SMS não são simulados como entregues.
- `.env.example`, `vercel.json` e `replica/backend.md` documentam chaves, rotas e pendências.
- Matriz `replica/features.csv` atualizada com o que passou a existir no backend.
- `npm run typecheck`: passou. `npm run build`: passou com 14 rotas de API e middleware.
- Validação ponta a ponta com Supabase/Stripe/Resend ficou pendente: nenhuma chave foi fornecida.

## Rodada 5 — testes end-to-end do clone

- `playwright.config.ts` usa build de produção, `next start` na porta 3101, `channel: chrome`, modo demo e timeout de 90 s por teste.
- Helpers compartilhados esperam a hidratação do React, vigiam console/pageerror/5xx e rodam axe na tela principal de cada spec.
- Specs de F01 (cadastro e e-mail inválido), F02 (ciclo central e subtotal), F03 (busca por número, placa e termo inexistente), F05 (peça recebida) e F09 (desconto/parcelas e desconto inválido).
- `app/icon.svg` criado para eliminar o 404 de favicon; formulários de `/comecar` e `/entrar` com `method="post"` para evitar vazamento da senha na URL em clique pré-hidratação.
- `npm run typecheck`: passou. `npm run test:e2e`: 10/10 testes aprovados após build de produção (39 páginas).
- Detalhes em `replica/test-plan.md`; achados e correções em `replica/bugs.md`.

## Rodada 6 — layout compacto e tema escuro

- Porta de teste local trocada de 3100 para 3101 em `playwright.config.ts` e documentação; dev continua na porta padrão 3000.
- Sidebar reduzida de 240 para 176 px em `tokens.json`, `tokens.css` e `globals.css`; rótulos curtos por item, marcador de item ativo e nome da oficina no rodapé.
- Tema claro permanece padrão em `:root`; tema escuro vive em `[data-theme="dark"]` com as mesmas classes semânticas, aplicado por `components/theme-toggle.tsx` e lido por script inline antes da pintura.
- Preferência salva em `localStorage` com chave própria; nenhuma integração com o sistema original.
- `contrast.mjs` agora valida as duas paletas: 24 pares claros e 25 escuros, 0 falhas AA.
- Nova spec `e2e/f11-theme.spec.ts`: alternância, persistência após recarga, axe, zero erros, sidebar < 200 px e sem overflow horizontal.
- `npm run typecheck`: passou. `npm run test:e2e`: 11/11 testes aprovados na porta 3101.
- Matriz `replica/features.csv` e sistema de tokens em `replica/design/` atualizados.

## Próximas fases

- Preencher `.env.local` com as próprias chaves e validar o modo API em test mode.
- Antes de comercializar: confirmar os termos de uso do sistema original e concluir `/replica-brand`.
