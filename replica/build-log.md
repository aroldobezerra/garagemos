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

## Rodada 7 — GaragemOS, admin, identidade e catálogo

- Nome próprio **GaragemOS** em `lib/brand.ts`, metadata, landing, sidebar e páginas de acesso; nome da oficina continua sendo dado do tenant.
- `/entrar` e `/comecar` passaram a usar cartões compactos (`max-w-auth` / `max-w-onboarding`), fundo pontilhado por token e ícone de domínio; sem checkbox “manter conectado” e sem cópia do original.
- Novo `/admin`: somente `owner` vê o painel; convite de membro, perfis gestor/mecânico, ativação/desativação e resumo da oficina. A conta semeada do protótipo usa hash PBKDF2 em `lib/demo-admin.ts` — a senha em claro não está no repositório.
- `Organization` ganhou `website`, `address` e `logo`. Formulário compartilhado em `components/organization-form.tsx` aparece em `/configuracoes`; o mesmo contrato foi espelhado em `DataStore`, API, mappers e `supabase/migrations/0003_admin_profile.sql`.
- `lib/vehicle-catalog.ts` traz 20 montadoras e modelos públicos; `/veiculos/novo` usa `datalist` com `useWatch` para trocar as sugestões de modelo. Entrada livre continua permitida.
- `IconTile` centraliza os blocos de cor por domínio; dashboard, landing e cards do admin usam acentos suaves e microinterações. Nenhum hex ou px direto entrou nos componentes.
- Tokens novos: `--color-grid`, `--layout-grid-size`, `--layout-grid-dot`, `--layout-auth-max`, `--layout-onboarding-max`; `contrast.mjs` segue com 24 pares claros e 25 escuros, 0 falhas AA.
- Team/oficina no backend: `listTeamAll`, `updateOrganization`, `addMember`, `setMemberRole` e `setMemberActive` em `api-data.ts`, `fake-data.ts` e `router.ts`; convite real usa `inviteUserByEmail` com chave de serviço apenas no servidor.
- `npm run typecheck`: passou. `npm run build`: passou com 40 páginas, 14 rotas de API e middleware. A primeira tentativa falhou por cache stale de `.next` no ícone; limpar o diretório resolveu.
- Specs novas F12 (admin, restrição, endereço e catálogo) e F13 (capturas). 5 imagens adicionadas ao manifesto: entrar, dashboard, admin, configurações e veículo novo.
- `npm run test:e2e`: 17/17 testes aprovados na porta 3101, com axe, zero erros de console/runtime e zero respostas 5xx.

## Rodada 8 — feedback do GaragemOS (acesso, cor, velocidade e cadastros)

- **Acesso ao Admin:** a conta demo passou a entrar como `owner` em `lib/fake-data.ts`, com normalização do membro já persistido; `lib/demo-account.ts` centraliza os e-mails da demo. A conta técnica separada continua exercendo a tela de acesso restrito.
- **Tema claro colorido:** novos tokens `card`, `card-border` e `nav-*` por domínio em `tokens.json`, `tokens.css`, `globals.css` e `tailwind.config.ts`. `Card` usa fundo suave e os ícones da sidebar ganharam bloco colorido sem hex nos componentes.
- **Velocidade:** `npm run dev` agora chama `scripts/dev-fast.mjs` (Turbo + aquecimento das rotas em segundo plano); `npm run dev:plain` preserva o comando anterior. O script executa o binário local do Next com `process.execPath`, evitando `EINVAL` ao iniciar um `.cmd` no Windows. Diagnóstico: no dev clássico cada primeira visita custava 5–11 s por compilação sob demanda; em produção a troca medida ficou entre 0,2 s e 1,2 s. Nova spec F14 cobre o limite de 4 s por menu.
- **CEP automático:** `lib/cep-lookup.ts` e `components/use-cep-lookup.ts` preenchem rua, bairro, cidade, UF e IBGE em `/configuracoes` e `/clientes/novo` quando o CEP de 8 dígitos está na base local; número e complemento não são sobrescritos.
- **Pré-preenchimento por placa:** `lib/plate-lookup.ts` e `components/use-plate-lookup.ts` usam apenas a base local do clone em `/veiculos/novo`, sem sobrescrever dados já digitados e com aviso explícito de que são dados de demonstração.
- **Produto completo:** `CatalogItem` inclui `costCents`, `stockQty` e `minStockQty`; `CatalogScreen` expõe preço de aquisição, preço de venda, estoque atual e estoque mínimo. Os dados foram espelhados em seed, `toCatalogItem`, `catalogToRow` e API; as colunas já existiam no schema (`0001` + `0002`), então nenhuma migration nova foi necessária.
- `contrast.mjs`: 34 pares claros e 35 escuros, 0 falhas AA.

## Rodada 9 — feedback 01–06 (empresa, CEP, PF/PJ, edição e impressão)

- **01 Empresa:** `PageHeader` de `/configuracoes` ganhou “Salvar dados da oficina” ligado ao formulário pelo atributo `form`; o botão interno passou a dizer “Salvar alterações”. A confirmação e a persistência já existiam no formulário.
- **02 CEP:** `formatCep` aplica a máscara `00000-000` em oficina e cliente; `useCepLookup` aceita entradas com ou sem máscara, avisa quando o CEP não está na base local e a base ganhou `04001-001` e `13500-000`.
- **03 PF/PJ:** `/clientes/novo` foi reescrito com `useWatch` + `superRefine`: PF mostra CPF (11 dígitos) e RG; PJ mostra razão social, CNPJ (14 dígitos), inscrições e ICMS. As três abas agora trocam o painel por clique, hash da URL e setas do teclado, com `aria-selected`. O mesmo formulário serve para criar e editar (`?cliente=<id>`).
- **04 Cliente:** `updateClient` entrou em `DataStore`, `fake-data`, `api-data` e `PATCH /api/data/clients/:id`; a lista passou a oferecer “Editar <nome>”, sem duplicar registros.
- **05 Ordem:** `updateServiceOrder` entrou nos mesmos contratos, com `PATCH /api/data/service-orders/:id` preservando número, status e itens. `lib/order-form.ts` e `components/order-form-fields.tsx` compartilham os campos entre abertura e edição; `/ordens-de-servico/[id]/editar` estreia com conversão segura de `km` (sem `NaN`).
- **06 Impressão:** `/ordens-de-servico/[id]/impressao` fica fora do `AppShell` e gera só a OS em A4: logo e dados da oficina, cliente, veículo, descrição, itens, total e assinaturas. `@media print` em `globals.css` esconde os controles e ajusta a página. O botão antigo de `window.print()` no detalhe foi trocado pelo link para o modelo.
- `lib/screens.ts` registrou S43 (editar OS) e S44 (impressão) e marcou S04 como concluída; `features.csv` recebeu seis linhas novas.
- `npm run typecheck`: passou após ajustar `org.address` com `emptyAddress`. `npm run build`: passou com 40 páginas após limpeza do `.next`.
- `contrast.mjs`: 34 pares claros e 35 escuros, 0 falhas AA. Novas specs F15 (6 testes) e F13-H4 (capturas `34`–`38`).
- `npx playwright test`: 31/31 aprovados em build de produção, com axe, zero erros de console/runtime e zero respostas 5xx.

## Próximas fases

- Preencher `.env.local` com as próprias chaves e validar o modo API em test mode.
- Antes de comercializar: confirmar os termos de uso do sistema original e concluir `/replica-brand`.
