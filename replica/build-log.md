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

## Pendências de validação

- `npm install` ainda não gerou `package-lock.json` nem `.bin/tsc` no último check.
- `npm run typecheck` e `npm run build` não rodaram até o fim.
- Contraste rerodado em 24 pares: 0 falhas AA (inclui `overlay` nos tokens).
- Screenshots de 390 px e 1440 px precisam ser capturados em `replica/clone-screens/`.
