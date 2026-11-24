# Component specs — Gestão de Oficina

Fonte: `replica/recon.md` (tabela Components), `replica/screens/` e estilos computados da conta real.
Nada aqui copia logo, ícone, ilustração, foto, fonte paga ou texto do original. Ícones: **Lucide** (MIT). Fonte: **Inter** (open), no lugar do Open Sans de 13px — corpo sobe para 14px por legibilidade.

## Medições que viraram sistema

| item | original observado | sistema aqui |
| --- | --- | --- |
| corpo | Open Sans 13px / 18.6px, `#333` | Inter 14px / 20px, `text` |
| superfícies | `#ffffff`, `#f8fafc`, `#f1f3fa` | `surface`, `bg`, `surface-muted` |
| bordas | `#e5e5e5`, `#ddd` (input fraco) | `border` decorativa; `border-input` escurecido para 3:1 |
| botões | azul `#4b8df8`, verde `#35aa47`, amarelo `#ffb848`, 3–4px raio, 29–34px altura | `accent`, `success`, `warning`; 32/40/48px; raio `sm`/`md` |
| status | verde `#dff0d8` / `#3c763d`, amarelo, vermelho, roxo | `success-surface`, `warning-surface`, `danger-surface` + texto escuro |
| tabelas | 13px, 8px padding, 1px `#ddd`, linha ~73px | 14px, 8px/12px padding, raio 0, linha 40px |
| raio | 3–4px controles, 12px badges | `sm` 4, `md` 6, `lg` 12, `pill` |
| densidade | viewport estreito, formulários longos | sidebar 240, header 56, conteúdo até 1280 |

O azul/verde do original ficou registrado em `tokens.json` (`_measured_original`) como referência interna; o valor de `accent` é um placeholder neutro e será trocado por `/replica-brand`.

---

Button
  variants  primary (accent), secondary (surface + border), success, warning, danger, ghost (transparente), icon-only
  sizes     sm 32px, md 40px, lg 48px
  states    default, hover (levemente mais escuro), active, focus-visible (ring 2px accent, offset 2), disabled, loading (aria-busy, spinner, rótulo preservado)
  tokens    bg accent / on-accent, radius sm, text sm/600, gap 8
  a11y      <button type="button|submit">; texto nunca só ícone sem aria-label; loading mantém o nome acessível; disabled não perde o tooltip explicativo
  used on   S01, S02, S07, S09, S10, S11, S12, S14, S18, S39

Textbox / Form field
  variants  text, email, tel, cpf/cnpj (mask), date, datetime-local, number, currency, textarea
  sizes     sm 32px, md 40px, lg 48px
  states    vazio (placeholder text-muted), preenchido, erro (borda danger + mensagem com aria-describedby), disabled, read-only, obrigatório, foco
  tokens    bg surface, border-input, text, radius sm, padding 12px, error danger
  a11y      <label for> sempre visível; placeholder nunca substitui rótulo; erro anunciado por aria-live; input inválido com aria-invalid
  used on   S01, S02, S05, S07, S10, S18, S37

Busca com autocomplete (Combobox)
  variants  cliente, veículo (placa/chassi/modelo), responsável, serviço, produto
  sizes     md 40px, lg 48px na busca global
  states    vazio (ícone de lupa), digitando (debounce 200ms), carregando, resultados (lista), sem resultado (empty state), selecionado
  tokens    surface, border-input, accent para item ativo, shadow pop no painel
  a11y      padrão ARIA combobox: role="combobox", aria-expanded, aria-controls, aria-activedescendant; navegação ↑↓/Enter/Esc; resultado não é a única forma de cadastro
  used on   S04, S06, S09, S10, S26

Filtro avançado colapsável
  variants  fechado (resumo com contador de filtros ativos), aberto (grade 2–4 colunas)
  sizes     grid gap 12/16, largura total do content
  states    fechado, aberto, preenchido, aplicado, limpo
  tokens    border, surface, text-muted no resumo, accent no link
  a11y      <details>/<summary> nativo ou button com aria-expanded; "Limpar filtros" é button; resultado anunciado; filtros não desaparecem ao paginar
  used on   S04, S09

Lista / Tabela
  variants  simples, com ações por linha, selecionável, paginada, vazia
  sizes     linha 40px (compacta 32px), header 40px, colunas minmax em grid
  states    vazia (ilustração própria + CTA), carregando (skeleton), preenchida, filtrada, selecionada, erro
  tokens    surface, border, text, text-muted, hover em surface-muted, accent na linha clicável
  a11y      <table> com <caption> oculto visualmente, <th scope="col">, ordem por <button aria-sort>; "Opções" com nome acessível incluindo a entidade; paginação fora da tabela
  used on   S04, S06, S09, S24, S26, S38

Tabela editável inline
  variants  quantidade numérica, descrição texto, valor unitário, total somente leitura, funcionário, setor, aprovação
  sizes     mesma da Lista; inputs 32px dentro da célula
  states    editável, salvo (confirmação curta), inválido, somente leitura, aprovado/pendente/negado
  tokens    border-input, surface, success-surface no total, danger no erro; custo oculto nunca renderizado
  a11y      cada input tem label associada ao número da linha; total é output com aria-live="polite"; Enter salva, Esc cancela; erro aponta para a célula
  used on   S11, S12

Badge de status
  variants  aprovado (success), aguardando (warning), negado (danger), aberto/pago/vencido, etapa do Kanban, contador
  sizes     xs 12px, pill
  states    default, com ícone, com contador, inativo
  tokens    success/success-surface, warning/warning-surface, danger/danger-surface, accent/accent-surface; text nos surfaces
  a11y      texto sempre presente, cor nunca é o único sinal; contador com aria-label completo ("10+ notificações não lidas")
  used on   S11, S12, S17, S24, dashboard

Select de domínio configurável
  variants  situação, localização, setor, forma de pagamento, banco, funcionário
  sizes     sm 32px, md 40px
  states    vazio (placeholder), preenchido, desabilitado (depende de seleção anterior), opção "Cadastre mais em configurações", erro
  tokens    surface, border-input, text, radius sm
  a11y      <label> + <select>; desabilitado explica o motivo em texto; opção de configuração vai para a rota correta com contexto de volta
  used on   S10, S11, S29, S39

Dropdown de ações
  variants  ações da O.S. (Imprimir/Enviar/Produtos e Serviços/Pagamento/...), exportação, "Opções" da linha, menu do usuário
  sizes     item 32px, painel 240px
  states    fechado, aberto, item ativo, item desabilitado, carregando após clique
  tokens    surface, border, shadow pop, hover surface-muted, accent no foco
  a11y      button + aria-haspopup="menu"/aria-expanded; ↑↓/Home/End/Esc; foco vai para o item ao abrir; ações destrutivas pedem confirmação
  used on   S09, S11, S19, S24

Modal / Dialog
  variants  envio por e-mail, WhatsApp, negociação de pagamento, confirmação, alerta de créditos
  sizes     sm 420px, md 640px, lg 900px; altura máx. 90vh com scroll interno
  states    aberto, carregando, erro, confirmado, fechado; backdrop clicável só para cancelar
  tokens    surface, shadow pop, radius lg, overlay rgba(15,23,42,.5), ring de foco accent
  a11y      <dialog> com aria-labelledby/aria-describedby; foco preso dentro; Esc fecha; foco retorna ao gatilho; sem armadilha de aria-hidden (o original teve esse bug)
  used on   S19, S39, login legado

Calendário
  variants  dia, semana, mês, ano, "Hoje"; eventos por horário com placa
  sizes     célula 40px; eventos 24px
  states    vazio, com eventos, hoje selecionado, "mais +N", carregando
  tokens    surface, border, accent-surface no dia atual, success-surface em evento confirmado
  a11y      grid com <th scope="col"> de dias; cada evento é button com hora + placa no aria-label; "mais +N" abre lista; navegação por teclado
  used on   dashboard, S18, S41

Cartão de O.S. (Kanban)
  variants  recepção, aguardando peças, oficina, finalizado, entrega
  sizes     cartão 100% da coluna, mínimo 160px de altura; coluna 280px
  states    normal, arrastando, selecionado, atrasado (warning), foco por teclado
  tokens    surface, shadow card, accent no foco, warning-surface em atraso
  a11y      arrastar é opcional: cada cartão tem button "Mover para…" com <select>;aria-grabbed não é necessário; anúncio de movimento via aria-live
  used on   S17

Contador de caracteres SMS
  variants  com créditos disponíveis, sem crédito, modelo de mensagem aplicado
  sizes     texto xs alinhado à direita do textarea
  states    normal, próximo do limite (warning), excedido (danger), bloqueado
  tokens    text-muted, warning, danger
  a11y      output com aria-live="polite"; limite também em maxlength; texto de erro explica como reduzir
  used on   S18

Checkbox / opção
  variants  Reboque, Reservico, "Apenas contas quitadas", tipo de alerta (radio), seleção de linha
  sizes     alvo de toque 24px com área clicável 40px
  states    desmarcado, marcado, indeterminado, desabilitado, foco
  tokens    accent no marcado, border-input, text
  a11y      <input type="checkbox|radio"> + <label>; agrupos com <fieldset>/<legend>; nunca div clicável sem role e teclado
  used on   S10, S18, S27, S09

Paginação
  variants  numérica, anterior/próxima, "Ir para página", "N de M registros"
  sizes     botão 32px, gap 4
  states    primeira, meio, última, desabilitado, carregando
  tokens    surface, border, accent na página atual, text-muted no total
  a11y      <nav aria-label="Paginação">; página atual com aria-current="page"; "Ir para página" com label e submit
  used on   S04, S06, S09, S38

Menu / Navegação
  variants  principal lateral, topo, inferior mobile com aba "Mais", usuário
  sizes     sidebar 240px, header 56px, item 40px
  states    colapsado, expandido, item ativo, item desabilitado, badge de notificação
  tokens    surface, border, accent-surface no item ativo, text-muted nos inativos
  a11y      <nav aria-label="Principal">; item atual com aria-current="page"; submenu com aria-expanded; atalho de teclado documentado na folha de atalhos; "Mais" não esconde ações críticas do balcão
  used on   todas as telas

Upload de arquivo
  variants  foto do checklist, foto da O.S., documento, XML de NFe, fonte de placa
  sizes     área mínima 96px, botão 40px
  states    vazio (dropzone), arrastando, enviando (progresso), enviado (preview), erro de tipo/tamanho, excluir
  tokens    border-input, accent-surface no drag, danger no erro, surface-muted no preview
  a11y      <input type="file"> com <label> e multiple/accept explícitos; progresso com aria-valuenow; preview com alt descritivo; limite 10MB/arquivo e 20 fotos por O.S.; URL assinada expira em 10 min
  used on   S08, S14, S15, S23

Alerta / Toast (adição ao sistema)
  variants  sucesso, informação, aviso, erro
  sizes    faixa 40px, toast 360px
  states    aparecendo, visível, ação disponível, fechado, empilhado
  tokens    success/warning/danger + surfaces correspondentes, text, shadow pop
  a11y      role="status" para informação, role="alert" para erro; não remove o foco; ação "Desfazer" com prazo; mensagem específica (nunca "Erro")
  used on   todas as telas

Skeleton / Empty state (adição ao sistema)
  variants  linha de tabela, card, formulário; vazio sem registros, vazio por filtro, sem resultado de busca
  sizes    mesma geometria do conteúdo real
  states    carregando, vazio, sem resultado
  tokens    surface-muted, text-muted, border
  a11y      skeleton com aria-hidden="true" + região aria-busy; empty state traz CTA e explica o motivo, nunca só ícone
  used on   S04, S06, S09, S18, S38

## Verificação do sistema

- `tokens.json` → `tokens.css` → `tailwind.config.ts`: uma única fonte de valores; nenhum componente usa hex direto.
- Tema claro padrão em `:root`; tema escuro em `[data-theme="dark"]`, aplicado pelo alternador manual e lido antes da pintura. As classes semânticas não mudam: só os valores das variáveis.
- Navegação compacta: `--layout-sidebar` passou de 240 para 176, com rótulos curtos por item, marcador de item ativo e nome da oficina no rodapé.
- `contrast.mjs` (porta Node do `contrast.py`, porque Python não está instalado nesta máquina): **24 pares claros e 25 escuros, 0 falhas AA**. Relatórios em `contrast-report.txt` e `contrast-dark-report.txt`.
- `preview.html`: primitivos construídos e isolados, com 25 botões, 21 campos, 1 tabela editável, 1 dialog e estados de foco/erro/carregamento/vazio. Auditoria DOM: 0 campos sem rótulo, 0 botões sem nome acessível, sem overflow horizontal.
- Screenshot de referência do sistema: `preview.png` (somente para comparação; não entra no produto).
