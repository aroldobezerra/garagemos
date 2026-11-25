# Bugs confirmados

Nenhum bug funcional do fluxo central permanece aberto após a rodada final de testes automatizados.

## Corrigidos na rodada 9 (feedback 01–06)

- **01 Empresa sem salvamento aparente (01):** o botão de salvar ficava dentro do formulário, abaixo do rolamento, e não era encontrado. Agora há uma ação no cabeçalho de `/configuracoes` ligada ao `id` do formulário; o texto interno foi renomeado para evitar dois botões com o mesmo rótulo.
- **CEP sem máscara e base curta (02):** `01310100` não era normalizado e apenas cinco CEPs eram conhecidos. `formatCep` aplica a máscara e a base local cobre `04001-001` e `13500-000`; o hook sinaliza CEP não encontrado em vez de preencher silenciosamente.
- **PF/PJ estático e abas decorativas (03):** o formulário mantinha os mesmos campos para pessoa física e jurídica e as abas eram apenas apresentação. Agora os campos são condicionais por tipo, os documentos são validados por dígitos e as abas navegam com clique, hash e setas.
- **Cliente sem edição (04):** não havia contrato de atualização na lista. `updateClient` foi adicionado ao `DataStore`, à API e ao modo demo, com ação “Editar” em cada linha.
- **Ordem sem edição (05):** o detalhe só oferecia itens, pagamento e etapas. `updateServiceOrder` preserva número/status e abre um formulário de edição com os campos básicos reaproveitados da criação.
- **Impressão da página inteira sem logo (06):** o detalhe chamava `window.print()` no `AppShell`. A nova rota de impressão renderiza somente a OS em A4, com logotipo da oficina e `@media print` dedicado.

## Corrigidos nesta rodada (feedback 02–08)

- **Admin sem acesso (02):** a conta `demo@oficina.com` era criada como técnica no modo demo, então o link Admin nunca aparecia. O login demo agora usa perfil `owner` e normaliza estados antigos; um técnico separado mantém cobertura da tela “Acesso restrito”.
- **Tema claro sem cor (04):** cards passaram a usar fundo e borda suaves por tokens; ícones da sidebar receberam fundos coloridos por domínio. Contraste validado: 34 pares claros e 35 escuros, 0 falhas AA.
- **Demora ao trocar menu (05):** a causa era compilação sob demanda do `next dev` (5–11 s por rota; login chegou a exceder 60 s). `npm run dev` agora usa Turbo e aquece as rotas em segundo plano. Em build de produção a troca medida ficou entre 0,2 s e 1,2 s, com spec de regressão.
- **Falha ao iniciar o dev no Windows:** `spawn` de `npx.cmd` devolvia `EINVAL`; `scripts/dev-fast.mjs` passou a executar o binário local do Next com o próprio Node. Smoke na porta 3102: servidor pronto em 15 s e rotas aquecidas sem erro.
- **CEP manual (06):** preenchimento automático para CEPs da base local em `/configuracoes` e `/clientes/novo`, preservando número e complemento; CEP fora da base continua manual.
- **Placa manual (07):** placas da base local preenchem montadora, modelo, ano, versão e combustível sem sobrescrever campos já digitados. Consulta real continua fora do slice por depender de provedor público próprio.
- **Produto sem custo/estoque (08):** `CatalogItem` e o catálogo agora incluem preço de aquisição, preço de venda, estoque atual e estoque mínimo, espelhados em mapper, API e seed.

## Corrigidos na rodada 7 (GaragemOS)

- **Cache stale do build:** `next build` reclamou de `/icon.svg` depois da troca de nome do pacote. Limpar `.next` e recompilar gerou as 40 páginas sem erro; o arquivo do ícone não foi alterado.
- **Tipagem do PBKDF2 no navegador:** `Uint8Array<ArrayBufferLike>` não satisfazia `BufferSource`. O salt agora é alocado com `ArrayBuffer` explícito em `lib/demo-admin.ts`.
- **Estreitamento de nulo no router:** `assertFound(member, ...)` não estreitava o tipo na checagem seguinte; o resultado passou a ser atribuído a uma constante antes do uso.
- **Senha curta no login demo:** a verificação do administrador cobre apenas a conta semeada; voltou a existir o mínimo de 6 caracteres para as demais contas do modo demo.
- **Hidratação em tela sem formulário:** o helper de testes exigia `main button/input/select`; a tela de acesso restrito só tem link e era vista como “não hidratada”. Agora qualquer elemento dentro de `main` com props do React é aceito.
- **Seletor ambíguo no cadastro de veículo:** `getByLabel("Modelo")` casava também com “Ano do modelo”. Os testes usam `exact: true`.

## Corrigidos nesta rodada

- **Ícone ausente:** o navegador registrava 404 em `/favicon.ico`. Criado `app/icon.svg` próprio; a suíte volta a exigir zero erros de console.
- **Senha na URL antes da hidratação:** um clique no botão de cadastro antes de o React hidratar disparava o submit nativo do formulário e jogava todos os campos, inclusive a senha, na query string. Os formulários de `/comecar` e `/entrar` agora usam `method="post"`, e os testes esperam a hidratação antes de interagir.
- **Seletores ambíguos e opções por índice nos testes:** `Buscar ordens` casava com o campo global e o da lista; `selectOption({ index: 1 })` dependia da ordem das opções. Os testes passaram a usar o placeholder específico e rótulos estáveis.

Nenhuma credencial do sistema original foi usada; os testes rodaram somente contra o clone em modo demo.

## Lacunas conhecidas (não são bugs do slice)

Os fluxos F04, F06, F07, F08 e F10 dependem de telas reservadas ou de provedores externos.
Eles estão descritos como manuais em `replica/test-plan.md` e não têm spec automatizada.
A validação real com Supabase, Stripe e Resend continua pendente de chaves próprias.
