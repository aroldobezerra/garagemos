# Financeiro — guia passo a passo

Guia de uso da área financeira do GaragemOS. Ele cobre a rotina de caixa, vendas,
movimentações, contas, compras e consulta de resultados.

Escopo deste guia: Caixa, Balcão/PDV, Contas, Fluxo de Caixa e Compras. Notas
Fiscais/fiscal ficam fora do core enxuto. Para análise consolidada, use Relatórios.

## 1. Permissões

| Tela | Caminho | Dono | Gerente | Atendente | Mecânico |
| --- | --- | --- | --- | --- | --- |
| Caixa | `/financeiro/caixa` | Sim | Sim | Sim | Não |
| Balcão/PDV | `/financeiro/balcao` | Sim | Sim | Sim | Não |
| Contas | `/financeiro/contas` | Sim | Sim | Não | Não |
| Fluxo de Caixa | `/financeiro/fluxo-caixa` | Sim | Sim | Não | Não |
| Compras | `/compras` | Sim | Sim | Não | Não |
| Relatórios | `/relatorios` | Sim | Sim | Não | Não |

As permissões em `Equipe e acessos` podem apenas restringir o que o papel já permite;
não concedem acesso extra.

## 2. Rotina diária resumida

1. Abra o caixa com o valor inicial.
2. Registre vendas e movimentações.
3. Feche o caixa informando o valor contado.
4. Confira o Fluxo de Caixa.
5. Atualize contas a receber/pagar e pedidos de compra.
6. Consulte os Relatórios no fim do dia ou do período.

## 3. Abrir o caixa

1. Acesse `Finanças > Caixa`.
2. Com o caixa fechado, informe o **Valor inicial do caixa**.
3. Opcionalmente, escreva uma observação de abertura.
4. Clique em **Abrir caixa**.

Regras:

- O valor inicial entra no saldo esperado, mas não conta como entrada.
- Não é possível abrir um novo caixa enquanto já houver um aberto.
- Sem caixa aberto, não é possível registrar vendas nem movimentações.

## 4. Registrar uma venda no Caixa

1. Em **Nova venda / movimentação**, selecione `Tipo = Receita`.
2. Preencha a **Descrição** com pelo menos 2 caracteres.
3. Informe o **Valor total** e, se quiser, uma **Referência**. Quando há itens, o
   **Valor total** é calculado automaticamente e fica somente leitura.
4. Selecione o **Cliente** — obrigatório para receita.
5. Selecione a **Ordem de serviço** — opcional. Ela fica disponível após escolher o cliente.
6. Ao selecionar uma OS, os itens aprovados são preenchidos automaticamente:
   - itens pendentes são ignorados;
   - se o total negociado divergir da soma dos itens, é criada a linha
     **Ajuste da negociação**, com sinal positivo ou negativo.
7. Para detalhar o recibo manualmente, use **Adicionar item** e informe tipo, descrição,
   quantidade e valor unitário. O **Valor total** é atualizado na hora; não digite o
   total manualmente quando houver itens.
8. Clique em **Próximo - Pagamento**.
9. No modal **Recebimento**, escolha uma ou mais formas: Dinheiro, PIX,
   Cartão de Crédito ou Cartão de Débito.
10. Informe o valor de cada forma e clique em **Lançar**.
11. A soma precisa fechar exatamente o total da venda: **Falta pagar** deve chegar a
    `R$ 0,00`. Não há cálculo de troco.
12. Clique em **Concluir Venda**.
13. Confira o recibo e use **Imprimir Recibo** ou **Fechar recibo**.

O recibo é térmico de 80 mm, com impressão isolada. Os valores aparecem sempre com
duas casas decimais, cada item fica no seu próprio bloco e as seções são exibidas na
ordem: itens, formas de pagamento e total pago.

## 5. Lançar movimentações avulsas

No mesmo formulário do Caixa, selecione um dos tipos:

| Tipo | Efeito no saldo |
| --- | --- |
| Receita | Entrada; exige cliente |
| Despesa | Saída |
| Sangria | Saída |
| Suprimento | Entrada |

Preencha descrição, valor, referência e observações. O modal de pagamento também é
usado para essas movimentações e exige que os valores lançados fechem exatamente o total.
Movimentações que não são vendas não abrem recibo de venda.

## 6. Consultar e reimprimir comprovantes

1. Em **Movimentações do dia**, use os filtros **Todas**, **Receitas** ou **Saídas**.
2. Clique no ícone `...` da linha desejada.
3. Para vendas, o comprovante traz o recibo e o botão **Reimprimir Recibo**.
4. Para outras movimentações, o comprovante mostra data, tipo, descrição, valor,
   forma de pagamento, referência e observações.

## 7. Fechar o caixa

1. Na coluna **Fechamento**, informe o **Valor contado no caixa**.
2. O sistema mostra o **Saldo esperado** e a **Diferença**:
   `Sem diferença`, `Sobra R$ X` ou `Quebra R$ X`.
3. Clique em **Fechar caixa**.
4. Confira a tela **Confirmar fechamento do caixa**.
5. Clique em **Confirmar fechamento** ou **Voltar**.

Se houver diferença, ela é registrada automaticamente nas observações do fechamento.
Cancelar a confirmação mantém o caixa aberto.

## 8. Acompanhar o Fluxo de Caixa

1. No Caixa, clique em **Fluxo de Caixa**, ou acesse `/financeiro/fluxo-caixa`.
2. Confira os indicadores: **Entradas**, **Saídas**, **Saldo líquido** e
   **Total de movimentações**.
3. A seção **Fluxo de Caixa por Dia** resume o saldo de cada data.
4. Em **Histórico de Movimentações**, revise data, tipo, descrição, forma de pagamento,
   valor e saldo acumulado.

Regra de cálculo: entradas incluem `receita`, `venda`, `depósito` e `suprimento`;
saídas incluem `despesa`, `sangria` e `saque`.

## 9. Vender no Balcão/PDV

1. Acesse diretamente `/financeiro/balcao`.
2. Selecione o **Cliente** e o **Veículo** — ambos obrigatórios.
3. Escolha o **Produto / Serviço** do catálogo e a **Quantidade**.
4. Clique em **Adicionar**. Repita para vários itens; use **Remover** para corrigir.
5. Escolha a **Forma de pagamento**.
6. Clique em **Finalizar Venda**.

A venda de balcão cria uma OS interna, itens aprovados e uma movimentação de caixa.
Ela não abre o recibo térmico; para recibo, use o fluxo do Caixa.

## 10. Gerir contas a receber e a pagar

1. Acesse `Finanças > Contas`.
2. Alterne entre **Contas a Receber** e **Contas a Pagar**.
3. Confira os cartões **Total**, **Pagas** e **Pendentes**.
4. Clique em **Nova Conta** e preencha:
   - descrição;
   - tipo: Receber ou Pagar;
   - valor;
   - data de vencimento;
   - status: Em Aberto, Paga ou Vencida.
5. Clique em **Salvar Conta**.
6. Na tabela, use **Pagar** para baixar uma conta ou **Reabrir** para desfazer.
7. Para várias contas, marque os checks e use **Marcar como Pagas** ou
   **Baixar Selecionadas**. Use **Limpar seleção** para desmarcar.

Baixar uma conta altera o status dela; não cria movimentação no caixa automaticamente.
Se o pagamento precisar aparecer no saldo do caixa, registre a movimentação correspondente.

## 11. Compras

1. Acesse `Finanças > Compras`.
2. Clique em **Novo Pedido**.
3. Informe **Fornecedor**, **Descrição** e **Previsão de Entrega**.
4. Clique em **Criar Pedido**.
5. No detalhe do pedido, adicione itens com produto ou descrição, quantidade e preço unitário.
6. Use os botões de status para manter o pedido **Aberto**, marcá-lo como **Recebido**
   ou **Cancelado**.

## 12. Relatórios

1. Acesse `Gestão & Sistema > Relatórios`.
2. Use o filtro de período que se aplica aos gráficos e tabelas.
3. Confira os blocos **Visão geral**, **Fluxo de Caixa** e **Vendas & Serviços**.

No bloco financeiro, os indicadores incluem entradas, saídas, saldo líquido e
entradas por forma de pagamento. Em vendas, destacam-se faturamento, ticket médio,
total em produtos e total em serviços.

## 13. Regras e limitações

- Formas de pagamento precisam fechar exatamente o total; não há troco.
- Com itens, o **Valor total** é calculado e não pode ser digitado manualmente.
- O recibo não é documento fiscal.
- A abertura e o fechamento não entram como entradas ou saídas.
- `Balcão/PDV` não gera recibo térmico.
- `Fluxo de Caixa` mostra o histórico agrupado por dia; os botões Diário/Semanal/Mensal
  estão presentes, mas não alteram esse agrupamento.
- Em `Compras`, o campo auxiliar de quantidade a receber ainda não altera o recebimento;
  use o botão de recebimento da linha.

## 14. Referência técnica

- Permissões: `lib/modules.ts`.
- Classificação de entradas e saídas: `lib/cash-movements.ts`.
- Contratos de venda, itens e pagamentos: `lib/types.ts`.
- Formatação monetária: `lib/format.ts`.
- Entrada de moeda com modo somente leitura: `components/ui/currency-input.tsx`.
- Recibo térmico e impressão isolada: `components/ui/receipt.tsx`.
- Paridade demo/API: `lib/fake-data.ts` e `lib/api-data.ts`.
