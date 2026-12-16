export interface ScreenRef {
  id: string;
  title: string;
  description: string;
  path: string;
  group: string;
  built: "yes" | "partial" | "no";
}

/** Rotas são ours: nenhuma URL, rótulo ou texto foi trazido do produto de referência. */
export const SCREENS: ScreenRef[] = [
  { id: "S01", title: "Começar", description: "Crie a oficina e inicie o teste sem cartão.", path: "/comecar", group: "Acesso", built: "yes" },
  { id: "S02", title: "Entrar", description: "Acesse a conta com e-mail e senha.", path: "/entrar", group: "Acesso", built: "yes" },
  { id: "S03", title: "Acesso legado", description: "A chave antiga não é necessária no produto novo.", path: "/acesso-legado", group: "Acesso", built: "no" },
  { id: "D01", title: "Visão geral", description: "O que está aberto, aguardando peças e pronto para entrega.", path: "/dashboard", group: "Operação", built: "yes" },
  { id: "S04", title: "Clientes", description: "Encontre e edite pessoas e empresas pelo nome, documento ou endereço.", path: "/clientes", group: "Cadastros", built: "yes" },
  { id: "S05", title: "Cliente", description: "Cadastre ou edite dados básicos, contatos e endereço, com campos por PF/PJ.", path: "/clientes/novo", group: "Cadastros", built: "yes" },
  { id: "S06", title: "Veículos", description: "Localize veículos pela placa, marca, modelo ou cliente.", path: "/veiculos", group: "Cadastros", built: "partial" },
  { id: "S07", title: "Novo veículo", description: "Vincule o veículo ao cliente e registre seus dados.", path: "/veiculos/novo", group: "Cadastros", built: "yes" },
  { id: "S08", title: "Leitura de placa", description: "Consulta de placa com provedor próprio — não incluída no primeiro corte.", path: "/leitura-de-placa", group: "Cadastros", built: "no" },
  { id: "S09", title: "Ordens de serviço", description: "Acompanhe os atendimentos da oficina.", path: "/ordens-de-servico", group: "Atendimento", built: "partial" },
  { id: "S10", title: "Nova ordem de serviço", description: "Abra um atendimento a partir de cliente e veículo já cadastrados.", path: "/ordens-de-servico/novo", group: "Atendimento", built: "yes" },
  { id: "S11", title: "Painel da ordem", description: "Veja o atendimento completo e suas ações.", path: "/ordens-de-servico/[id]", group: "Atendimento", built: "yes" },
  { id: "S12", title: "Itens e orçamento", description: "Monte os serviços e produtos, aprove itens e feche o valor.", path: "/ordens-de-servico/[id]/itens", group: "Atendimento", built: "yes" },
  { id: "S13", title: "Solicitações de peças", description: "Registre peças pedidas para a ordem.", path: "/ordens-de-servico/[id]/pecas", group: "Atendimento", built: "yes" },
  { id: "S14", title: "Checklists", description: "Modelos de inspeção aplicados ao atendimento.", path: "/ordens-de-servico/[id]/checklists", group: "Atendimento", built: "yes" },
  { id: "S15", title: "Fotos do atendimento", description: "Galeria de fotos com upload por URL assinada.", path: "/ordens-de-servico/[id]/fotos", group: "Atendimento", built: "partial" },
  { id: "S16", title: "Análise da ordem", description: "Tempo por etapa, responsável e localização.", path: "/ordens-de-servico/[id]/analise", group: "Atendimento", built: "partial" },
  { id: "S17", title: "Quadro de atendimentos", description: "Movimentação das ordens entre etapas.", path: "/kanban", group: "Operação", built: "partial" },
  { id: "S18", title: "Agenda e alertas", description: "Compromissos, lembretes e calendário.", path: "/agenda", group: "Operação", built: "partial" },
  { id: "S19", title: "Envio da ordem", description: "Compartilhamento por e-mail, WhatsApp ou link.", path: "/ordens-de-servico/[id]/envio", group: "Atendimento", built: "partial" },
  { id: "S20", title: "Serviços", description: "Catálogo de serviços e valores.", path: "/catalogo/servicos", group: "Catálogo", built: "yes" },
  { id: "S21", title: "Produtos", description: "Itens de estoque com preço e código.", path: "/catalogo/produtos", group: "Catálogo", built: "yes" },
  { id: "S22", title: "Estoque", description: "Saldo, entradas, baixas e produtos parados.", path: "/estoque", group: "Catálogo", built: "no" },
  { id: "S23", title: "Fornecedores", description: "Fornecedores e pedidos de compra.", path: "/fornecedores", group: "Catálogo", built: "no" },
  { id: "S24", title: "Contas", description: "Contas a pagar e a receber.", path: "/financeiro/contas", group: "Financeiro", built: "yes" },
  { id: "S25", title: "Caixa", description: "Abertura, movimentações e fechamento.", path: "/financeiro/caixa", group: "Financeiro", built: "no" },
  { id: "S26", title: "Balcão", description: "Vendas rápidas no ponto de venda.", path: "/financeiro/balcao", group: "Financeiro", built: "no" },
  { id: "S27", title: "DRE", description: "Receitas, custos e resultado por período.", path: "/relatorios/dre", group: "Relatórios", built: "no" },
  { id: "S28", title: "Relatórios", description: "Indicadores da oficina em um só lugar.", path: "/relatorios", group: "Relatórios", built: "yes" },
  { id: "S29", title: "Configurações", description: "Situações, localizações, setores e equipe.", path: "/configuracoes", group: "Configurações", built: "yes" },
  { id: "S30", title: "Contratos", description: "Envio de documento para assinatura.", path: "/contratos", group: "Configurações", built: "no" },
  { id: "S31", title: "Cautelas", description: "Retirada e devolução de ferramentas.", path: "/cautelas", group: "Operação", built: "no" },
  { id: "S32", title: "Relacionamento", description: "Pesquisa de satisfação e histórico de visitas.", path: "/relacionamento", group: "Relatórios", built: "no" },
  { id: "S33", title: "Site da oficina", description: "Presença pública — fora do primeiro corte.", path: "/site-da-oficina", group: "Marketing", built: "no" },
  { id: "S34", title: "Fiscal", description: "Documentos fiscais com integração própria.", path: "/fiscal", group: "Financeiro", built: "no" },
  { id: "S35", title: "Cobrança por link", description: "Recebimento por link e PIX com parceiro próprio.", path: "/cobranca", group: "Financeiro", built: "no" },
  { id: "S36", title: "Aplicativo", description: "Versão móvel prevista após a web.", path: "/app-mobile", group: "Plataforma", built: "no" },
  { id: "S37", title: "Nova proposta", description: "Orçamento simples enviado antes da ordem.", path: "/orcamentos/novo", group: "Propostas", built: "no" },
  { id: "S38", title: "Propostas", description: "Propostas simples e seu acompanhamento.", path: "/orcamentos", group: "Propostas", built: "no" },
  { id: "S39", title: "Pagamento da ordem", description: "Desconto, juros e parcelamento.", path: "/ordens-de-servico/[id]/pagamento", group: "Atendimento", built: "yes" },
  { id: "S40", title: "Modelos de mensagem", description: "Textos reutilizáveis para alertas e envios.", path: "/configuracoes/modelos-de-mensagem", group: "Configurações", built: "no" },
  { id: "S41", title: "Minha agenda", description: "Compromissos de um colaborador.", path: "/minha-agenda", group: "Operação", built: "no" },
  { id: "S42", title: "Relatório com fotos", description: "Impressão do checklist com evidências.", path: "/ordens-de-servico/[id]/impressao-checklist", group: "Atendimento", built: "no" },
  { id: "S43", title: "Editar ordem", description: "Altere os dados básicos de uma ordem já aberta.", path: "/ordens-de-servico/[id]/editar", group: "Atendimento", built: "yes" },
  { id: "S44", title: "Impressão da OS", description: "Modelo padrão em A4 com logo, cliente, veículo, itens e assinaturas.", path: "/ordens-de-servico/[id]/impressao", group: "Atendimento", built: "yes" },
];

export function matchScreen(slug: string[]): ScreenRef | undefined {
  const wanted = "/" + slug.join("/");
  return SCREENS.find((screen) => {
    const parts = screen.path.split("/").filter(Boolean);
    if (parts.length !== slug.length) return false;
    return parts.every((part, index) => part.startsWith("[") || part === slug[index]);
  }) ?? SCREENS.find((screen) => screen.path === wanted);
}

export function screenHref(screen: ScreenRef, id = "demo"): string {
  return screen.path.replace("[id]", id);
}
