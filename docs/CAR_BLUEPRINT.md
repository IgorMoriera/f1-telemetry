# Evolução do carro (desenho técnico interativo)

Aprovado em 2026-12-08 a partir de um esboço: desenho 2D (vista lateral e de cima), fundo preto, linhas brancas e
mudanças em cores. Rota do site: `#/rules/car`.

## O que a página faz

- Linha do tempo 2020 → 2028. Clicar num ano compara com o ano anterior; dá para escolher outro ano de comparação.
- "Sobrepor": o carro do ano de comparação aparece tracejado atrás do carro do ano escolhido.
- Pontos numerados em quatro cores (tamanho e massa, aerodinâmica, motor, rodas e pneus) só nos itens que mudaram.
- Cada item mostra antes, depois, explicação simples e a fonte (documento da FIA e artigo).
- "Modo curva / modo reta": DRS até 2025 (só a asa traseira), aerodinâmica ativa a partir de 2026.
- 2028: só as mudanças já aprovadas (Apêndice C7 do regulamento de 2027). 2030: o anúncio do V8, sem desenho.

## Regra de conteúdo

Nenhum valor sem fonte oficial. As fontes são o regulamento técnico de cada ano ou um comunicado da FIA quando o
regulamento não traz um número único (largura de 2026, efeito solo, largura dos pneus de 2026).

## Desenho

É um carro genérico, desenhado por nós, não o de nenhuma equipe. Seguem as regras: entre-eixos (2022 em diante),
largura, medidas de rodas e pneus e o recorte do assoalho de 2021. O restante é ilustrativo. Em 2020–2021 não havia
limite de entre-eixos; o desenho usa 3700 mm e diz isso na tela.

## Código

- `web/src/content/car/` — dados (`specs.ts`), fontes (`sources.ts`) e testes.
- `web/src/components/blueprint/` — o desenho em SVG, parametrizado.
- `web/src/pages/CarBlueprint.tsx` — a página.

## Documentos usados

Regulamentos técnicos 2020 (ed. 5), 2021 (ed. 10), 2022 (ed. 13), 2023 (ed. 7), 2024 (ed. 8), 2025 (ed. 3),
2026 Seção C (ed. 21), 2027 Seção C (ed. 4), e comunicados da FIA de 17/07/2019, 16/08/2022, 06/06/2024 e 20/11/2026.

## Como acrescentar um ano

1. Acrescentar o ano em `SEASONS`, a forma em `SHAPES` e as fontes em `sources.ts`.
2. Nos tópicos de `specs.ts`, só é preciso uma nova faixa onde algo mudar.
3. `npm test` falha se algum ano ficar sem valor ou sem fonte.

Quando sair o regulamento de 2028: tirar 2028 de `APPROVED_ONLY`, subir o limite de 2027 em `sourcesFor` e rever o
painel "What comes next" da página.

## Ideias para depois

- Camada avançada com os volumes permitidos para a carroceria (o regulamento de 2026 traz as coordenadas).
- Acrescentar 2030 ao desenho quando houver regulamento.
- Gráficos da evolução da massa, da potência elétrica e do fluxo de combustível.
