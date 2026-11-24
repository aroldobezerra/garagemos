# Recon map: Oficina Integrada (web)

Scope: ciclo central da oficina — cliente → veículo → ordem de serviço → orçamento → execução → envio/financeiro
For: produto SaaS para vender a oficinas mecânicas, auto centers e centros automotivos
Date: 2026-11-24

> Status: **recon de fontes públicas + leitura da conta real no sistema legado**, feita na aba integrada do navegador. O login foi digitado pelo próprio usuário; nenhuma credencial foi pedida, lida ou armazenada pelo agente. O sistema novo (`app.oficinaintegrada.com.br`) foi lido apenas na tela pública de login — não foi aberta uma conta interna nele.

## Evidence split

| camada | fonte | como foi lida | uso no mapa |
| --- | --- | --- | --- |
| Pública | trial, login novo, site, mini-site "Como funciona", planos, blog, App Store | navegação normal | posicionamento, feature list, telas do produto novo, UX mobile |
| Conta real | `sistema.oficinaintegrada.com.br` (legado) | aba integrada, login feito pelo usuário | campos reais, estados, vocabulário, rotas do ciclo central |
| Não lida | telas internas de `app.oficinaintegrada.com.br` | — | **não** inferir detalhes; marcar como `doc` quando vierem só do mini-site |

Os valores reais da conta (nomes, placas, e-mails, valores) foram vistos apenas para confirmar estados. Eles são substituídos por placeholders neste documento e **não** devem entrar no produto.

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | Página de trial (lida no navegador) | https://app.oficinaintegrada.com.br/cadastro-trial | "Cadastre sua Oficina": Nome da Oficina, E-mail, Telefone/WhatsApp, CPF ou CNPJ; CTA "Começar Teste Grátis"; sem cartão, setup em minutos, suporte no teste |
| 2 | Login do sistema novo (lido no navegador) | https://app.oficinaintegrada.com.br/ | E-mail + Senha, "Esqueci minha senha", "Criar conta" |
| 3 | Login do sistema legado (lido no navegador) | https://sistema.oficinaintegrada.com.br/login.asp | Chave + Usuário + Senha + reCAPTCHA; é aqui que está a conta real do usuário |
| 4 | Site institucional | https://www.oficinaintegrada.com.br/ | Menu "Como funciona" com O.S., veículos, financeiro, clientes; links para "Novo sistema" e "Versão anterior" |
| 5 | Mini-site "Como funciona" | https://comofunciona.oficinaintegrada.com.br/mais-funcionalidades | 53 páginas, uma por recurso: descrição + screenshot de cada tela (kanban, agenda, painel etc.) |
| 6 | Planos | https://www.oficinaintegrada.com.br/software-gerencimento-oficina-mecanica/programa-gestao-oficina-mecanica-integrada/planos.asp | R$ 379/mês, usuários ilimitados, NF-e/NFS-e/NFC-e, financeiro, estoque, clientes, O.S., SMS/e-mail, caixa, relatórios, XML, NPS |
| 7 | Primeiro acesso (cliente existente) | https://www.oficinaintegrada.com.br/software-gerencimento-oficina-mecanica/programa-gestao-oficina-mecanica-integrada/primeiro-acesso.html | Conta pessoal + vínculo da empresa por "chave de acesso"; perfil Gestor/Dono |
| 8 | Blog: agendamento | https://www.oficinaintegrada.com.br/software-gerencimento-oficina-mecanica/programa-gestao-oficina-mecanica-integrada/blog.ASP?ID_NOTICIA=58 | Campos do agendamento e histórico por data |
| 9 | App Store (iOS) | https://apps.apple.com/br/app/oficina-integrada/id6761747183 | O.S., orçamentos, clientes, veículos, checklists com fotos, financeiro no celular |
| 10 | Termos de uso | https://comofunciona.oficinaintegrada.com.br/termos-de-uso | Página pública sem cláusulas úteis extraídas; reconstrução clean room |
| 11 | Conta real — dashboard | `sistema.*/default.asp` | Notificações de novas O.S., cards (Aprovado, Entregues no mês, Aguardando aprovação), mini-lista de O.S., calendário mensal com eventos por horário, atalhos financeiros |
| 12 | Conta real — O.S. | `P_LISTAR_OS.ASP`, `P_CADASTRA_OS_TYPE.ASP`, `P_DADOS_OS.asp?ID_OS=<n>` | Busca simples + avançada, cadastro e painel com itens editáveis inline |
| 13 | Conta real — cadastros | `P_LISTAR_CLIENTES.ASP`, `P_CADASTRA_CLIENTES.ASP`, `P_LISTAR_PLACAS.ASP`, `P_CADASTRA_VEICULO.ASP` | Formulários e filtros reais de clientes e veículos |
| 14 | Conta real — agenda/orçamento/checklist | `P_CADASTRA_AGENDAMENTO.ASP`, `P_LISTAR_AGENDAMENTO.ASP`, `P_CADASTRA_ORCAMENTO.ASP`, `P_CONFIGURA_CHECKLISTS.asp` | Alertas SMS/e-mail, orçamento simples com validade, modelos de checklist |
| 15 | Conta real — ações da O.S. | modal `negociarpagamento()`, dropdown "Enviar" | Negociação com desconto/juros/parcelas; envio por e-mail, WhatsApp e solicitações |

As URLs de imagens de referência do mini-site (`/api/ubipages/imagem?path=...`, ex.: `painel_os.jpg`, `kanban2.jpg`, `veiculos.jpg`, `ordens.jpg`) não foram copiadas.

### Rotas internas lidas na conta real

| tela | rota | estado observado |
| --- | --- | --- |
| Dashboard | `default.asp` | preenchido; 10+ notificações, 23 aprovadas / 26 entregues no mês / 21 aguardando aprovação, calendário de novembro com vários eventos por dia |
| Lista O.S. | `P_LISTAR_OS.ASP` | preenchido; colunas OS, Placa, Cliente, Veículo, Responsável, data/hora; filtro avançado; paginação |
| Cadastro O.S. | `P_CADASTRA_OS_TYPE.ASP` | vazio; todos os campos desabilitados até escolher cliente/veículo |
| Painel O.S. | `P_DADOS_OS.asp?ID_OS=<n>` | preenchido; status Aprovado, situação AGUARDANDO PECAS, localização ALINHAMENTO, 8 itens de orçamento editáveis |
| Negociação | modal na O.S. | preenchido; total, recibo, desconto %, valor a pagar, juros %, forma de pagamento, parcelas até 36+ |
| Clientes | `P_LISTAR_CLIENTES.ASP` / `P_CADASTRA_CLIENTES.ASP` | 220 registros / 22 páginas; formulário com PF/PJ, ICMS, múltiplos telefones, endereço com código IBGE |
| Veículos | `P_LISTAR_PLACAS.ASP` / `P_CADASTRA_VEICULO.ASP` | 257 itens / 26 páginas; placa, marca, modelo, ano, versão, frota, combustível, cor, chassi |
| Agenda | `P_CADASTRA_AGENDAMENTO.ASP` / `P_LISTAR_AGENDAMENTO.ASP` | formulário com SMS/e-mail/não enviar, saldo de créditos, datas, responsável, modelo de mensagem; lista com 4 filtros |
| Orçamento simples | `P_CADASTRA_ORCAMENTO.ASP` / `P_LISTAR_ORCAMENTO.ASP` | 4 orçamentos; emissão, validade (10 dias), veículo, cliente, e-mail, celular |
| Checklist | `P_CONFIGURA_CHECKLISTS.asp` | 7 modelos (Injeção Eletrônica, Compartimento do Motor, partes Inferiores, Geometria, Freios, Interno, Lataria), cada um com itens e foto padrão |

## Core loop

Aberta a O.S. a partir de um cliente e veículo já cadastrados, a oficina preenche situação/localização/responsável/km/entrada e previsão, monta o orçamento com itens por funcionário e setor, acompanha a execução, solicita peças, negoceia forma de pagamento e desconto, envia a O.S. por e-mail ou WhatsApp e fecha no financeiro — com agenda e lembretes antes da chegada.

Diferença importante em relação ao mapa anterior: **orçamento e O.S. são o mesmo objeto no legado** (os itens da O.S. são linhas de `ID_ORCAMENTO`), e existe também um "Orçamento Simples" separado, com validade, para enviar antes da abertura da O.S.

## Screens

Legenda: `obs` = estado/campo confirmado na conta real; `doc` = vem só de fonte pública; `parcial` = só parte da tela foi aberta.

| ID | screen | route / how to reach | purpose | key components | states seen |
| --- | --- | --- | --- | --- | --- |
| S01 | Cadastro da oficina (trial) | `/cadastro-trial` | Criar conta e iniciar teste | 4 textboxes, CTA, 3 benefícios, link Entrar | vazio (obs) |
| S02 | Login (sistema novo) | `/` em app.* | Entrar com e-mail/senha | 2 textboxes, link senha, link criar conta | vazio (obs) |
| S03 | Login (legado) | `sistema.*/login.asp` | Acessar a conta real | Chave, Usuário, Senha, reCAPTCHA | logado na aba integrada (obs) |
| S04 | Clientes — lista | menu → Clientes → Buscar clientes | Localizar cadastros | busca POR Nome/Endereço/Placa/CPF/CNPJ, filtro avançado, paginação, Imprimir, CSV | preenchido, 220 registros/22 páginas (obs) |
| S05 | Cliente — detalhe / novo | Clientes → Incluir cliente | Cadastrar e ver histórico | abas Dados básicos/Contatos/Endereço; PF/PJ, situação, ICMS, 6 telefones, e-mail, CEP/IBGE, observações | formulário vazio (obs); detalhe com histórico (doc) |
| S06 | Veículos — lista | menu → Veículos → Buscar Veiculos | Encontrar veículos | busca por Placa/Marca/Modelo/Cliente/Código, colunas Placa/Marca/Modelo/Cliente/Código, paginação | preenchido, 257 itens/26 páginas (obs) |
| S07 | Veículo — detalhe / novo | Veículos → Incluir Veiculos | Cadastrar veículo | cliente (autocomplete), placa, marca, modelo, ano fab/mod, versão, frota, combustível, cor, chassi, obs; campos de consulta (Renavam, motor, cidade, situação) | formulário vazio (obs) |
| S08 | Leitura de placa | tela "Leitura de Placa" | Consultar veículo por foto ou placa digitada | upload/photo, resultado, "Usar esta placa" | resultado (doc) |
| S09 | Ordens de Serviço — lista | menu → OS → Buscar OS | Buscar O.S. | busca rápida + filtro avançado (17 critérios), CSV, backup detalhado, paginação | preenchido (obs) |
| S10 | Nova O.S. | OS → Incluir OS | Abrir atendimento | cliente, veículo, funcionário, situação, km, revisico, localização, data/hora previsão, reboque, data/hora entrada, observação interna, descrição para o cliente | vazio; campos dependentes desabilitados até cliente/veículo (obs) |
| S11 | Painel da O.S. | O.S. → item | Visão completa do atendimento | placa, veículo, cliente, entrada, previsão, status, situação, localização, responsável, km; ações Imprimir/Editar/Enviar/Produtos e Serviços/Pagamento/Solicitação/Fotos/Checklist/Notas Fiscais | preenchido; status Aprovado + situação AGUARDANDO PECAS (obs) |
| S12 | Orçamento da O.S. | Painel → Produtos e Serviços / Pagamento | Compor, aprovar e negociar | tabela inline Quant/Descrição/Func/Setor/Valor/Total, aprovação por item (Negado/Aguardando/Aprovado), custo oculto, modal Negociar Pagamento | aprovado + itens editáveis + modal com desconto/juros/parcelas (obs) |
| S13 | Solicitações de peças | Painel → Solicitação → + | Pedir peça sem sair da O.S. | tipo/categoria, descrição, quantidade, valor unitário, código original, código da peça, status; "Enviar Solicitações Por E-mail" | link e envio observados; formulário (doc/parcial) |
| S14 | Checklists e inspeções | Configurações → Checklist; Painel → Checklist | Criar modelos e aplicar na O.S. | 7 modelos, itens editáveis, título, foto padrão por checklist, exclusão, "Incluir Checklist", "Imprimir Checklist" com fotos | modelos preenchidos (obs); aplicação na O.S. (parcial) |
| S15 | Fotos e vídeos do atendimento | Painel → Fotos | Documentar visualmente | link `P_IMAGENS_OS.ASP`, upload ilimitado, descrição | link observado; galeria (doc) |
| S16 | Análise da O.S. | Painel → "Ver Análise" | Ver onde o tempo é consumido | situação, localização, responsável, tempo estimado, permanência | preenchido (doc) |
| S17 | Kanban | painel Kanban | Mover O.S. entre etapas | colunas recepção/aguardando peças/oficina/finalizado/entrega; arrastar cartões | várias colunas (doc) |
| S18 | Agenda e alertas | menu → Agenda e alerta | Organizar compromissos | cadastro: nome, tipo SMS/e-mail/não enviar, créditos, início/término, responsável, descrição breve, e-mail, celular, data do alerta, mensagem com contador, assunto, modelo de mensagem; lista com 4 filtros; calendário dia/semana/mês/dashboard | formulário vazio + lista + calendário mensal (obs) |
| S19 | Envio da O.S. | Painel → Enviar | Compartilhar com cliente | "Enviar Para email" (modal), "Enviar Para WhatsApp", "Enviar Solicitações Por E-mail", "Imprimir Checklist" | opções observadas no dropdown (obs) |
| S20 | Serviços | Configurações → Tabela de Serviços | Gerenciar catálogo e valores | lista, busca por nome, nome/valor | rota observada; tela (doc) |
| S21 | Produtos | menu → Produtos e Serviços → Listar estoque | Cadastrar itens de estoque | lista, valores, códigos | rota observada (F9); tela (doc) |
| S22 | Estoque / baixa | menu → Produtos e Serviços | Saber o que há disponível | saldo, baixa, produtos vendidos/lucrativos/parados | doc |
| S23 | Fornecedores e pedidos | menu → Fornecedores | Compras e importação XML | fornecedor, pedido, XML de NFe de compra | rotas observadas; tela (doc) |
| S24 | Contas a pagar/receber | Financeiro → Contas a receber/pagar | Controlar contas | valor, vencimento, status, filtros, QR Code no dashboard | rotas observadas; tela (doc) |
| S25 | Caixa | Financeiro → Caixa / Caixas fechados | Abrir/fechar/conferir caixa | abertura, movimentações, conferência | rotas observadas (doc) |
| S26 | PDV / Ponto de Venda | menu → PDV | Vendas no balcão | busca por código/cliente/funcionário, filtro período, número, status, valor | rota observada (doc) |
| S27 | DRE | Relatórios → Receitas x despesas / Fluxo de caixa | Resultado financeiro | período, "apenas contas quitadas", receita bruta/líquida, custos, lucro | doc |
| S28 | Relatórios e indicadores | menu → Relatórios | Decisões e métricas | Receitas, Despesas, Fluxo de caixa, Uso do sistema, Questionários, Aniversariantes, Produtos ociosos | rotas observadas; telas (doc) |
| S29 | Configurações de O.S. | Configurações | Parametrizar o ciclo | Situações, Localizações, Setores, Formas de pagamento, Checklists, Modelos de mensagens, Permissões, Dados empresa | parcial: options reais lidas nos formulários (obs) |
| S30 | Contratos e assinatura online | menu → Contratos | Enviar link e receber assinatura | link, status de assinatura | doc |
| S31 | Cautelas (ferramentas) | menu → Cautelas | Controlar retirada/devolução | responsável, data retirada, previsão, situação, itens/qtd, "Registrar Devolução" | doc |
| S32 | Relacionamento (NPS, visitas, aniversários) | menu → Agenda/Relatórios | Pesquisa e relacionamento | NPS, visitas, aniversariantes, consulta CPF/CNPJ | rotas de aniversariantes e CPF/CNPJ observadas (parcial) |
| S33 | Site da oficina | menu → Site | Criar site gratuito | — | doc |
| S34 | Fiscal | menu → Fiscal | Emitir NF-e/NFS-e/NFC-e/cupom | listar/inutilizar/carta de correção/devolução/entrada, configurações | rotas observadas; telas (doc) |
| S35 | Cobrança por link | menu → Cobrança | Receber por link/PIX/cartão | link, acompanhamento | PIX aparece como forma de pagamento na O.S. (parcial) |
| S36 | App mobile (Android/iOS) | aplicativo externo | Referência de UX mobile | bottom nav "Mais", câmera, checklists | App Store (doc) |
| S37 | Orçamento simples — cadastro | Orçamento → Incluir Orcamento Simples | Enviar proposta antes da O.S. | funcionário, veículo, e-mail, celular, emissão, validade, cliente, descrição; "Salvar e adicionar itens" | vazio; validade default 10 dias (obs) |
| S38 | Orçamento simples — lista | Orçamento → Buscar Orcamento Simples | Acompanhar propostas | busca por Número/Veículo/Cliente, Nº, Veículo, Cliente, Opções | 4 itens (obs) |
| S39 | Negociação de pagamento | Painel da O.S. → Pagamento | Fechar valor e parcelamento | total, recibo, desconto %, valor a pagar, juros %, forma pag. (cartão Visa/Master, boleto, dinheiro, cheque, PIX), parcelas até 36+ | modal preenchido (obs) |
| S40 | Modelos de mensagem | Configurações → Modelos de mensagens | Reutilizar textos de SMS/e-mail | lista, "Escolher Modelo" no cadastro de agendamento e no envio da O.S. | rota/atalho observados (parcial) |
| S41 | Meu calendário / colaborador | menu do usuário → Meu calendário | Ver agenda individual | calendário do funcionário, dados do colaborador | rotas observadas (parcial) |
| S42 | Impressão de checklist com fotos | Painel → Imprimir Checklist | Entregar relatório visual ao cliente | `IMPRIMIR_CHECK_LIST_FOTOS.ASP?ID_OS=<n>` | link observado (parcial) |

## Flows

```
F01 Criar conta e vincular oficina
    S01 -> S02 (ou doc primeiro acesso: perfil Gestor/Dono -> "Já tenho uma chave")
    happy path clicks: ~4
    edge: conta nova vs cliente legado com chave; erro de credenciais no legado

F02 Ciclo central (o que o produto vende)
    S04 -> S05 -> S06/S07 -> S10 -> S11 -> S12 -> S14/S15/S13 -> S19 -> S24/S25
    happy path clicks: ~12-20
    edge: O.S. sem cliente/veículo (campos desabilitados); sem aprovação; peça em falta; cliente sem e-mail

F03 Buscar O.S. rapidamente
    S09 -> S11
    happy path clicks: 2-4
    edge: busca por número, placa, nome, responsável, situação, localização, setor; paginação

F04 Agendar e lembrar o cliente
    S18 (ou dashboard -> "Criar agendamento") -> notificação SMS/e-mail
    happy path clicks: ~6
    edge: tipo "NÃO ENVIAR ALERTA"; créditos SMS insuficientes; cliente sem celular/e-mail

F05 Solicitar peça e mover na Kanban
    S11 -> S13 -> S17 ("aguardando peças") -> S17 ("oficina")
    happy path clicks: ~6
    edge: solicitação parcial; código original vs código da peça; envio das solicitações por e-mail

F06 Inspeção com checklist e fotos
    S29 -> S14 -> S11 -> S15 -> S42
    happy path clicks: ~8
    edge: foto padrão por checklist; fotos ilimitadas mas espaço limitado; checklist parcial

F07 Fechar o dia e analisar resultado
    S26/S24 -> S25 -> S27 -> S28
    happy path clicks: ~8
    edge: "apenas contas quitadas" altera o DRE

F08 Recepcionar pela placa
    S08 -> ("Usar esta placa") -> S07 -> S10
    happy path clicks: ~4
    edge: foto ilegível; placa digitada manualmente

F09 Negociar e parcelar a O.S.
    S11 -> S12 -> S39 -> S24
    happy path clicks: ~5
    edge: desconto % x valor a pagar; juros; forma de pagamento; 36+ parcelas; recibo

F10 Enviar orçamento simples antes da O.S.
    S37 -> ("Salvar e adicionar itens") -> S38 -> S19 -> S10
    happy path clicks: ~7
    edge: validade de 10 dias; veículo sem placa; cliente sem e-mail
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Botão | verde (primário), amarelo (dropdown), link, ícone "+" | default, hover, foco, desabilitado, loading | todos |
| Textbox / formulário | texto, e-mail, telefone, CPF/CNPJ, data/hora, máscara | vazio, preenchido, erro, obrigatório, desabilitado | S01, S02, S05, S07, S10, S18, S37 |
| Busca com autocomplete | cliente, veículo (placa/chassi/modelo), responsável, serviço, venda | vazio, resultados, sem resultado, selecionado | S04, S06, S09, S26 |
| Filtro avançado colapsável | checkbox "Filtro avancado" + grade de campos | fechado, aberto, preenchido | S04, S09 |
| Lista / tabela | linhas clicáveis, colunas, "Opcoes" por linha | vazia, preenchida, filtrada, paginada | S04, S06, S09, S24, S26, S38 |
| Tabela editável inline | Quant, Descrição, Func, Setor, Valor, Total | editável, somente leitura no total, aprovado/pendente | S11, S12 |
| Badge de status | Aprovado, Negado, Aguardando, Aberto/Pago/Vencido, etapa | vários | S11, S12, S17, S24 |
| Select de domínio configurável | Situação, Localização, Setor, Forma de pagamento | default, preenchido, opção "CADASTRE MAIS EM CONFIGURACOES" | S10, S11, S29, S39 |
| Dropdown de ações | Imprimir, Enviar, Exportar CSV, Notas Fiscais, Opções | fechado, aberto | S09, S11, S19 |
| Modal `abrirmodalgeral` / bootbox | envio por e-mail, WhatsApp, negociação, alerta | visível, carregando; aviso de `aria-hidden` com foco preso já observado | S19, S39, login legado |
| Calendário | dia, semana, mês, "Hoje"; eventos por horário com placa | com eventos, sem eventos, "mais +N" | dashboard, S18, S41 |
| Cartão de O.S. | por etapa | normal, arrastando | S17 |
| Contador de caracteres SMS | "Caracteres restantes: 0" + saldo de créditos | ok, sem crédito | S18 |
| Checkbox / opção | Reboque, Reservico, "Apenas contas quitadas", tipo de alerta | marcado, desmarcado | S10, S18, S27 |
| Paginação | Anterior / Página N de M / Próxima / Ir Para Página | primeira, meio, última | S04, S06, S09 |
| Menu | principal (Clientes, Veículos, OS, Orçamento, Financeiro, Fiscal, PDV, Agenda, Produtos, Fornecedores, Relatórios, Configurações), inferior mobile com aba "Mais" | colapsado, expandido | todos |
| Upload de arquivo | foto, vídeo, XML | vazio, enviado, erro | S08, S14, S15, S23 |

## Inferred data model

```
Account/Oficina   nome, email, telefone, cpf_cnpj, chave_acesso, plano
                  evidence: S01, sources 1 e 7; confidence: high
User              nome, email, senha, perfil (gestor/dono|funcionario), oficina_id
                  evidence: S02, source 7; confidence: high
Client            tipo_pessoa (fisica|juridica), situacao (ativo|inativo), icms
                  (contribuinte|isento|nao_contrib|exterior), nome, razao_social,
                  nome_fantasia, cpf, cnpj, rg, im, ie, data_nascimento, telefones[],
                  email, site, rede_social, outros, cep, endereco, numero,
                  complemento, uf, cidade, bairro, cod_ibge_municipio, observacoes
                  evidence: S04, S05; confidence: high
Vehicle           cliente_id, placa, marca, modelo, ano_fab, ano_mod, versao, frota,
                  combustivel (gasolina|diesel|alcool|flex|gas_natural|hibrido|eletrico),
                  cor, chassi, dados_consulta (renavam, motor, cidade, situacao), observacoes
                  evidence: S06, S07; confidence: high
ServiceOrder      numero, client_id, vehicle_id, responsavel_id, data_entrada,
                  hora_entrada, previsao_data, previsao_hora, situacao, localizacao,
                  km, reboque, revisico, status_aprovacao, observacao_interna,
                  descricao_para_cliente, garantia_texto
                  evidence: S10, S11; confidence: high
BudgetItem        os_id/orcamento_id, tipo(produto|servico), descricao, quantidade,
                  valor_unitario, valor_total, funcionario_id, setor_id,
                  preco_custo, aprovacao (negado|aguardando|aprovado)
                  evidence: S11, S12; confidence: high
SimpleBudget      numero, funcionario_id, veiculo, cliente, email, celular,
                  emissao, validade, observacao, itens[]
                  evidence: S37, S38; confidence: high
PartRequest       os_id, categoria, descricao, quantidade, valor_unitario,
                  codigo_original, codigo_peca, status
                  evidence: S13; confidence: medium
ChecklistTemplate titulo, foto_padrao, itens[]
                  evidence: S14, S29; confidence: high
ChecklistItem     template_id, descricao, ordem, tipo_resposta
                  evidence: S14; confidence: medium
ChecklistAnswer   os_id, item_id, valor, fotos[]
                  evidence: S14, S15, S42; confidence: high
Photo             os_id, veiculo_id, arquivo, descricao, created_at
                  evidence: S15; confidence: high
Appointment       cliente_id/nome, tipo_alerta (sms|email|nenhum), inicio, termino,
                  funcionario_id, descricao_breve, email, celular, data_alerta,
                  mensagem, assunto, modelo_mensagem_id, lembrete_enviado
                  evidence: S18; confidence: high
MessageTemplate   tipo (email|sms|agendamento|os), assunto, corpo
                  evidence: S18, S19, S40; confidence: medium
PaymentNegotiation os_id, valor_total, recibo, desconto_percentual, valor_a_pagar,
                   juros_percentual, forma_pagamento_id, parcelas
                  evidence: S39; confidence: high
PaymentMethod     nome (cartao_visa|cartao_master|boleto|dinheiro|cheque|pix|...)
                  evidence: S39, S29; confidence: high
SettingOption     dominio (situacao|localizacao|setor), nome, ordem, ativo
                  evidence: S10, S11, S29; confidence: high
FinancialAccount  tipo(pagar|receber), valor, vencimento, status, client_id, os_id
                  evidence: S24; confidence: medium
CashRegister      abertura, fechamento, movimentacoes[]
                  evidence: S25; confidence: medium
Sale              numero, client_id, funcionario_id, data, status, valor_total, itens[]
                  evidence: S26; confidence: medium
Product           nome, codigo, valor, custo, saldo_estoque, fornecedor_id
                  evidence: S21, S22; confidence: medium
Service           nome, valor
                  evidence: S20; confidence: medium
Supplier          nome, cpf_cnpj, contatos; PurchaseOrder  fornecedor_id, itens[], xml
                  evidence: S23; confidence: medium
KanbanStage       nome, ordem
                  evidence: S17; confidence: medium
Contract          client_id, link, assinado
                  evidence: S30; confidence: low
Custody           responsavel_id, item, quantidade, data_retirada,
                  previsao_devolucao, status, itens_devolvidos
                  evidence: S31; confidence: medium
NPS               client_id, nota, comentario
                  evidence: S32; confidence: medium
```

Relationships: `Account 1-n User`, `Account 1-n Client`, `Client 1-n Vehicle`, `Client 1-n ServiceOrder`, `Vehicle 1-n ServiceOrder`, `ServiceOrder 1-n BudgetItem`, `ServiceOrder 1-n PartRequest`, `ServiceOrder 1-n ChecklistAnswer`, `ServiceOrder 1-n Photo`, `ServiceOrder 1-1 PaymentNegotiation`, `ServiceOrder n-1 SettingOption(situacao/localizacao)`, `ServiceOrder n-1 User(responsavel)`, `Client 1-n Appointment`, `Client 1-n SimpleBudget`, `ChecklistTemplate 1-n ChecklistItem`, `FinancialAccount n-1 PaymentMethod`, `Supplier 1-n Product`, `Product 1-n BudgetItem`, `User 1-n Custody`.

`BudgetItem.preco_custo` está escondido no formulário da O.S. — tratar como dado interno de margem, nunca exibir no orçamento enviado ao cliente.

## Feature matrix

See `features.csv`. Must: 37, should: 22, could: 9, skip: 0 (itens não recomendados para o primeiro slice estão com `clone=no` e explicados em `notes`).

## Out of scope (cannot or should not be cloned)

- Sistema novo interno (`app.oficinaintegrada.com.br`): não foi aberto com a conta do usuário; funcionalidades exclusivas dele continuam marcadas como `doc`.
- Dados reais da conta (nomes, placas, valores, e-mails, IDs): usados só para confirmar estados; substituídos por placeholders e jamais copiados para o produto.
- Marca, logotipo, textos de marketing e screenshots do Oficina Integrada — reconstrução clean room.
- APIs de dados de veículo por placa/Renavam, SEFAZ (NF-e/NFS-e/NFC-e), assinatura eletrônica e Uaiierpay/PIX: dependem de contratos/provedores externos; integrações opcionais fora do primeiro slice.
- Créditos SMS e saldo do fornecedor do original: no clone, usar provedor próprio e cobrança direta; não replicar o modelo de saldo deles.
- apps nativos publicados nas lojas: referência de UX, não artefato para copiar.
- Precificação e contratos comerciais (R$ 379/mês, descontos semestral/anual) — não são funcionalidade.
- Termos de uso: confirmar com o usuário antes de usar a conta para fins competitivos; até lá, manter reconstrução apenas a partir de comportamento observável e fontes públicas.

## Pendente

- Confirmar no sistema novo (`app.*`) se as telas internas diferem do legado, sobretudo dashboard, Kanban e "Ver Análise". Se o usuário puder abrir, ler e substituir as linhas `doc`.
- Abrir o formulário de Solicitação de peças e a galeria de fotos para capturar campos exatos (hoje `parcial`).
- Abrir "Ver Análise" e o Kanban do mini-site para fixar colunas e métricas de tempo.
- Screenshots de referência já capturados em `replica/screens/` (dashboard, lista O.S., painel O.S., cadastro O.S., agenda, negociação). São apenas comparação de layout: **nunca** incluir no produto e não compartilhar fora do projeto.
- Validar com o usuário quais integrações fiscais/pagamento entram no MVP antes de `/replica-architect`.

## Size

Screens 42, flows 10, entities ~29. Hard parts: negociação com desconto/juros/parcelas, aprovação e custo oculto nos itens da O.S., checklist com fotos e impressão, agenda com SMS/e-mail e modelos, integrações fiscais e de pagamento. Size: **XL** (o primeiro slice recomendado é S04→S12→S19→S39, com agenda e checklist em seguida).
