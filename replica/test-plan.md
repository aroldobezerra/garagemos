# Plano de testes do clone

Escopo: somente o clone local. Nenhum teste, fuzz ou carga é executado contra o sistema original.
Fonte dos fluxos: `replica/recon.md`. Modo testado: demo (`NEXT_PUBLIC_USE_API=false`).

## Casos transversais

Aplicáveis a todos os fluxos quando fizer sentido:

| ID | Caso |
| --- | --- |
| E-01 | Campo obrigatório vazio |
| E-02 | Texto muito longo (500 caracteres) |
| E-03 | Emoji e acentos |
| E-04 | Duas abas no mesmo registro |
| E-05 | Duplo clique no botão de enviar |
| E-06 | Voltar no meio do fluxo |
| E-07 | Recarregar no meio do fluxo |
| E-08 | Rede lenta / resposta atrasada |
| E-09 | Offline |
| E-10 | Sessão expirada |
| E-11 | Dados de outro usuário invisíveis |
| E-12 | Fuso horário e horário de verão |
| E-13 | Largura de celular (390 px) |
| E-14 | Navegação somente por teclado |
| E-15 | Rótulos para leitor de tela |

Regras automáticas em toda spec: falhar em erro de console, erro de runtime, resposta 5xx e
violação axe na tela principal do fluxo.

## F01 — Criar conta e vincular oficina

- **F01-H1** (auto): preencher nome da oficina, e-mail, telefone, CPF/CNPJ e senha; enviar; cair no dashboard com a oficina criada.
- **F01-H2** (manual): entrar com a conta recém-criada.
- **F01-E1** (auto): e-mail inválido mostra erro e não cria conta.
- **F01-E2** (manual): senha curta, documento inválido, aba dupla no cadastro, recarregar após enviar.
- **F01-N1** (manual): senha errada no login; e-mail ainda não confirmado quando o projeto exigir confirmação.

## F02 — Ciclo central

- **F02-H1** (auto): login → abrir OS → selecionar cliente/veículo → adicionar item de R$ 240,00 → aprovar → registrar envio → recarregar e confirmar persistência.
- **F02-E1** (auto): subtotal reflete quantidade × valor unitário.
- **F02-E2** (manual): OS sem cliente/veículo, cliente sem e-mail, item com valor zero, acentos na descrição.
- **F02-E3** (manual): recarregar após adicionar item e após aprovar; voltar ao painel no meio do fluxo.
- **F02-N1** (manual): item pendente não deve ser enviado ao cliente no backend real; excluir item após aprovação.

## F03 — Buscar O.S. rapidamente

- **F03-H1** (auto): login → buscar `0402` → ver OS-0402.
- **F03-H2** (auto): buscar por placa conhecida do seed → ver a OS correspondente.
- **F03-E1** (manual): busca vazia, termo longo, emoji, busca por situação/localização/responsável e paginação.
- **F03-N1** (auto): termo inexistente mostra estado vazio.

## F04 — Agendar e lembrar o cliente

- **F04-H1** (manual): criar agendamento com e-mail e alerta; confirmar que aparece na agenda.
- **F04-E1** (manual): sem alerta, sem e-mail, horário passado, conflito de horário, fuso horário.
- **F04-N1** (manual): e-mail inválido; crédito de SMS insuficiente no provedor real.
- Estado: tela de criação ainda não existe no clone; coberto por plano manual.

## F05 — Solicitar peça e mover na Kanban

- **F05-H1** (auto): abrir OS → registrar peça com quantidade, fornecedor e previsão → avançar status para recebida.
- **F05-E1** (manual): quantidade zero, previsão passada, peça parcial, texto longo.
- **F05-N1** (manual): excluir peça já recebida; envio por e-mail sem provedor configurado.
- Kanban com arrastar cartões permanece fora do automático.

## F06 — Inspeção com checklist e fotos

- **F06-H1** (manual): aplicar checklist na OS, salvar respostas, anexar foto e conferir no painel.
- **F06-E1** (manual): checklist parcial, foto acima do limite, imagem inválida, câmera indisponível.
- **F06-N1** (manual): remover foto, arquivo corrompido.
- Estado: respostas e upload existem no backend, mas o editor de modelos e a impressão não.

## F07 — Fechar o dia e analisar resultado

- **F07-H1** (manual): lançar conta, baixar, conferir indicador no relatório.
- **F07-E1** (manual): conta vencida, valor negativo, período sem dados, apenas contas quitadas.
- **F07-N1** (manual): baixar conta já paga.
- Estado: DRE e caixa são rotas reservadas; não há teste automatizado.

## F08 — Recepcionar pela placa

- **F08-H1** (manual): digitar placa → usar veículo encontrado → abrir OS.
- **F08-E1** (manual): placa ilegível, placa digitada manualmente, veículo não encontrado.
- Estado: leitura de placa depende de provedor externo; fora do slice central.

## F09 — Negociar e parcelar a O.S.

- **F09-H1** (auto): abrir OS com item de R$ 240,00 → desconto de 10% → ver R$ 216,00 e 2 parcelas registradas.
- **F09-E1** (manual): desconto 100%, juros, 36 parcelas, aplicação em duas abas.
- **F09-N1** (auto): desconto maior que 100 é rejeitado pelo formulário; parcelas fora da faixa também.
- **F09-N2** (manual): pagamento recusado no Stripe test mode (`4000 0000 0000 0002`).

## F10 — Enviar orçamento simples antes da O.S.

- **F10-H1** (manual): criar orçamento simples, adicionar itens, enviar e converter em OS.
- **F10-E1** (manual): validade de 10 dias, veículo sem placa, cliente sem e-mail.
- **F10-N1** (manual): orçamento vencido ou sem itens.
- Estado: rotas reservadas; não há teste automatizado.

## F11 — Tema escuro e layout compacto

- **F11-H1** (auto): login → alternar para escuro → recarregar e confirmar preferência → voltar ao claro; axe sem violações e zero erros de console/runtime.
- **F11-E1** (manual): navegação por teclado no alternador, armazenamento bloqueado, dispositivo com `prefers-color-scheme` diferente e menu mobile com a barra compacta.
- Estado: sidebar compacta com rótulos curtos e item ativo marcado; o tema claro continua como padrão.

## F12 — Admin, identidade e catálogo

- **F12-H1** (auto): conta nova (owner) → `/admin` → convidar mecânico → membro aparece na lista; axe sem violações.
- **F12-H2** (auto): login com conta técnica separada → `/admin` mostra “Acesso restrito” e link de volta; nenhuma ação de owner é exposta.
- **F12-H3** (auto): conta nova → `/configuracoes` → preencher CEP, rua, número, cidade e UF → salvar → recarregar e confirmar persistência.
- **F12-H4** (auto): login demo → `/veiculos/novo` → marca “Toyota” sugere modelos → salvar veículo com placa livre e cair na nova ordem.
- **F12-H5** (auto): login demo → `/admin` abre “Painel da oficina” e mostra o link Admin na sidebar.
- **F12-H6** (auto): conta nova → `/configuracoes` → CEP `01310-100` preenche rua, bairro, cidade, UF e IBGE automaticamente.
- **F12-H7** (auto): login demo → `/veiculos/novo` → placa `ABC1D23` preenche Toyota/Corolla XEi/2021/2022/Flex com aviso de dados locais; digitação livre permanece válida.
- **F12-H8** (auto): login demo → `/catalogo/produtos` → cadastrar preço de aquisição, preço de venda, estoque atual e estoque mínimo → linha mostra os valores.
- **F12-E1** (manual): logotipo acima de 200 KB, arquivo que não é imagem, e-mail duplicado na equipe e troca de perfil do dono.
- **F12-N1** (manual): convite real no backend depende de chaves próprias; o modo demo apenas registra o membro localmente.

## F13 — capturas de evidência

- **F13-H1** (auto): captura `/entrar`, `/dashboard`, `/admin` e `/configuracoes` em 1440×900 e atualiza `replica/clone-screens/manifest.json`.
- **F13-H2** (auto): captura `/veiculos/novo` com a marca “Toyota” e as sugestões de modelo visíveis.
- **F13-H3** (auto): captura admin pela conta demo, CEP preenchido, placa preenchida e formulário de produto com os novos campos.
- **F13-H4** (auto): captura PF e PJ, lista com ação Editar, formulário de edição da OS e a OS imprimível com logotipo; atualiza o manifesto com `34` a `38`.
- As imagens ficam em `replica/clone-screens/`; nenhuma captura é feita contra o sistema original.

## F14 — desempenho da navegação

- **F14-H1** (auto): em build de produção, trocar entre Clientes, Veículos, Produtos, Painel e Ajustes; cada troca deve ficar abaixo de 4 s, com axe e zero erros.
- **F14-H2** (auto): abertura de `/entrar` em menos de 4 s.
- No dev local, `npm run dev` usa Turbo e aquece as rotas em segundo plano (`scripts/dev-fast.mjs`) para evitar a compilação sob demanda de 5–11 s por menu. `npm run dev:plain` mantém o comportamento anterior.

## F15 — feedback 01–06 (empresa, CEP, PF/PJ, edição e impressão)

- **F15-H1** (auto): `/configuracoes` → alterar nome da oficina → usar “Salvar dados da oficina” no cabeçalho → mensagem de sucesso → recarregar e confirmar persistência.
- **F15-H2** (auto): `/clientes/novo` → aba Endereço → CEP `01310100` → máscara `01310-100` e preenchimento de rua, bairro, cidade e UF a partir da base local.
- **F15-H3** (auto): PF mostra CPF/RG e oculta campos de PJ; trocar para PJ mostra razão social, CNPJ, inscrições e ICMS; CNPJ curto é rejeitado; as abas Dados básicos, Contatos e Endereço trocam de painel por clique, `aria-selected`, hash e setas do teclado.
- **F15-H4** (auto): lista de clientes → “Editar Marina Costa” → edição carrega os dados → salvar sem duplicar linha na lista.
- **F15-H5** (auto): detalhe da OS → “Editar” → alterar descrição para o cliente → salvar e confirmar o novo valor no detalhe; número e status permanecem intactos.
- **F15-H6** (auto): enviar logotipo em `/configuracoes` → abrir `/ordens-de-servico/[id]/impressao` → conferir logo, cliente, veículo, itens, total e assinaturas; em `media: print` os controles desaparecem e o documento permanece.
- **F15-E1** (manual): CEP fora da base local, CNPJ com 14 dígitos reais, logo em Storage assinado e impressão em papel A4 na impressora física.

## Cobertura automatizada

| Fluxo | Spec | Status |
| --- | --- | --- |
| F01 | `e2e/f01-signup.spec.ts` | 2 testes aprovados |
| F02 | `e2e/f02-core-loop.spec.ts` | 2 testes aprovados |
| F03 | `e2e/f03-search.spec.ts` | 3 testes aprovados |
| F05 | `e2e/f05-parts.spec.ts` | 1 teste aprovado |
| F09 | `e2e/f09-negotiation.spec.ts` | 2 testes aprovados |
| F11 | `e2e/f11-theme.spec.ts` | 1 teste aprovado |
| F12 | `e2e/f12-admin-catalogo.spec.ts` | 8 testes aprovados |
| F13 | `e2e/f13-screens.spec.ts` | 4 testes aprovados |
| F14 | `e2e/f14-performance.spec.ts` | 2 testes aprovados |
| F15 | `e2e/f15-feedback.spec.ts` | 6 testes aprovados |
| F04, F06, F07, F08, F10 | — | manual / fora do slice |

## Execução

```bash
npm run test:e2e
```

O script compila a aplicação antes de testar e o Playwright sobe `next start` na porta 3101 com
`NEXT_PUBLIC_USE_API=false`. Cada spec usa `channel: chrome`, falha em erro de console/runtime,
resposta 5xx e violação axe, e espera a hidratação antes de interagir. Em CI, instale o Chrome ou
troque o `channel` por `chromium` após `npx playwright install chromium`.

Resultado da rodada final: 31/31 testes aprovados, com build de produção e 40 páginas geradas.
F11 confirma sidebar abaixo de 200 px e ausência de overflow horizontal nos dois temas; F12 cobre
owner, acesso restrito, persistência de endereço e catálogo de modelos; F13 atualiza as capturas
(inclusive PF/PJ, edição e impressão); F14 mede a navegação; F15 cobre os seis ajustes do feedback.
Bugs encontrados e corrigidos: `replica/bugs.md`.
