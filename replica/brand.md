# Marca do produto — GaragemOS

Nome escolhido: **GaragemOS**. Substitui o nome provisório “Gestão de Oficina” em títulos,
cabeçalhos, landing e documentação de produto. O nome da oficina exibido para o cliente é
um dado do tenant (“Oficina Horizonte” no demo), não a marca do software.

## Angle

O ciclo central da oficina: receber o carro, abrir a ordem, orçar, aprovar, executar e
entregar. O produto é enxuto, em português e roda primeiro na web. Não há comercialização
nesta fase, então os checks formais abaixo são pendências — não impedem o trabalho local.

## 20 candidatos

| Estilo | Candidatos |
| --- | --- |
| Descritivo | Gestão de Bancada, Ordem Clara, Controle de Oficina, Oficina em Ordem, Bancada Online |
| Composto | BancadaPro, Mecanova, AutoGestão, OficinaZero, PlacaCerta |
| Inventado | Torquea, Corvix, Torqo, Mecanis, Vemto |
| Metáfora | Bancada, Pátio, Esteira, Farol, GaragemOS |
| Verbo | Ordenar, Registrar, Agendar, Entregar, Revisar |

## Cortes (5 finalistas)

| Nome | Por que passou | Risco |
| --- | --- | --- |
| Bancada | Curto, escreve-se ao ouvir uma vez, liga à mesa de trabalho | Termo comum; forte colisão semanticamente |
| Ordem Clara | Diz o objeto central (ordem de serviço) | Duas palavras, soa mais descrição do que marca |
| Mecanova | Composto inventado, soa a “mecânica nova” | Menos óbvio para quem não conhece |
| Pátio | Muito curto e memorável | Genérico em software e em comércio |
| Torquea | Verbo inventado a partir de torque | Menos descritivo; pode soar estranho em pt-BR |

**Escolha do usuário:** GaragemOS — combina a imagem da garagem com a sigla de “ordem de
serviço”. Mantém a raiz em português e se diferencia do nome da origem.

## Checks a executar antes de qualquer publicação

| Nome | INPI (marca) | Domínio .com.br | Domínio .app | Handle | Resultado |
| --- | --- | --- | --- | --- | --- |
| GaragemOS | a executar | a executar | a executar | a executar | não verificado nesta rodada |

Buscas rápidas online nesta máquina não retornaram resultados utilizáveis; não houve
afirmação de disponibilidade. Nada foi registrado, publicado ou comercializado.

## Varredura

Termos proibidos no produto (origem): `Oficina Integrada` e o domínio da origem.
`replica/recon.md` guarda referências históricas de pesquisa e fica fora do produto.
`Oficina Horizonte` é o tenant de demonstração, criado por nós.

Python não está instalado nesta máquina; a varredura foi feita com `grep` sobre `app/`,
`components/`, `lib/`, `e2e/` e `package.json`. Resultado: zero ocorrências de
`Oficina Integrada`, `oficinaintegrada.com.br`, cores ou logotipos da origem no produto.
Chaves antigas de `localStorage` (`gestao-oficina:...`) foram preservadas para não
descartar dados locais de quem já vinha usando o protótipo; não aparecem na interface.
