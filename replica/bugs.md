# Bugs confirmados

Nenhum bug funcional do fluxo central permanece aberto após a rodada final de testes automatizados.

## Corrigidos nesta rodada

- **Ícone ausente:** o navegador registrava 404 em `/favicon.ico`. Criado `app/icon.svg` próprio; a suíte volta a exigir zero erros de console.
- **Senha na URL antes da hidratação:** um clique no botão de cadastro antes de o React hidratar disparava o submit nativo do formulário e jogava todos os campos, inclusive a senha, na query string. Os formulários de `/comecar` e `/entrar` agora usam `method="post"`, e os testes esperam a hidratação antes de interagir.
- **Seletores ambíguos e opções por índice nos testes:** `Buscar ordens` casava com o campo global e o da lista; `selectOption({ index: 1 })` dependia da ordem das opções. Os testes passaram a usar o placeholder específico e rótulos estáveis.

Nenhuma credencial do sistema original foi usada; os testes rodaram somente contra o clone em modo demo.

## Lacunas conhecidas (não são bugs do slice)

Os fluxos F04, F06, F07, F08 e F10 dependem de telas reservadas ou de provedores externos.
Eles estão descritos como manuais em `replica/test-plan.md` e não têm spec automatizada.
A validação real com Supabase, Stripe e Resend continua pendente de chaves próprias.
