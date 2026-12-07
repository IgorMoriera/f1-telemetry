# F1 Telemetry Analytics — Plataforma de Análise de Dados da Fórmula 1

> **Documento de projeto (design) — versão 1.1 para revisão** (v1.1 = GitHub como fonte de dados, f1db, Rules Hub e camadas de IA)
> Data: 06/12/2026 · Nome final: **F1 Telemetry Analytics** (confirmado em 07/12/2026)
> Idiomas: este documento em português · **site em inglês** · **todo o código Python comentado em inglês**
> Estado: **implementado** (ver o quadro abaixo); este texto é o desenho original, mantido como referência.


> ### Atualização de 07/12/2026 — o que mudou entre o desenho e o código
> * **Nomes:** repositório `f1-telemetry`, pacote Python `f1lab`, dataset `Igor-Moreira/f1-lab-data`, site em `https://igormoriera.github.io/f1-telemetry/`.
> * **CLI real** (em vez de `plan / ingest / build-gold`): `f1lab base | pull | fia | sessions | telemetry | tracks | hot | validate | docs | manifest | publish`.
>   O estado é derivado das próprias tabelas (uma sessão já presente em `sessions/laps/{ano}` é pulada), então não há arquivo de plano.
> * **Sem camada *gold* em Parquet:** o Elo e o *Team Performance Index* são calculados no navegador (DuckDB-WASM + `web/src/lib`), com a SQL aberta no SQL Lab.
> * **Ainda não implementados:** Rules Hub (§9A) e camadas de IA (§9B); telemetria de 2018–2022 passou no teste de qualidade em 07/12/2026 (D17 ✅) e entra pela fonte `tracinginsights` (ver `pipeline/src/f1lab/sources/tracing.py`).
> * **Verificado na prática, e que muda premissas:** o OpenF1 só cobre 2023 em diante; f1db deixa `best_ms` vazio em todas as temporadas com Q1/Q2/Q3
>   (preenchido a partir de Q1–Q3); o site da FIA lista só o último evento na página do campeonato (os eventos vêm do *drop-down* da temporada).
> * **Decisões D1–D17:** todas confirmadas em 07/12/2026 (D1–D4 com as respostas abaixo; D5–D17 mantêm o padrão).

---

## Índice

0. [Resumo executivo](#0-resumo-executivo)
1. [O que verifiquei hoje (fatos, não suposições)](#1-o-que-verifiquei-hoje)
2. [Objetivos, escopo e fora de escopo](#2-objetivos-escopo-e-fora-de-escopo)
3. [Arquitetura](#3-arquitetura)
4. [Fontes de dados](#4-fontes-de-dados)
5. [Modelo de dados e layout dos Parquets](#5-modelo-de-dados-e-layout-dos-parquets)
6. [Pipeline Python (ETL + estatística)](#6-pipeline-python)
7. [Automação (GitHub Actions)](#7-automação-github-actions)
8. [Documentos oficiais da FIA](#8-documentos-oficiais-da-fia)
9. [Traçados das pistas](#9-traçados-das-pistas)
   - 9A. [Regulamentos da FIA (Rules Hub)](#9a-regulamentos-da-fia-rules-hub)
   - 9B. [IA: ler os documentos e responder perguntas](#9b-ia-ler-os-documentos-e-responder-perguntas)
10. [Catálogo de análises e métricas](#10-catálogo-de-análises-e-métricas)
11. [O site: páginas, UX educacional e design](#11-o-site)
12. [Stack do frontend](#12-stack-do-frontend)
13. [Qualidade, testes e observabilidade](#13-qualidade-testes-e-observabilidade)
14. [Aspectos legais e riscos](#14-aspectos-legais-e-riscos)
15. [Roadmap e plano de execução](#15-roadmap-e-plano-de-execução)
16. [O que preciso de você e decisões em aberto](#16-o-que-preciso-de-você)
17. [Apêndices (estrutura do repo, exemplos)](#17-apêndices)

---

## 0. Resumo executivo

**O que é.** Um site público e gratuito, em inglês, voltado a engenharia e ciência de dados, com três
pilares:

| Pilar | Inspiração | O que entrega |
|---|---|---|
| **Analysis Dashboard** | TracingInsights (o mais importante, como você pediu) | Comparar pilotos, analisar uma volta específica, telemetria, stints, pneus, estratégia, tempos de volta, deltas |
| **Season & Race Hub** | BigDataF1 (visual) | Campeonato atual na home, resultados, circuitos com traçado, equipes com logo, pilotos com bandeira, **relatórios da FIA ligados a cada corrida** |
| **Rules Hub** | TracingInsights (FIA Docs) + ideia sua | Todas as edições dos regulamentos da FIA, **o que mudou entre edições**, visão **Simple** e **Detailed**, busca e perguntas com IA, penalidade → artigo vigente |
| **History** | BigDataF1 + estatística | Estatísticas de 1950 até hoje: Elo, eras, confiabilidade, “e se” de pontuação, recordes |

**Arquitetura em uma frase.** Um ETL em Python roda no **GitHub Actions**, grava tudo em **Parquet no
Hugging Face**, e o site estático no **GitHub Pages** consulta esses Parquets **direto no navegador**
com **DuckDB-WASM** (SQL no browser). Não existe servidor para manter. Custo: **R$ 0**.

**As 9 descobertas que mudaram o desenho** (todas verificadas hoje, detalhes no §1; as de nº 7–9 vieram da revisão v1.1):

1. **O FastF1 deixou de ser gratuito.** Desde out/2026 a F1 exige login para a API de dados; o FastF1 ≥ 3.9.0
   exige uma conta **F1TV Access**, com token que expira em ~4 dias. Por isso a fonte principal passa a ser a
   **OpenF1** (gratuita, sem login, com laps/telemetria/posição de 2023 até hoje) + **Jolpica** (resultados desde 1950).
2. **Atualização v1.1 — seu F1TV provavelmente nem será necessário.** Os repositórios públicos do TracingInsights no GitHub têm voltas e telemetria de **2018 até hoje, sem login** (§4). O F1TV vira só último recurso, rodado uma vez, localmente, na sua
   máquina. **Não** coloco sua senha/token no GitHub Actions (token de 4 dias, risco de conta, termos do F1TV).
3. **Ler Parquet do Hugging Face no navegador funciona** — testei: CORS aberto, *range requests* (HTTP 206) e
   DuckDB-WASM consultando 20 MB em 1,2 s lendo só a coluna necessária.
4. **Parquet compacta ~50×:** telemetria de 1 piloto numa corrida = 9,5 MB em JSON → **189 KB** em Parquet.
   Uma corrida inteira (22 pilotos) ≈ 4 MB.
5. **Em 2026 não existe DRS** (aerodinâmica ativa substituiu): a coluna `drs` vem 100% nula. O esquema precisa
   aceitar isso desde o início. Também há valores-sentinela (`brake=104`, `throttle>100`) a limpar.
6. **A FIA publica os PDFs com nome e template regulares** (63 PDFs só em 2026), então dá para classificar e
   **extrair penalidades automaticamente** (piloto, fato, artigo, decisão). O `robots.txt` pede `Crawl-delay: 10 s`.

7. **Você estava certo: já existem dados prontos no GitHub.** `TracingInsights/2018 … 2026` (voltas + telemetria, repos MIT/Apache-2.0, publicados ~30 min após a sessão) e o **f1db** (CC BY 4.0, atualizado hoje às 21:45 UTC, 40+ tabelas com circuitos/layouts, cronologia de construtores e países). Ressalvas reais: cada ano pesa **15–21 GB** em JSON, o TracingInsights gera tudo *com* login F1TV e depende de uma pessoa.
8. **A FIA marca as mudanças dentro do próprio PDF do regulamento** (texto **rosa** = alterado vs. edição anterior; verde = comentários oficiais). Já há **221 PDFs** (2018–2027) e a Seção C de 2026 está na **edição 21**. Isso permite um changelog oficial e legível por máquina.
9. **IA é viável sem custo e sem servidor, em camadas:** busca semântica com citação (sem alucinação), LLM local opcional (WebGPU), chave própria do usuário (BYOK) e text-to-SQL (§9B). Mais ideias de alto valor no §9B.

**Escopo honesto de cobertura:**

| Dado | Período | Fonte | Custo |
|---|---|---|---|
| Resultados, classificação, pit stops (2011+), tempos de volta (1996+), campeonato | 1950 → hoje | Jolpica | grátis |
| Voltas, stints, pneus, clima, mensagens da direção de prova, ultrapassagens, **telemetria 3,7 Hz**, posição XY | **2023 → hoje** | OpenF1 | grátis |
| Mesmo nível de detalhe | 2018 → 2022 | **Repositórios públicos do TracingInsights** (sem login); F1TV só como último recurso | grátis |
| Documentos da FIA (decisões, infrações, classificações) | 2018 → hoje (verificar) | fia.com | grátis |
| **Regulamentos da FIA** (todas as edições datadas, com mudanças marcadas) | 2018 → 2027 | fia.com | grátis |

**Importante sobre a data:** hoje (06/12/2026) é o dia da corrida de Abu Dhabi, a última da temporada
(Antonelli líder com 442 pts no Jolpica; o BigDataF1 já exibe Mercedes como campeã de construtores com 736 pts). O site precisa de um **modo
entressafra** na home (campeões finais + contagem regressiva para 2027), não só “campeonato em andamento”.

**O que preciso de você** (checklist curta no §16): conta GitHub + repositório, conta Hugging Face + token
de escrita (só você deve criar/colar), decidir a política de logos (o **texto dos regulamentos** já está decidido: modo *excerpts*, D13). O login do F1TV deixa de ser necessário na prática.

---

## 1. O que verifiquei hoje

Tudo abaixo foi testado em 06/12/2026 com chamadas reais, não de memória.

| # | Item | Resultado | Implicação no projeto |
|---|---|---|---|
| 1 | **FastF1 v3.9.0** (release de 24/10/2026) | “Formula 1 Account Requirement”: exige **F1TV Access ou superior** porque a F1 passou a exigir autenticação em out/2026; token dura ~4 dias; credenciais por terminal, variáveis de ambiente ou CLI | Fora do pipeline automático. Só último recurso, local |
| 2 | **OpenF1** (`api.openf1.org/v1`) | Histórico **desde 2023 é grátis e sem autenticação**; tempo real é pago. Endpoints: `car_data` (~3,7 Hz), `location`, `laps`, `stints`, `pit`, `position`, `intervals`, `overtakes`, `race_control`, `weather`, `team_radio`, `session_result`, `starting_grid`, `championship_*` (beta), `meetings`, `sessions`, `drivers` | **Fonte principal** de sessões/telemetria |
| 3 | OpenF1 — cobertura 2026 | 131 sessões em 2026; GP do Catar (race): 1.135 voltas, 63 stints, 41 pit, 391 ultrapassagens, 131 mensagens de direção, 22 resultados — **dados completos** | Cobertura recente confiável |
| 4 | OpenF1 — limites | **HTTP 429 já na 9ª chamada em rajada** (sem limite documentado). Um `car_data` de 1 piloto/corrida = 31.434 linhas, 5,3 MB, ~4 s | Ingestão precisa de *throttle* + *retry/backoff* |
| 5 | OpenF1 — `circuit_info_url` | Aponta para a API do **MultiViewer** com curvas e perda de pit por circuito/ano | Fonte dos traçados e numeração de curvas |
| 6 | **Jolpica** (`api.jolpi.ca/ergast/f1`) | Sucessor do Ergast. Standings 2026 ok (rodada 23). Cobertura medida: resultados **1950**, classificação **1994**, voltas **1996**, pit stops **2011**. Limite **4 req/s e 500 req/h** sem token. **Dumps de banco em CSV** (liberados 14 dias após upload, uso não comercial) | Backfill histórico por dump; incremental por API |
| 7 | **FIA** (`fia.com/documents/...`) | Página da temporada 2026 acessível por HTTP normal: **63 PDFs** em `/system/files/decision-document/<ano>_<gp>_-_<titulo>.pdf`. `robots.txt`: `Crawl-delay: 10` | Scraping viável e previsível; respeitar 10 s |
| 8 | Template dos PDFs de decisão | Campos fixos: *No/Driver, Competitor, Time, Session, Fact, Infringement, Decision, Reason*; cabeçalho com *Document N, Date, Time* | Extração por regex confiável |
| 9 | **Hugging Face** | `resolve/` devolve **302 → CDN**, ambos com `Access-Control-Allow-Origin` e `Accept-Ranges: bytes`; teste de range retornou **206** | Navegador lê Parquet direto, sem proxy |
| 10 | Limites do HF | Armazenamento público “best-effort”; pedem uso responsável “além dos primeiros GB” | Orçamento de espaço no §5.4 |
| 11 | **DuckDB-WASM em origem externa** | Rodou em `example.com` (equivalente ao GitHub Pages): `GROUP BY` num Parquet remoto de 20 MB em **1,2 s**, init 0,4 s | A aposta central da arquitetura está validada |
| 12 | Tamanho real de telemetria | 1 piloto/corrida: JSON 9,5 MB → Parquet (delta+zstd) **189 KB** (car_data 93 KB + location 96 KB) | ~4 MB por corrida, ~50× menor |
| 13 | Qualidade dos dados 2026 | Timestamps com **formatos mistos** (com/sem fração de segundo); `drs` 100% `null`; `brake` ∈ {0,100,**104**}; ~1% `throttle>100`; `date_start` das voltas é “aproximado”; `starting_grid` veio **vazio** para a sessão de corrida (o grid vem do Jolpica) | Regras de limpeza obrigatórias (§6.2) |
| 14 | Traçados / bandeiras | `bacinger/f1-circuits` (GeoJSON, **MIT**, atualizado 11/2026); `lipis/flag-icons` (**MIT**) | Histórico de circuitos e bandeiras sem problema de licença |
| 15 | Calendário | OpenF1 marca o GP do Bahrein 2026 como `is_cancelled: true`; numeração de rodadas difere entre fontes | Rodada oficial vem do calendário Jolpica; tabela de *crosswalk* |
| 16 | Ambiente local | Python 3.13.3, Node 24, npm 11, git 2.45, DuckDB 1.1.3, PyArrow 25, pandas 2.2, pypdf 5.4. **Sem** `gh` e **sem** CLI do Hugging Face | Instalo na etapa de setup |
| 17 | Sites de referência | TracingInsights: dashboard (ano→evento→sessão→pilotos), modos *Essential/Expert*, delta, mapa de pista com 25 mini-setores, **página de FIA Docs**, chat que consulta dados com DuckDB no navegador. BigDataF1: barra lateral escura, circuitos, comparar pilotos/circuitos, *Teammate Path*, recordes, tendências | Referência direta de produto e de visual |
| 18 | **TracingInsights no GitHub** | Repos públicos `TracingInsights/2018 … 2026` (e espelhos em `TracingInsights-Archive`): por GP/sessão/piloto, `laptimes.json` e `{volta}_tel.json`; por sessão, `corners.json`, `rcm.json` (direção de prova), `weather.json`, `session_info.json`, `session_laptimes.json`. Licenças dos repos: MIT/Apache-2.0. **15–21 GB por ano** (2026: 5,4 GB). Estrutura conferida em 2019 (25 GPs) e 2026 | 2018–2022 **sem F1TV**; clone completo inviável → *sparse checkout* por evento |
| 19 | Como o TracingInsights gera os dados | `DATA_REFERENCE.md` deles: base **FastF1** (com login F1TV desde out/2026), mais Jolpica, OpenF1 e MultiViewer | Fonte de **backfill e verificação cruzada**; não a fonte principal de 2023+ |
| 20 | **f1db** | **CC BY 4.0**; release `v2026.23.0` de **hoje**; CSV de 4,4 MB com 40+ tabelas: resultados, grid, pit stops, standings, voltas rápidas, treinos, sprints, pilotos, circuitos e **layouts por período**, **cronologia de construtores**, países (alpha-2 e *demonym*). **Não** tem tempos volta a volta | Elimina curadoria manual de linhagem de equipes, layouts e países (§4) |
| 21 | `TracingInsights/RaceData` | **CC0**, 1950→hoje, com script que publica no Hugging Face; `TracingInsights-Archive/Stats` (MIT) traz tempos de volta Ergast | Espelho para validação |
| 22 | **Regulamentos da FIA** | Índice `fia.com/regulation/category/110`: **221 PDFs** (2018: 8 · 2019: 6 · 2020: 19 · 2021: 29 · 2022: 25 · 2023: 21 · 2024: 21 · 2025: 13 · 2026: 67 · 2027: 6). Nome padronizado `…_section_c_technical_-_iss_21_-_2026-10-19.pdf`. Seção C de 2026 tem **12 edições** (iss 09 em 17/10/2024 → iss 21 em 19/10/2026). **O regulamento de 2027 já está publicado** (B, C e F) | Histórico versionado completo e datado |
| 23 | **Mudanças marcadas no próprio PDF** | Capa da edição 21: preto = inalterado; **rosa = mudanças vs. edição anterior**; vermelho = governança; laranja = referência a outros documentos FIA; verde = comentário **não vinculante** da FIA. Medido: 254 págs, ~636 mil caracteres, extração em 2 s (PyMuPDF); 4.493 caracteres rosa em 21 artigos; 66 artigos com referência laranja | Changelog **oficial** e legível por máquina |
| 24 | Protótipo de diff | Diff ingênuo por texto reportou 342 artigos “modificados” (falso: leu o sumário e cabeçalhos). A abordagem por **cor** isolou 21 artigos reais. Há fragmentos de texto e artefatos de ligadura (`def i ned`) | Parser exige limpeza e testes (§9A) |
| 25 | PDFs da FIA no navegador | **Sem cabeçalho CORS** | Texto tem de ser extraído no CI; o navegador só consegue *abrir* o PDF (link `#page=N`) |
| 26 | IA no navegador *(guias secundários, não testei)* | WebGPU estável no Chrome/Edge desde a v113 e no Firefox (Windows/macOS) desde jan/2026; Transformers.js roda embeddings e LLM pequeno quantizado (WebGPU ou WASM). API Prompt (Gemini Nano) do Chrome: **fontes divergem** sobre maturidade | Busca semântica local é viável; LLM local só opcional (§9B) |

**Ainda não verificado** (vira tarefa de validação na implementação, ver §14): termos de uso do fia.com para
automação; termos do F1TV para uso automatizado; se `intervals` do OpenF1 está disponível no histórico;
sistema de coordenadas do MultiViewer vs. `location` do OpenF1; endpoint exato do dump do Jolpica; **termos da FIA para reproduzir o texto dos regulamentos** (a página de termos redirecionou e não foi lida); **direitos sobre os dados F1** dentro dos repositórios do TracingInsights (a licença MIT/Apache do repositório não resolve isso); formato dos regulamentos de 2018–2022 (se também têm marcação em cor); tamanho real dos modelos de embedding; maturidade da API Prompt do Chrome; licença de
cada logo de equipe.

---

## 2. Objetivos, escopo e fora de escopo

### 2.1 Objetivos (do seu pedido, traduzidos em requisitos)

| # | Requisito | Como atendemos |
|---|---|---|
| R1 | Usar API gratuita com dados da F1 | OpenF1 + Jolpica (+ FIA pública) |
| R2 | Comparar tempos entre pilotos e analisar **uma volta específica de um piloto** | Dashboard de telemetria alinhada por distância; clicar numa volta abre a telemetria |
| R3 | Métricas de avaliação das equipes | *Team Scorecard* + *Team Performance Index* transparente (§10.3) |
| R4 | Home com o campeonato atual | Classificações, progressão de pontos, última corrida, próxima corrida / entressafra |
| R5 | Cada corrida ligada aos **relatórios da FIA** (penalidades → documento oficial) | Painel “Official documents” por corrida + penalidades estruturadas com link ao PDF oficial |
| R6 | Foco em engenharia e ciência de dados, analytics presente | Estatística com incerteza (IC por bootstrap), modelos, SQL Lab no navegador |
| R7 | Código Python comentado em inglês; site em inglês | Regra de lint + i18n pronto para adicionar português depois |
| R8 | Logo de equipe e bandeira de país | Assets versionados + fallback (§14.2) |
| R9 | Dashboard interativo **com explicações** de cada gráfico | Cada gráfico tem painel “How to read / How to use / Method” — **obrigatório por teste de CI** (§11.4) |
| R10 | Seção com os **traçados das pistas** | Páginas de circuito (§9) |
| R11 | Seção **histórica** com várias estatísticas | §10.5 |
| R12 | Site no GitHub, dados em Parquet no Hugging Face | §3 |
| R13 | Rotina de atualização automática | §7 |
| R14 | Documentos de **regulamento** de forma iterativa: o que muda de uma edição para outra | §9A |
| R15 | Uma seção **Simple** e outra **Detailed** | §9A, §11 |
| R16 | IA para ler os documentos e responder perguntas (+ sugestões) | §9B |

### 2.2 Fora de escopo da v1 (para não inflar)

- Telemetria ao vivo / tempo real (OpenF1 cobra; a F1 exige login).
- Contas de usuário, comentários, ranking comunitário (TracingInsights tem; não é seu foco).
- IA generativa **obrigatória** ou paga: a IA entra em camadas opcionais e gratuitas (§9B); nada depende de servidor de IA nem de custo seu.
- Redistribuir PDFs da FIA, vídeos ou fotos oficiais.
- Monetização (também seria incompatível com os termos do Jolpica — §14).
- Versão em português (a estrutura i18n fica pronta; tradução depois).

---

## 3. Arquitetura

```
 ┌──────────────── FONTES ────────────────┐
 │ OpenF1 (2023+)   f1db+Jolpica 1950+    │
 │ fia.com (PDFs)   MultiViewer / GeoJSON │      (GitHub público, sem login)
 └───────┬────────────────┬───────────────┘      ┌─────────────────────────────┐
         │                │                      │ TracingInsights → 2018-22   │
         ▼                ▼                      └──────────────┬──────────────┘
 ┌───────────────────────────────────────────────────────────────┴───────────┐
 │  GITHUB ACTIONS  (cron + manual)           pacote Python `f1lab`        │
 │  plan → ingest → clean/align → metrics (gold) → validate → publish        │
 └───────────────────────────────┬───────────────────────────────────────────┘
                                 │  1 commit atômico (huggingface_hub)
                                 ▼
 ┌───────────────────────────────────────────────────────────────────────────┐
 │  HUGGING FACE DATASET  (Parquet, zstd, ordenado p/ pruning)               │
 │  manifest.json · dim/ · history/ · sessions/ · telemetry/ · fia/ · gold/  │
 └───────────────────────────────┬───────────────────────────────────────────┘
                                 │  HTTPS + CORS + Range (leitura direta)
                                 ▼
 ┌───────────────────────────────────────────────────────────────────────────┐
 │  SITE ESTÁTICO (GitHub Pages) — React + TypeScript                        │
 │  ├─ dados "quentes": hot/current.json (home, <200 KB, carrega em ms)      │
 │  └─ dados "frios": DuckDB-WASM faz SQL sobre os Parquets sob demanda      │
 └───────────────────────────────────────────────────────────────────────────┘
```

> **v1.1:** a caixa da direita deixou de ser “FastF1 + seu F1TV”: são os repositórios públicos do TracingInsights (§4). `fia.com` agora alimenta também o **Rules Hub** (regulamentos, §9A) e a camada de IA (§9B) lê o que o ETL gera.

**Por que assim (e não um backend):**

- Sem servidor = sem custo, sem manutenção, sem ponto único de falha.
- O Parquet é **o produto**: qualquer pessoa pode baixar o dataset no Hugging Face e analisar em Python/R.
- O navegador baixa **só as colunas e *row groups*** de que precisa (telemetria ordenada por piloto/volta
  permite ler uma volta sem baixar a sessão).
- O site **não precisa ser recompilado** a cada atualização de dados: `hot/current.json` é lido em runtime.

**Alternativas que descartei:**

| Alternativa | Por que não |
|---|---|
| Backend FastAPI + banco | Custo e manutenção; contradiz “site no GitHub” |
| JSON estático no repositório do site | 50× maior; estoura limites do Git/Pages |
| FastF1 no CI | Exige conta F1TV paga + token de 4 dias |
| Next.js/SSR | Sem servidor para renderizar; ganho de SEO pequeno para dashboards |

---

## 4. Fontes de dados

| Fonte | Papel | Acesso | Limites / termos | Risco | Plano B |
|---|---|---|---|---|---|
| **OpenF1** | Sessões, voltas, stints, pit, clima, direção de prova, ultrapassagens, telemetria, XY, `session_result`, `starting_grid` | REST JSON, sem chave | Rajada gera 429 (limite não documentado); projeto não oficial | A F1 fechou a API estática em out/2026; OpenF1 depende da mesma origem | **Nosso Parquet é o sistema de registro**; camada de *adapters* permite trocar a fonte |
| **Jolpica-F1** | Calendário oficial, resultados, classificação, campeonato, pit stops, voltas históricas | REST (compatível com Ergast) + dumps CSV | 4 req/s, 500 req/h; **não comercial**; limites “vão diminuir” | Projeto comunitário | Dump CSV; cache agressivo; Ergast CSV antigo |
| **f1db** | História 1950+ e dimensões (circuitos+layouts, cronologia de construtores, países) | Release `.zip` no GitHub (CSV/JSON/SQLite) | **CC BY 4.0** (atribuição); não comercial **não** é exigido | Mantenedor único | Jolpica / RaceData (CC0) |
| **TracingInsights (repos GitHub)** | Voltas e telemetria **2018–2022**; verificação cruzada de 2023+ | `raw.githubusercontent.com`/jsDelivr ou *sparse checkout* | Repos MIT/Apache-2.0; direitos sobre os dados F1 **não** resolvidos; 15–21 GB/ano | Depende de um mantenedor; ele usa F1TV para gerar | Pular 2018–2022 ou F1TV local |
| **fia.com** | PDFs de decisões/infrações/classificações **e regulamentos (edições datadas)** | HTML + PDF | `Crawl-delay: 10`; termos a verificar | Mudança de HTML | Falha “macia”: lista só o que achar; nunca quebra o pipeline |
| **MultiViewer** | Polilinha do traçado, curvas, perda de pit (2018+) | REST JSON | Não oficial (mesma que FastF1 usa) | Pode sumir | Pré-renderizado e **commitado** no site (sem dependência em runtime) |
| **bacinger/f1-circuits** | Traçados históricos (78 circuitos) | GeoJSON, **MIT** | — | Baixo | Derivar de `location` |
| **flag-icons** | Bandeiras SVG | npm, **MIT** | — | Baixo | — |
| **FastF1 + F1TV** *(último recurso)* | Só lacunas das fontes públicas | Python local, login | Token ~4 dias; termos do F1TV **não verificados** | Conta; manutenção | Pular 2018–2022 |

**Princípio: *adapters*.** Cada fonte vira um módulo que entrega o **esquema canônico** (§5). O resto do
pipeline e o site nunca sabem de onde veio (há uma coluna `source`). Se uma fonte cair ou mudar, troca-se só o adapter.

**Estratégia por camada (v1.1):**

| Camada | Fonte primária | Verificação cruzada / plano B |
|---|---|---|
| História e dimensões (1950→) | **f1db** | Jolpica; RaceData (CC0) |
| Tempos volta a volta (1996→) | Jolpica | `TracingInsights-Archive/Stats` (MIT) |
| Sessões e telemetria 2023→ | **OpenF1** | Repos TracingInsights (comparar volta a volta; é também um **teste de qualidade** publicado em `/data`) |
| Sessões e telemetria 2018–2022 | **Repos TracingInsights** | F1TV local (último recurso) |
| Documentos e regulamentos da FIA | fia.com | — |

**Como ler os repositórios do TracingInsights sem baixar 20 GB:** *partial clone* + *sparse checkout* por GP (`git clone --filter=blob:none --sparse`), processar e descartar; matriz de jobs por ano no Actions (disco do runner ~14 GB). Estimativa: ~560 sessões e ~90 GB lidos em 2018–2022. Boa prática: avisar os mantenedores, creditar, limitar a frequência (D16).

**Quem manda em quê (autoridade):**

| Entidade | Autoridade | Observação |
|---|---|---|
| Calendário e número da rodada | Jolpica | OpenF1 usa `meeting_key`; casamos por data + circuito (corridas canceladas existem) |
| Resultado oficial / pontos | Jolpica | OpenF1 `session_result` serve para conferência cruzada |
| Voltas, telemetria, clima | OpenF1 | — |
| Penalidades | FIA (PDF) | Cruza com `status` do Jolpica |
| Cor de equipe | OpenF1 (`team_colour`) com correções manuais | Ajuste de contraste (§11.5) |

---

## 5. Modelo de dados e layout dos Parquets

### 5.1 Chaves e convenções

- `session_id` = `{ano}-{rodada:02d}-{tipo}` onde tipo ∈ `FP1 FP2 FP3 SQ S Q R` (ex.: `2026-23-R`).
- `lap_id` = `{session_id}|{codigo_piloto}|{volta}`.
- **Tabela de *crosswalk*** (`dim/crosswalk_*.parquet`, gerada de YAML curado): liga `driverId` (Jolpica) ↔
  `driver_number`+`name_acronym` (OpenF1) por temporada; `circuitId` ↔ `circuit_key`; `meeting_key` ↔ rodada.
- Tempos em **milissegundos inteiros** (`*_ms`, int32) — nunca float de segundos.
- UTC sempre; fuso do circuito (`gmt_offset`) fica na dimensão.
- Esquemas são **código** (`f1lab/schemas.py`, PyArrow) e viram automaticamente o **dicionário de dados** do site.
- `schema_version` (semver) no `manifest.json`. O frontend recusa versão *major* desconhecida e mostra aviso.

### 5.2 Camadas

| Camada | Conteúdo | Onde vive |
|---|---|---|
| **bronze** | JSON/HTML/PDF crus | Só cache efêmero do Actions (não vai ao HF) |
| **silver** | Tabelas limpas e tipadas (fatos e dimensões) | HF |
| **gold** | Métricas pré-calculadas (scorecards, Elo, ritmo) | HF |
| **hot** | JSONs pequenos para a home e buscas | HF (`hot/`) + cópia de build no site |

### 5.3 Árvore no Hugging Face (`<usuario>/f1-lab-data`)

```
manifest.json                      # versão do esquema, última atualização, lista de arquivos (bytes, linhas, sha256)
hot/
  current.json                     # standings, última corrida, próxima corrida/entressafra, status do update
  search-index.json                # pilotos, equipes, circuitos, corridas (busca global)
dim/
  drivers.parquet  teams.parquet  team_lineage.parquet  circuits.parquet
  countries.parquet  calendar.parquet  crosswalk_*.parquet
history/                           # f1db + Jolpica (voltas), 1950+
  results.parquet  qualifying.parquet  sprint.parquet  pitstops.parquet
  lap_times.parquet                # 1996+ (~600 mil linhas) → particionado por década se passar de ~60 MB
  standings_drivers.parquet  standings_constructors.parquet  status.parquet
sessions/                          # OpenF1 (2023+) e TracingInsights (2018-22): 1 arquivo por ano e tabela
  laps/2026.parquet  stints/2026.parquet  pit/2026.parquet  weather/2026.parquet
  race_control/2026.parquet  overtakes/2026.parquet  results/2026.parquet  grid/2026.parquet
telemetry/                         # 1 arquivo por SESSÃO, alinhado por distância
  2026/23_abu-dhabi/R.parquet  ...  Q.parquet  FP1.parquet ...
fia/
  documents.parquet  penalties.parquet
gold/
  team_scorecard_race.parquet  team_scorecard_season.parquet  driver_pace.parquet
  elo_drivers.parquet  elo_teams.parquet  era_stats.parquet  circuit_stats.parquet
tracks/                            # (também espelhado em web/public/tracks)
regs/                              # regulamentos FIA versionados (§9A)
  issues.parquet  articles/{year}.parquet  texts.parquet  changes.parquet  key_params.parquet
ai/                                # camada de IA (§9B)
  embeddings/{year}.parquet  qa_gold.parquet  summaries.parquet
```

### 5.4 Tabelas principais (grão e colunas-chave)

| Tabela | Grão (1 linha =) | Colunas principais |
|---|---|---|
| `dim/calendar` | sessão | `session_id, year, round, session_type, start_utc, end_utc, circuit_id, openf1_session_key, is_cancelled` |
| `dim/drivers` | piloto | `driver_id, code, number, given_name, family_name, dob, country_iso2` |
| `dim/teams` | equipe-temporada | `team_id, lineage_id, name, color_hex, country_iso2, logo_key` |
| `sessions/laps` | volta de piloto | `lap_id, session_id, driver_code, team_id, lap, lap_ms, s1_ms, s2_ms, s3_ms, i1_kph, i2_kph, st_kph, is_pit_out, is_pit_in, stint, compound, tyre_age, track_status, position, gap_ahead_ms, is_clean_air, is_valid, deleted_by_stewards, quality_flags` |
| `sessions/stints` | stint | `session_id, driver_code, stint, lap_start, lap_end, compound, tyre_age_start` |
| `sessions/pit` | parada | `session_id, driver_code, lap, lane_ms, stationary_ms?` |
| `telemetry/*` | amostra a cada 10 m de uma volta | `lap_id, d_m (int), t_ms, speed_kph, rpm, gear, throttle, brake, x, y, z, aero_mode?` |
| `fia/documents` | PDF | `doc_id, year, round, event, doc_no, title, category, published_utc, url, sha256, pages, session, driver_no, team` |
| `fia/penalties` | penalidade | `doc_id, driver_id, team_id, session, incident_time, fact, article, regs_issue_id, decision, penalty_type, penalty_value, penalty_unit` |
| `gold/team_scorecard_*` | equipe × corrida/temporada | métricas brutas + *z-scores* + IC (§10.3) |
| `regs/issues` | edição de uma seção | `issue_id, year, section, issue_no, published_utc, wmsc_date, url, sha256, pages` |
| `regs/articles` | artigo numa edição | `issue_id, article_id, parent_id, title, text_hash, page, official_change, topic` |
| `regs/texts` | texto único (deduplicado) | `text_hash, text` |
| `regs/changes` | artigo entre 2 edições | `from_issue, to_issue, article_id, kind (added/modified/removed/moved), official_mark, diff_json, topic, simple_summary, summary_source, reviewed` |
| `ai/embeddings` | texto único | `text_hash, model, vec (float16[384])` |

### 5.5 Como escrevemos o Parquet (decisões que fazem a diferença)

Medido: **delta + zstd = 93 KB** contra 206 KB com dicionário padrão para os mesmos dados.

- `compression="zstd"` (nível alto), **tipos estreitos** (`int16`, `uint8`, `bool`), codificação **DELTA_BINARY_PACKED** para inteiros em série.
- **Ordenação** pensada na consulta: telemetria por `(driver, lap, d_m)`; voltas por `(session_id, driver, lap)`.
  Estatísticas min/max por *row group* viram **pruning** — o navegador lê só o piloto/volta pedidos.
- *Row groups* pequenos na telemetria (~1 piloto ≈ 10–30 mil linhas) e grandes nas tabelas históricas.
- Arquivos de telemetria **imutáveis** (um por sessão): reduz histórico no HF e permite cache HTTP eterno.

### 5.6 Orçamento de armazenamento (estimativa — será medido no primeiro backfill)

| Item | Estimativa |
|---|---|
| Telemetria alinhada por distância, **1 fim de semana** (FP1-3, Q, R, + sprint quando houver) | ~9–13 MB |
| Telemetria, **1 temporada** (~24 fins de semana) | ~250–300 MB |
| Telemetria 2023–2026 | ~1,0–1,2 GB |
| + 2018–2022 (via TracingInsights, sem login) | + ~1,2–1,5 GB |
| Tabelas silver + gold + history | < 300 MB |
| Regulamentos (221 PDFs; texto deduplicado por *hash* + embeddings) | estimativa: algumas dezenas de MB (a medir) |
| **Total** | **~1,3 GB (sem 2018–22) a ~2,8 GB (com)** |

Controles: (a) **não** guardar a série temporal crua por padrão (+4 MB/corrida; reconstruível), flag opcional;
(b) em treinos livres guardar só voltas rápidas; (c) *squash* do histórico git do dataset 1×/ano
(`HfApi.super_squash_history`) para não acumular versões antigas; (d) alerta no CI se o repo passar de um limite.

---

## 6. Pipeline Python

### 6.1 Pacote `f1lab` (comentários e docstrings em **inglês**, tipado)

```
pipeline/
  pyproject.toml           # uv + ruff + pytest + typer; Python >= 3.11
  src/f1lab/
    config.py              # pydantic settings (repo ids, paths, rate limits)
    schemas.py             # PyArrow schemas = single source of truth
    http.py                # httpx client: retry/backoff (tenacity), per-host throttle, conditional GET (ETag)
    state.py               # ingest log (session -> status, hash, ingested_at) -> resumable + idempotent
    store.py               # Parquet writer (sorting, row groups, encodings) + manifest builder
    hf_sync.py             # atomic commit to Hugging Face; download for incremental runs
    sources/
      openf1.py  jolpica.py  fia.py  tracks.py  f1db.py  tracinginsights.py  fia_regs.py  fastf1_local.py (last resort)
    transform/
      clean.py             # parsing + sentinel handling + validity flags
      laps.py              # lap table, clean-air, stints, track status
      telemetry.py         # integrate distance, normalise, resample to 10 m, corners, mini-sectors
      crosswalk.py         # id mapping across sources
    metrics/
      pace.py  degradation.py  team_scorecard.py  elo.py  eras.py  circuit_stats.py  championship_sim.py
    fia/
      classify.py  parse_pdf.py  penalties.py
    regs/
      sync.py  parse.py (colour-aware)  diff.py  topics.py  key_params.py  link_penalties.py
    ai/
      chunk.py  embed.py  summarize.py (optional, needs a key)  eval_retrieval.py
    cli.py                 # `f1lab plan | ingest | build-gold | validate | publish | build-hot | backfill`
  tests/                   # fixtures = small real samples saved from the APIs
  data_contracts/          # YAML: crosswalks, team lineage, logo map, penalty regexes
```

### 6.2 Regras de limpeza (já motivadas por defeitos reais que encontrei)

| Problema observado | Regra |
|---|---|
| Timestamps com e sem fração de segundo | Parser ISO-8601 explícito (`format="ISO8601"`), nunca inferência |
| `drs` 100% nulo em 2026 | Coluna anulável; **não** derivar nada de DRS depois de 2025; campo `aero_mode` reservado para o equivalente de 2026 |
| `brake` com 104; `throttle` > 100 (~1%) | `brake`: 100→1, 0→0, resto→nulo; `throttle`: clip 0–100 e `quality_flags` |
| Amostras antes/depois da sessão (carro parado, grid) | Telemetria só dentro das janelas de volta |
| `date_start` de volta “aproximado” | Janela da volta = `[date_start, date_start+lap_ms]`, com tolerância e checagem de continuidade |
| Voltas deletadas pelos comissários | `deleted_by_stewards` a partir do documento “deleted lap times” da FIA (§8) |
| Corrida cancelada / numeração diferente | Calendário do Jolpica manda; *crosswalk* por data+circuito |

### 6.3 Telemetria alinhada por distância (o algoritmo central)

1. Janela de cada volta → recorta `car_data` e `location` do piloto.
2. **Distância** = integral de `speed` no tempo (km/h→m/s) — mesma ideia que o FastF1 usa.
3. **Normalização:** como a integral acumula erro, escalamos cada volta para o **comprimento de referência** da
   pista (mediana das voltas limpas da sessão). Assim 2 pilotos passam nas mesmas posições de distância.
4. **Reamostragem linear a cada 10 m** (`d_m` inteiro) de todos os canais, inclusive `x,y,z`.
5. **Delta de tempo:** `Δt(d) = t_B(d) − t_A(d)` com a volta A como referência; sobe onde B perde tempo.
6. **Mini-setores:** 25 trechos de igual distância; o mais rápido de cada um colore o mapa da pista.
7. **Curvas:** posições do MultiViewer projetadas no caminho de referência → distância de cada curva
   (rótulos T1, T2…, ponto de frenagem, velocidade mínima, saída). Se o sistema de coordenadas não casar com
   `location`, usamos detecção por curvatura (plano B já previsto).

**Limite honesto (vai para o painel “Method” do gráfico):** a telemetria é ~3,7 Hz; a 300 km/h isso são ~22 m
entre amostras. A grade de 10 m é interpolação suave, **não** resolução nova. O delta tem incerteza típica de
alguns centésimos de segundo; o site mostra isso.

### 6.4 Estatística do pipeline

- **Correção de combustível/pneu:** em vez de uma constante fixa (ex.: 0,03 s/kg), estimamos por temporada/circuito
  um modelo `lap_ms ~ stint(piloto) + β·voltas_restantes + g_composto(idade_pneu)` (regressão robusta/mista);
  constante de config só como *fallback*.
- **Degradação:** inclinação por stint (Theil–Sen) após correção, por composto, com **IC por bootstrap**.
- **Ar limpo:** `gap_ahead_ms > 2000`. Preferir `intervals` (verificar no histórico); senão derivar dos
  `date_start` das voltas (diferença para o carro à frente na mesma volta).
- **Outliers:** MAD/IQR + regra 107% + exclusão de voltas de saída/entrada de pit, bandeira, SC/VSC.
- **Reprodutibilidade:** semente fixa em todo bootstrap/Monte Carlo; `gold` guarda `method_version`.

---

## 7. Automação (GitHub Actions)

Repositório **público** (Actions e Pages são gratuitos para repositórios públicos).

| Workflow | Gatilho | O que faz |
|---|---|---|
| `ci.yml` | PR / push | ruff, mypy leve, pytest; no web: tsc, eslint, vitest, build, Playwright de fumaça |
| `data-update.yml` | `cron` + manual | Atualização incremental (abaixo) |
| `site-deploy.yml` | push em `web/**` | Build e deploy no GitHub Pages |
| `backfill.yml` | manual, com entradas (fonte, anos) | Carga histórica **retomável**, 1 job por ano (limite de 6 h/job) |
| `keepalive.yml` | mensal | Atividade mínima no repositório (§14, risco R6) |

### 7.1 `data-update.yml` — agenda inteligente

```
cron A:  0 */3 * * 5,6,0,1    # a cada 3 h de sexta a segunda (fins de semana de GP)
cron B:  0 6 * * *            # diário 06:00 UTC (correções, standings, FIA docs)
workflow_dispatch: inputs year, round, session, force
concurrency: group=data-update, cancel-in-progress=false
```

1. `f1lab plan` — lê o calendário no HF e decide **o que falta**: sessões terminadas há > 45 min sem registro no
   *ingest log*; reprocessamento de correção em **+24 h e +72 h**; checagem de novos PDFs da FIA e de **novas edições de regulamento** (1×/dia basta). Se nada a fazer, termina em segundos.
2. `f1lab ingest` — baixa só o necessário (OpenF1 com throttle; f1db; Jolpica; documentos e regulamentos da FIA a 1 req/10 s).
3. `f1lab build-gold` — recalcula métricas afetadas.
4. `f1lab validate` — **portão de qualidade**: esquema, chaves únicas, contagens plausíveis (voltas não encolhem
   vs. versão anterior), faixas físicas (velocidade 0–380, marcha 0–8), cobertura mínima de pilotos. Falhou → **nada é publicado**.
5. `f1lab publish` — **um único commit atômico** no Hugging Face; depois `hot/current.json`.
6. Falha → abre/atualiza uma *issue* automática com o log; o site mostra “Last updated” e um aviso se estiver atrasado.

**Segredos necessários:** apenas `HF_TOKEN` (token *fine-grained*, escrita só no dataset do projeto). Nenhuma
credencial de F1TV no GitHub.

### 7.2 Backfill

| Etapa | Fonte | Como | Tempo estimado |
|---|---|---|---|
| H1 — história 1950+ | **f1db** (CSV, 4,4 MB) + Jolpica para tempos volta a volta | Download do release; Jolpica por dump ou lotes retomáveis | minutos–horas |
| H2 — 2023→hoje | OpenF1 | ~480 sessões × ~22 pilotos × 2 endpoints (~4 s cada), 3 em paralelo, 1 job por ano | ~8–12 h de relógio, sem supervisão |
| H3 — 2018–2022 | **TracingInsights** (repos públicos) | *Sparse checkout* por GP no Actions (matriz por ano), JSON → esquema canônico; `source='tracinginsights'` | ~560 sessões, ~90 GB lidos; dezenas de horas de relógio em paralelo; **sem login** |
| H4 — FIA | fia.com | Páginas de temporada + só os PDFs de decisão (~2,3 mil, estimativa) a 1 req/10 s | ~6–7 h no total |
| H5 — Regulamentos | fia.com | 221 PDFs a 1 req/10 s + parse + diff | ~40 min de download + processamento |

---

## 8. Documentos oficiais da FIA

**Objetivo:** cada corrida mostra seus documentos oficiais; qualquer penalidade leva ao PDF original.

### 8.1 Coleta

- Descobrir a página de cada temporada a partir do índice
  `fia.com/documents/championships/fia-formula-one-world-championship-14` (o id muda por ano: 2026 = `season-2026-2072`).
- Extrair os links `/system/files/decision-document/<ano>_<gp>_-_<titulo>.pdf`.
- **Respeitar `Crawl-delay: 10`**, `User-Agent` identificado, *conditional GET*; baixar PDF só dos documentos **novos**.
- **Não re-hospedamos PDFs.** Guardamos metadados + `sha256` e **linkamos para fia.com**.
- Já existe `TracingInsights/DDocs` (espelho dos PDFs, com pasta `fia_rag`), mas **sem licença** → não reutilizamos o conteúdo; serve só de referência de produto.

### 8.2 Classificação e extração

| Categoria | Padrão no título | Extração |
|---|---|---|
| Penalty / Decision | `decision`, `infringement`, `offence` | Campos estruturados (abaixo) |
| Summons | `summons` | Piloto(s), motivo |
| Classification | `final race classification`, `provisional` | Tabela de posições |
| Championship points | `championship points` | Pontos |
| Deleted laps | `deleted lap times` | Lista de voltas deletadas → `laps.deleted_by_stewards` |
| Technical / Scrutineering | `scrutineering`, `technical` | Só metadados |
| Race Director | `event notes`, `director` | Só metadados |
| Other | — | Só metadados |

**Campos extraídos dos PDFs de decisão** (template regular verificado): documento nº, data/hora, piloto/carro,
equipe, sessão, hora do incidente, *Fact*, *Infringement* (artigo, ex. `B1.8.6`), *Decision*.
`Decision` vira `penalty_type` ∈ {`time`, `drive_through`, `stop_go`, `grid_drop`, `reprimand`, `fine`,
`disqualification`, `licence_points`, `none`} + valor/unidade por regex. Falha de parsing → o documento continua
listado (categoria + link), só sem campos estruturados. **Não** copiamos o texto integral de “Reason”.

### 8.3 No site

- **Race page:** painel *Official documents* com filtros (Penalties / Classification / Technical / Other), hora, nº do
  documento e botão **“Open official PDF ↗”**.
- **Tabela de resultados:** ícone ⚠ ao lado de quem recebeu penalidade (tooltip com decisão e link).
- **Gráficos:** marcação do incidente no *race trace* e no gráfico de posições.
- **`/fia`:** arquivo pesquisável por temporada, evento, tipo, piloto, equipe, artigo.
- **Artigo citado → regulamento:** o artigo da infração (ex. `B1.8.6`) vira link para o texto **em vigor na data da decisão** (§9A).
- **Analytics de penalidades:** por temporada/equipe/piloto/artigo, tipo e segundos concedidos, **custo da penalidade
  em posições** (final vs. como seria sem penalidade), tendência ao longo dos anos. (Descritivo; não afirmamos “consistência” de decisões.)

---

## 9. Traçados das pistas

**Pipeline de geometria** (executado no ETL; resultado **commitado** em `web/public/tracks/*.json` para o site
não depender de terceiros):

1. **2018+**: polilinha e curvas do **MultiViewer** (via `circuit_info_url` do OpenF1). **Histórico**: GeoJSON do
   `bacinger/f1-circuits` (MIT). **Plano B**: volta mais rápida do `location`.
2. Normalizar (rotação, escala, *viewBox*), simplificar (Douglas–Peucker) → caminho SVG compacto.
3. Anexar: numeração/letra das curvas, 3 setores + 25 mini-setores, **zonas de DRS** (até 2025, derivadas do canal
   `drs`), linha de largada, **perfil de elevação** (`z` suavizado), versão do traçado por ano.

**Páginas `/circuits` e `/circuits/{id}`**

- Galeria filtrável (país, permanente/urbano, no calendário/histórico) — cartões como o BigDataF1.
- **Mapa interativo:** curvas numeradas (hover = ângulo, velocidade mínima típica), setores, DRS, elevação, **mapa de
  velocidade** (gradiente na pista com a volta mais rápida), sobreposição de **2 pilotos** (quem domina cada mini-setor).
- **Ficha:** comprimento, nº de curvas, 1º GP, nº de corridas, recorde de volta, vencedores, **% pole→vitória**,
  posições ganhas (grid→chegada), paradas médias, taxa de safety car (2023+), perda de pit.
- **Comparar circuitos:** sobreposição na mesma escala + radar de características.

**Ponto de atenção:** mudanças de layout ao longo dos anos exigem curadoria manual (`data_contracts/circuit_layouts.yaml`).
Na v1 cobrimos os circuitos da era atual com layout correto e os históricos com a versão mais representativa.

---

## 9A. Regulamentos da FIA (Rules Hub)

**Pergunta que a seção responde:** *“o que mudou de uma edição do regulamento para a outra, quando, e o que isso significa — em linguagem simples ou em detalhe técnico?”*

### 9A.1 Por que é viável (verificado, ver §1 linhas 22–25)

- A FIA publica **cada edição datada** de cada seção (A Geral · B Esportivo · C Técnico · D Financeiro equipes · E Financeiro fabricantes de PU · F Operacional), 2018→2027.
- Cada PDF traz **a convenção de cores oficial**: *rosa = mudou nesta edição*, *verde = comentário/explicação não vinculante da FIA*, *laranja = referência a outro documento FIA*, *vermelho = governança*. É um changelog oficial legível por máquina.
- Os PDFs não têm CORS → o navegador não os lê; **todo o processamento é no ETL** e o site abre o PDF original em `#page=N`.

### 9A.2 Pipeline `f1lab regs`

1. **sync** — lê o índice `fia.com/regulation/category/110` (respeitando `Crawl-delay: 10`), detecta PDFs novos pelo nome (`ano · seção · edição · data`), baixa só os novos, guarda `sha256`.
2. **parse (consciente de cor)** — PyMuPDF em modo `dict` (texto + cor + fonte + página); ignora capa, sumário, cabeçalhos e rodapés; segmenta por identificador de artigo (`C5.2.8`, `B1.8.6`, apêndices); tabelas e figuras viram **referências** (“Table C3.1 changed”), não texto.
3. **normalizar** — juntar fragmentos de *spans*, corrigir ligaduras/espaços (`def i ned` → `defined`), hifenização e espaços invisíveis.
4. **três camadas de mudança**
   - *oficial*: texto rosa (adições e alterações);
   - *computada*: diff **por palavra** do mesmo artigo entre edições consecutivas (única forma de pegar **remoções**, que não aparecem em rosa);
   - *conferência*: as duas devem concordar; divergência vira alerta de qualidade.
5. **renumeração** — artigos que mudaram de id são casados por similaridade (≥ 0,8) → `kind = moved`.
6. **tópicos** — classificação por área (aero, *power unit*/ERS, combustível, peso, segurança, pneus, procedimentos de corrida, penalidades, financeiro…) com palavras-chave + embeddings.
7. **versão em vigor** — função `regs_in_force(artigo, data)` (data da edição/aprovação do WMSC; “applies from” quando o texto trouxer).
8. **publicar** — tabelas `regs/*` (§5.4) com **texto deduplicado por hash** (artigos inalterados não se repetem a cada edição).

### 9A.3 Duas camadas de leitura: **Simple** e **Detailed**

| | **Simple** | **Detailed** |
|---|---|---|
| Para quem | Fã curioso, jornalista, estudante | Engenheiro, analista, quem lê regra de verdade |
| Unidade | **Uma mudança** = uma ideia | Artigo e subartigo |
| Conteúdo | 1–3 frases em inglês simples + “why it matters” + ícone de impacto (carro · motor · corrida · finanças) | Texto regulamentar com **diff palavra a palavra**, marcação oficial (rosa), comentários da FIA (verde), referências (laranja), página do PDF |
| De onde vem o texto | 1º comentários verdes da FIA → 2º explicações **curadas e revisadas** → 3º rascunho de IA **rotulado** “AI draft” | Direto do PDF |
| Navegação | Feed “What changed” por edição, filtros por área, RSS | Árvore de artigos, histórico por artigo, comparar duas edições, link para o PDF oficial |

Um **seletor global Simple | Detailed** fica no topo de `/rules` e na página de artigo (persistido e na URL); cada item do Simple tem “See details ▸”.

### 9A.4 Telas e recursos

- **`/rules` — “What changed”:** feed por edição com filtros (seção, área, temporada), busca e ordenação por impacto.
- **`/rules/{ano}/{seção}/{artigo}` — *Time Machine*:** linha do tempo das edições em que o artigo mudou, diff lado a lado, “in force from…”, link ao PDF. É um *git blame* do regulamento.
- **`/rules/compare`:** duas edições **ou** duas temporadas (ex.: 2022 × 2026) + tabela de **parâmetros-chave** (peso mínimo, dimensões, potência elétrica do PU, combustível, teto de custos…), curada em `key_params.yaml` e **verificada a cada edição** (alerta se o artigo-fonte mudar).
- **Penalidade → artigo vigente:** nos PDFs de decisão o artigo vem citado (ex.: `B1.8.6`). O site o liga ao texto **em vigor na data da decisão**, mostra a explicação Simple e o **histórico de punições por esse artigo** (tipo e segundos concedidos por temporada).
- **Marcos regulatórios nos gráficos:** linhas verticais (data da edição/WMSC) nas séries de ritmo e nos scorecards.
- **Feed RSS/Atom** de novas edições e mudanças por área.

### 9A.5 Qualidade e limites (honestos)

- Caso-ouro de teste: Seção C de 2026, edição 19 → 21 (254 págs). Meta: **≥ 95%** dos artigos marcados em rosa coincidem com o diff computado.
- Remoções só aparecem no diff computado; tabelas e figuras só como referência.
- **Não verificado:** se as edições de 2018–2022 têm a mesma marcação em cor; onde não tiverem, vale só o diff computado e o rótulo “no official markup”.
- Resumos Simple de IA **nunca** vão ao ar sem o rótulo e sem link para o texto original.

---

## 9B. IA: ler os documentos e responder perguntas

**Resposta curta à sua pergunta:** sim, dá para usar um modelo simples — **mas o desenho que recomendo não começa por um chatbot.** Começa por **busca semântica com citação** (sem geração, portanto sem alucinação), e deixa a IA generativa como camada opcional. Tudo continua **sem servidor e sem custo para você**.

### 9B.1 Camadas (cada uma funciona sozinha)

| Tier | O que é | Roda onde | Custo | Qualidade / risco |
|---|---|---|---|---|
| **0** | Busca por palavra-chave, filtros, abrir artigo por id | Navegador (DuckDB) | 0 | Exata |
| **1** ✅ *recomendado no lançamento* | **“Ask the rulebook”:** a pergunta vira vetor no navegador (modelo de embedding pequeno via Transformers.js, WebGPU ou WASM); busca por similaridade nos vetores pré-calculados no CI; devolve **os trechos exatos**, artigo, edição, data e link `#page=N`. A “resposta” é montada **por extração**, sem gerar texto | Navegador | 0 | Sem alucinação; limita-se a achar e citar |
| **2** *opcional* | **LLM local** (modelo pequeno quantizado, ex.: classe Qwen2.5-0.5B, via WebGPU) que **resume só os trechos recuperados**. Se o Chrome tiver a API Prompt (Gemini Nano), usa-a por detecção de recurso | Navegador do usuário (baixa algumas centenas de MB, só se ele aceitar) | 0 | Modelo pequeno erra; sempre mostra as fontes e o aviso |
| **3** *opcional* | **BYOK:** o usuário cola a **própria chave** de um provedor; fica só no navegador; melhor qualidade; também habilita **text-to-SQL** nos dados | Navegador → provedor | do usuário | Boa; nós nunca vemos a chave |
| **4** *opcional* | **Resumos em tempo de build:** o CI (ou eu, durante a execução, para os artigos-chave) gera rascunhos “Simple”; ficam em `regs/changes.simple_summary` com `summary_source` e `reviewed` | CI / sessão de desenvolvimento | pequeno | Rotulado “AI draft” até você revisar |

**Limites que valem para qualquer tier:** resposta **sem citação não existe**; abaixo de um limiar de similaridade o sistema diz “not found in the regulations”; rótulo fixo “Unofficial; not legal advice”; os trechos citados ficam visíveis para conferência.

### 9B.2 Que perguntas ele responde (e por qual caminho)

| Exemplo de pergunta | Caminho |
|---|---|
| “What changed about fuel rules between October 2025 and October 2026?” | Rules Hub (`regs/changes`, filtro por tópico) |
| “What is the usual penalty for leaving the track and gaining an advantage?” | Artigo `B1.8.6` + histórico real em `fia/penalties` |
| “Show every 5-second penalty for track limits in 2025.” | **Text-to-SQL** (Tier 3) ou consulta salva no SQL Lab |
| “Is this incident similar to earlier ones? What did the stewards decide?” | Busca por incidentes parecidos (embeddings de *Fact/Infringement*) |
| “What does ‘undercut’ mean?” | Glossário |

Um **roteador por regras + similaridade** (sem LLM) escolhe o caminho: *rulebook*, *decisions*, *data/SQL* ou *glossary*.

### 9B.3 Ideias além do que você pediu (minhas sugestões, por valor × esforço)

| # | Ideia | Valor | Esforço | Fase |
|---|---|---|---|---|
| 1 | **Penalidade ↔ artigo vigente ↔ casos anteriores** (versão-ciente) | Muito alto | Baixo | 7B |
| 2 | **Time Machine** de cada artigo (histórico + diff) | Alto | Baixo | 7B |
| 3 | **Radar de mudanças** por área + RSS | Médio | Baixo | 7B |
| 4 | **Parâmetros-chave por era** (peso, potência, dimensões) com alerta de mudança | Alto | Médio | 7B/9B |
| 5 | **Estudo de evento:** efeito de uma mudança regulatória no ritmo das equipes (antes/depois, equipes como controle, IC por bootstrap; **sem afirmar causalidade** quando houver *upgrades* confundindo) | Muito alto (ciência de dados) | Médio–alto | após Fase 8 |
| 6 | **Incidentes semelhantes** (busca por similaridade nas decisões da FIA) | Alto | Médio | 9B |
| 7 | **“Ask the data”:** text-to-SQL **somente leitura** no SQL Lab, mostrando a consulta e permitindo editar | Alto | Médio | pós-v1 |
| 8 | **Botão ✨ “explain this chart”** (como o TracingInsights), usando Tier 2/3 | Médio | Médio | pós-v1 |

**Meu recomendado para a v1:** itens 1–3 + Tier 0/1. O restante entra em camadas sem retrabalho, porque tudo usa as mesmas tabelas `regs/*` e `ai/embeddings`.

### 9B.4 Avaliação (para a IA não virar “achismo”)

- Conjunto-ouro de ~50 perguntas com o artigo esperado (criado por mim e **validado por você**); portão de CI: **recall@5 ≥ 0,9**.
- Teste de recusa: perguntas sem resposta nos documentos devem retornar “not found”.
- Teste de citação: nenhuma resposta sai sem artigo + edição + data.

---

## 10. Catálogo de análises e métricas

Princípio: **toda estatística mostra incerteza** (IC 95% por bootstrap ou intervalo binomial) e cada gráfico
explica a conta. Nada de “ranking de verdade absoluta”.

### 10.1 Corrida/sessão (Dashboard)

| # | Análise | O que mostra | Interação principal |
|---|---|---|---|
| A1 | **Lap times** | Cada volta por piloto, cor da equipe, forma = composto; correção de combustível, ocultar outliers (107%), suavização | Clicar numa volta → telemetria |
| A2 | **Telemetria** | Velocidade, acelerador, freio, marcha, RPM × distância, **delta**, curvas marcadas, elevação | Cursor sincronizado; zoom por faixa de distância; adicionar voltas de outros pilotos |
| A3 | **Mapa de pista** | 25 mini-setores coloridos pelo mais rápido; velocidade na pista | Hover liga mapa ↔ gráficos |
| A4 | **Tabela de curvas** | Por curva: ponto de frenagem, velocidade de entrada/mínima/saída, tempo ganho/perdido | Ordenar; clicar destaca no gráfico |
| A5 | **Stints & estratégia** | Gantt de pneus por piloto, paradas, janela de pit | Filtro por equipe/composto |
| A6 | **Degradação** | Tempo × idade do pneu, inclinação por composto com IC | Escolher composto/piloto |
| A7 | **Race trace** | Diferença para um piloto de referência ao longo da corrida, com pits, SC/VSC e **penalidades FIA** marcados | Trocar a referência |
| A8 | **Posições** | *Lap chart* e ganhos/perdas vs. grid | Destacar piloto |
| A9 | **Setores** | Melhor volta ideal (soma dos melhores setores), gap por setor, heatmap de ritmo | — |
| A10 | **Pit stops** | Duração na pista por equipe/piloto, distribuição, paradas lentas | Brush para ver detalhes |
| A11 | **Velocidade de reta** | Speed trap e intermediários por equipe | — |
| A12 | **Clima & direção de prova** | Temperatura/vento/chuva em linha do tempo + mensagens da direção | Clicar mensagem pula na volta |
| A13 | **Ultrapassagens** | Quem ultrapassou quem e onde (OpenF1 `overtakes`) | — |

Modos **Essential** (A1, A2, A3) e **Expert** (todos), como o TracingInsights.

### 10.2 Comparação de pilotos

- **Head-to-head de temporada**: quali (% de vezes à frente, com IC binomial), ritmo de corrida (Δ mediano em ar limpo),
  consistência, gestão de pneus, largada (posições ganhas na volta 1), ultrapassagens feitas/sofridas.
- **Comparador “qualquer piloto × qualquer piloto”** em qualquer sessão disponível.

### 10.3 Métricas de avaliação das equipes (*Team Scorecard*)

Cada métrica é calculada **por corrida** e **por temporada**, normalizada entre as equipes (*z-score*), com IC:

| Métrica | Definição | Dados |
|---|---|---|
| **Race pace** | Δ% mediano de volta (ar limpo, corrigido por combustível/pneu) vs. equipe de referência | laps, stints |
| **Qualifying pace** | Δ% para a pole; média dos 2 pilotos | `session_result` Q |
| **Consistency** | MAD dos tempos limpos dentro do stint | laps |
| **Tyre management** | Inclinação de degradação (s/volta) por composto | stints, laps |
| **Straight-line speed** | Speed trap normalizado | laps `st_kph` |
| **Corner performance** | Velocidade mínima em curvas lentas/médias/rápidas vs. média das equipes | telemetria + curvas |
| **Pit stop** | Mediana e P90 da duração na pista; % de paradas lentas | `pit` |
| **Reliability** | Finish rate, DNFs mecânicos (status Jolpica), voltas perdidas | history, results |
| **Execution** | Posições ganhas vs. grid (sem penalidades), acertos de undercut | laps, FIA |
| **Teammate balance** | Gap médio entre pilotos da mesma equipe | quali + corrida |
| **Development trend** | Inclinação do Δ de ritmo ao longo da temporada | race pace × rodada |

**Team Performance Index (TPI):** combinação ponderada dos *z-scores*. Pesos padrão (editáveis no site por
*sliders*, recalculado no navegador): race pace 30 · qualifying 25 · consistency 10 · tyre 10 · pit 10 · reliability 10 · execution 5.
Mostramos **radar + ranking + incerteza**, e as fórmulas no painel “Method”. Straight-line e corner performance são
exibidos como **“car character”** (descrição, não nota).

### 10.4 Campeonato (home)

- Tabelas de pilotos e construtores com **logo da equipe e bandeira**, pontos, vitórias, variação desde a última corrida.
- **Progressão de pontos** corrida a corrida; gráfico de “gap para o líder”.
- **Probabilidade de título** por simulação Monte Carlo das corridas restantes (modelo de ritmo + confiabilidade),
  semente fixa, método explicado.
- Última corrida (pódio, volta mais rápida, **badges de documentos FIA**), próxima corrida com contagem regressiva
  (ou modo entressafra: campeões + abertura de 2027).

### 10.5 Histórico (1950 → hoje)

| # | Análise | Ideia estatística |
|---|---|---|
| H1 | **Elo de pilotos e de equipes** | Rating a partir de duelos de ordem de chegada; evolução temporal; GOAT por pico e por carreira |
| H2 | **Eras** | Mudanças de regulamento como quebras de série; boxplots por era |
| H3 | **Pole importa?** | Correlação (Spearman) grid→chegada por década; % pole→vitória por circuito |
| H4 | **Confiabilidade** | Taxa de abandono mecânico por década/equipe |
| H5 | **Equilíbrio competitivo** | Gini/HHI de pontos e vitórias por temporada |
| H6 | **E se… pontuação moderna** | Reescreve todas as temporadas com 25-18-15…; muda algum campeão? |
| H7 | **Evolução do pit stop** | Duração mediana 2011→hoje |
| H8 | **Evolução do tempo de pole** por circuito, com marcos de regulamento | |
| H9 | **Idade e estreantes** | Distribuição de idade de vencedores; curva de aprendizado de estreantes |
| H10 | **Companheiros de equipe** | Distribuição histórica do gap entre companheiros (estilo *Teammate Path*) |
| H11 | **Recordes** | Vitórias, poles, voltas rápidas, pódios, sequências — com filtros por era/equipe/país |
| H12 | **Nações e motores** | Participação por país e fornecedor de motor |

Exige tabela curada `team_lineage.yaml` (Benetton→Renault→Lotus→Renault→Alpine etc.).

### 10.6 SQL Lab (diferencial de ciência de dados)

Página `/query`: console SQL (DuckDB-WASM) sobre **todas** as tabelas, com consultas salvas, esquema ao lado,
resultado em tabela/gráfico, **exportar CSV/Parquet** e link compartilhável. É o que permite “qualquer pessoa
fazer suas próprias análises”, como você descreveu.

---

## 11. O site

### 11.1 Mapa de páginas (todas em inglês)

```
/                     Home — championship (drivers + constructors), points progression, last race, next race
/analysis             Dashboard — Year ▸ Event ▸ Session ▸ Drivers  (Essential / Expert)
/compare              Driver vs driver (season-long)
/teams                Team Scorecards, TPI, rankings          /teams/{id}  profile
/drivers/{id}         Driver profile (career, Elo, teammates)
/races                Season calendar & results               /races/{year}/{round}  Race hub
/circuits             Gallery                                 /circuits/{id}  Track page
/fia                  FIA documents archive + penalty analytics
/rules                Rules Hub — Simple | Detailed, "what changed" feed, search
/rules/{y}/{s}/{a}    Article page — Time Machine (history + diff + PDF deep link)
/rules/compare        Compare two issues or seasons (e.g. 2022 vs 2026) + key parameters
/ask                  Ask the rulebook (Tier 1) · Ask the data (Tier 3, opt-in)
/history              Overview + H1–H12                       /history/records
/query                SQL Lab
/learn                Glossary + "How to read F1 data" guide
/data                 Data catalog, schema dictionary, download links (Hugging Face), update status
/about                Credits, sources, methodology, legal disclaimer
```

### 11.2 Wireframes (esboço de estrutura, não visual final)

**Home**

```
┌─ sidebar ─┬────────────────────────────────────────────────────────────────┐
│ ● F1 Lab  │  2026 CHAMPIONSHIP  · Round 23/23 · Final                      │
│ Home      │ ┌ Drivers' Champion ┐ ┌ Constructors' Champion ┐ ┌ Last race ┐│
│ Analysis  │ │ 🇮🇹 A. Antonelli   │ │ [logo] Mercedes        │ │ Abu Dhabi ││
│ Compare   │ │ 442 pts · +101    │ │ 736 pts · 13 wins      │ │ 🥇🥈🥉 ⚠2 ││
│ Teams     │ └───────────────────┘ └────────────────────────┘ └───────────┘│
│ Races     │ Drivers ▸ Constructors ▸      Points progression (line chart)  │
│ Circuits  │ ┌───────────────────────┐   ┌──────────────────────────────┐   │
│ FIA Docs  │ │ 1 🇮🇹 ANT [logo] 442  │   │      ╱‾‾‾‾  lead gap by round │  │
│ History   │ │ 2 🇳🇱 VER [logo] 341  │   │  ___╱                         │  │
│ SQL Lab   │ │ ...                   │   └──────────────────────────────┘   │
│ Learn     │ └───────────────────────┘   Title odds (simulation) ⓘ          │
│ Data      │ Next: 2027 season opener — countdown                           │
└───────────┴────────────────────────────────────────────────────────────────┘
```

**Analysis dashboard**

```
┌ Year [2026▾] Event [Abu Dhabi GP▾] Session [Qualifying▾] Drivers [NOR ×][PIA ×][+]  ⚙ Essential|Expert
├────────────────────────────────────────────────────────────────────────────────────────┤
│ ⓘ LAP TIMES (click a lap)          ⓘ TRACK MAP (mini-sectors)                          │
│  ● ● ○ ○ ● scatter by lap          ╭────╮  colored by fastest driver                  │
│  fuel-corrected ☑  hide >107% ☑    │    │  hover = distance ↔ charts                  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ ⓘ SPEED ───────────────────────────────  (shared cursor, T1 T2 T3… markers)             │
│ ⓘ THROTTLE ────────────────────────────                                                 │
│ ⓘ BRAKE ───────────────────────────────                                                 │
│ ⓘ GEAR / RPM ──────────────────────────                                                 │
│ ⓘ DELTA vs reference (s) ─────────────── rises = loses time                             │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ Corner table (brake pt · min speed · exit · Δt)   |  Stints · Degradation · Race trace  │
└────────────────────────────────────────────────────────────────────────────────────────┘
 Insight callouts: "NOR gains 0.12 s in Sector 2, mostly T9–T11 (higher min speed)."
```

### 11.3 Estado na URL (compartilhável)

Tudo que o usuário seleciona (ano, evento, sessão, pilotos, voltas, modo, zoom) vive na **query string** — “copiar link”
reproduz exatamente a análise.

### 11.4 Camada educacional (requisito seu) — como será garantida

Cada gráfico é um componente `<ChartCard>` com **quatro abas informativas**, alimentadas por um arquivo de documentação:

| Aba | Conteúdo |
|---|---|
| **How to read** | O que são os eixos e as cores, o que procurar, exemplo de leitura |
| **How to use** | Como selecionar dados: clicar, arrastar (*brush*), legenda, trocar referência, adicionar volta |
| **Method** | Fórmula, filtros aplicados, fonte dos dados, limitações e incerteza |
| **Data** | Tabela/colunas usadas, **download PNG/CSV/Parquet**, abrir no SQL Lab com a consulta pronta |

Mecanismos:

- `web/src/content/charts.yaml` — uma entrada por gráfico; **o CI falha** se existir gráfico sem as 3 primeiras seções.
- **Tour guiado** na primeira visita (“Take the tour”), com passos: escolher sessão → selecionar pilotos → clicar numa volta → ler o delta.
- **Glossário** com *tooltips* em toda sigla (DRS, SC/VSC, mini-sector, undercut, compound…).
- **Insight callouts** automáticos a partir dos dados (frases geradas por regras determinísticas, nunca inventadas).
- Estados vazios e erros explicam o que fazer (“No telemetry for this session: practice 2 of sprint weekends…”).

Exemplo de entrada:

```yaml
speed_trace:
  title: Speed vs distance
  how_to_read: >
    Each line is one lap. The x-axis is distance from the start line; dips are corners and the
    bottom of a dip is the minimum speed. The driver whose line is higher at a given point is faster there.
  how_to_use: >
    Drag on the chart to zoom into a corner. Hover to move the shared cursor across all charts.
    Add another driver's lap with the "+" button; change the reference lap from the legend.
  method: >
    Speed is the car's reported speed (≈3.7 Hz) interpolated to a 10 m grid. Distance is the integral of
    speed, scaled so every lap matches the circuit reference length.
  caveats: Differences under ~0.05 s are within the measurement error.
```

### 11.5 Design visual

- **Base:** tema escuro por padrão (como BigDataF1) + tema claro; barra lateral recolhível; cartões densos de dados.
- **Tipografia:** UI sans (Inter) e **números tabulares** monoespaçados nos dados.
- **Cores dos gráficos:** cor da equipe vinda dos dados, com **ajuste automático de contraste**;
  **companheiros de equipe têm a mesma cor** → diferenciamos por **tracejado/marcador + luminosidade** (e nunca só por cor, por acessibilidade).
  Compostos de pneu com cores convencionais (soft/medium/hard/inter/wet) + letra no marcador.
- **Logos e bandeiras:** componentes `<TeamLogo>` e `<Flag>` com fallback (selo colorido + sigla). Bandeiras SVG do `flag-icons`.
- **Acessibilidade:** contraste AA, navegação por teclado, tooltips ancorados, `prefers-reduced-motion`.
- **Princípios de visualização:** vou aplicar a skill `dataviz` na construção de cada gráfico (paleta validada, legendas, eixos, estados).

---

## 12. Stack do frontend

| Camada | Escolha | Motivo |
|---|---|---|
| Build / linguagem | **Vite + React + TypeScript** (SPA com rotas e `404.html` de *fallback* no Pages) | Simples, rápido, ótimo para dashboards |
| Estilo | **Tailwind CSS** + primitivos **Radix UI** (popover, tabs, tooltip) | Acessibilidade pronta |
| Gráficos | **Apache ECharts** (canvas) para séries e dispersões; **D3** (shape/geo) para mapa de pista SVG | Cursor ligado entre gráficos, *brush*, zoom, bom desempenho |
| Dados no navegador | **DuckDB-WASM** em *Web Worker*, carregado sob demanda | SQL sobre Parquet remoto (validado) |
| Cache de dados | `manifest.json` + HTTP cache imutável + camada `DataClient` | Telemetria por sessão é imutável |
| Estado | URL como fonte da verdade + Zustand para UI efêmera; TanStack Query para consultas | Links compartilháveis |
| IA no navegador | **Transformers.js** (embeddings; WebGPU com *fallback* WASM); LLM pequeno opcional (Transformers.js/WebLLM); **API Prompt** do Chrome por detecção de recurso | Camadas opcionais, sem servidor (§9B) |
| i18n | i18next (`en` agora, `pt` depois) | “Inicialmente em inglês” |
| Testes | Vitest, Testing Library, **Playwright** | |

**Orçamento de desempenho:** JS inicial da home ≤ 300 KB gz; DuckDB só ao abrir página analítica; comparar 2 pilotos
× 1 volta baixa < 1 MB e responde em ~1–2 s com banda larga; limite de seleção (≈8 pilotos × 3 voltas) para proteger memória.

**Camada de dados** (`web/src/data/`): `catalog.ts` mapeia tabela lógica → URLs do `manifest.json`; `DataClient` cria
*views* DuckDB sob demanda; `DATA_BASE_URL` configurável (muda de HF para outro espelho sem mexer em páginas).

---

## 13. Qualidade, testes e observabilidade

| Camada | O que testamos |
|---|---|
| Pipeline | Testes unitários com **amostras reais** salvas como *fixtures*; testes de propriedade (distância monotônica, delta A−A = 0); testes de regressão numérica dos gold |
| Contratos | Esquemas PyArrow; chaves únicas; integridade referencial (todo `team_id` existe em `dim/teams`) |
| Dados | Portão de validação no `f1lab validate` (faixas físicas, cobertura, não-regressão de contagens) |
| FIA parser | Corpus de PDFs reais por tipo; acurácia mínima medida; falhas viram *fixtures* |
| Regulamentos | Pares reais de edições consecutivas; **conferência cruzada** entre marcação rosa oficial e diff computado (≥ 95%); testes de id de artigo e de renumeração; ligaduras |
| IA / busca | ~50 perguntas-ouro (recall@5 ≥ 0,9 como portão); teste de recusa (“not found”); nenhuma resposta sem citação |
| Frontend | Unit + componente; **Playwright** abre `/analysis` com Parquets de fixture local e verifica que gráficos renderizam e URL restaura estado |
| Documentação | Teste que falha se algum gráfico não tem entrada em `charts.yaml` |
| Código | `ruff`, tipos, regra “comentários em inglês” (checagem simples de idioma em `# comments`) |

**Observabilidade:** `hot/current.json` carrega `last_update`, `last_session_ingested`, `pipeline_version`;
página `/data` mostra frescor por tabela; Actions abre *issue* em falha.

---

## 14. Aspectos legais e riscos

### 14.1 Atribuição e licenças

- Rodapé/`/about`: *“Unofficial project. Not affiliated with Formula 1, the FIA or any team. F1, FORMULA ONE, FORMULA 1 and
  related marks are trademarks of Formula One Licensing B.V.”* (mesma linha usada pela OpenF1).
- Créditos: OpenF1, Jolpica-F1 (herdeiro do Ergast), MultiViewer, bacinger/f1-circuits, flag-icons, FIA (links).
- **Uso não comercial** (exigência dos termos do Jolpica): sem anúncios, sem pagamento.
- **f1db** é CC BY 4.0: atribuição obrigatória (nome, link, licença) em `/about` e no README do dataset.
- **Regulamentos e documentos da FIA** são © FIA: exibimos trechos com atribuição e **link para o PDF oficial**; o modo de publicação do texto está em D13 (§16).
- Código: MIT. Dataset no HF: README com fontes, **licença não comercial** e aviso de que dados derivam de terceiros.

### 14.2 Logos, fotos e marcas

Você pediu logos de equipes. Logos são **marcas registradas**; um site de fãs sem fins lucrativos é uma prática comum,
mas **não é permissão**. Política proposta:

1. Guardar logos em `web/public/logos/teams/` (SVG), com tabela de origem/licença por arquivo (`logos.yaml`).
2. `<TeamLogo>` sempre com **fallback** (selo da cor da equipe + sigla), então remover um logo não quebra nada.
3. **Sem** o logo oficial da F1 e **sem fotos de pilotos** por padrão (a OpenF1 expõe URLs de *headshots* do site da F1:
   *hotlink* é pior que não usar). Pilotos aparecem com **bandeira + código + cor da equipe**.
4. Canal de remoção (e-mail no `/about`).

### 14.3 Registro de riscos

| ID | Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|---|
| R1 | A F1 restringiu a API em out/2026; OpenF1 pode ser afetada | Média | Alto | Nosso Parquet é o registro; *adapters*; alerta de ingestão vazia |
| R2 | Limites/política do Hugging Face para leitores anônimos | Baixa–Média | Alto | Arquivos imutáveis com cache; `DATA_BASE_URL` para espelhar (GitHub Releases/outro CDN) |
| R3 | Marcas/logos | Média | Médio | §14.2 |
| R4 | Termos do fia.com sobre automação | Média | Médio | `Crawl-delay`, só metadados, link ao original, falha macia; **verificar termos antes de ligar o agendamento** |
| R5 | Limites/licença do Jolpica | Média | Médio | Dumps + cache; não comercial |
| R6 | GitHub desativa *schedules* após 60 dias sem atividade em repositório público (regra de memória — **confirmar na doc atual**); cron pode atrasar | Média | Médio | `keepalive.yml`, disparo manual, banner “Last updated” |
| R7 | Qualidade de dados (sentinelas, voltas faltando) | Alta | Médio | Limpeza + `quality_flags` + portão de validação + quarentena |
| R8 | Memória/tempo no navegador | Média | Médio | Carga sob demanda, *pruning*, limites de seleção |
| R9 | Crescimento do armazenamento no HF | Média | Médio | Orçamento §5.6, *squash* anual, alerta de tamanho |
| R10 | Coordenadas do MultiViewer ≠ `location` | Média | Baixo | Teste na implementação; plano B por curvatura |
| R11 | F1TV: termos para uso automatizado **não verificados**; token de 4 dias | — | Médio | Só local, opcional, decisão sua; credencial nunca vai ao Git/Actions |
| R12 | Rodadas/sessões inconsistentes entre fontes (GP cancelado) | Alta | Médio | Calendário Jolpica como autoridade + *crosswalk* + testes |
| R13 | Escopo muito grande | Alta | Alto | Roadmap em fases com entregas utilizáveis (§15) |
| R14 | Dependência do TracingInsights (um mantenedor; ele usa F1TV; direitos sobre os dados F1 não resolvidos) | Média | Médio | Usar só para 2018–2022 e verificação cruzada; OpenF1 segue primária; avisar e creditar; nosso Parquet é o registro |
| R15 | **Copyright do texto dos regulamentos da FIA** (termos não lidos) | Média | Médio–Alto | D13: começar em modo *excerpts* (mudanças + citações curtas + link ao PDF); ler os termos antes de publicar texto integral; remoção sob pedido |
| R16 | IA responder errado com ar de oficial | Média | Alto | Tier 1 extrativo; citação obrigatória; recusa abaixo do limiar; rótulo “unofficial”; conjunto-ouro no CI |
| R17 | Parser de PDF frágil (layout, ligaduras, renumeração) | Alta | Médio | Corpus real + conferência cruzada rosa × diff; alerta quando divergir |
| R18 | Download de modelo/WebGPU indisponível no navegador do usuário | Média | Baixo | Tier 1 com WASM; Tiers 2–3 opt-in com detecção de recurso |

---

## 15. Roadmap e plano de execução

**Estratégia:** *schema-first*. Fixamos os esquemas e dados de exemplo (Fase 1); depois **pipeline e site avançam em
paralelo** (sessões independentes, pastas separadas), integrando por contrato (`schemas.py` ↔ `catalog.ts`).

| Fase | Entrega | Pronto quando (critério de aceite) |
|---|---|---|
| **0 — Setup** | Repo GitHub, dataset HF, `uv` (a instalar), `npm`, CI, estrutura de pastas | `ci.yml` verde; `f1lab --help` roda; site “hello” no Pages |
| **1 — Contratos** | `schemas.py`, `manifest`, *crosswalk*, fixtures reais, **dados de exemplo no HF** | Dicionário de dados gerado; DuckDB-WASM lê o arquivo de exemplo no site |
| **2 — Dados base** | f1db (+ Jolpica para tempos de volta) → `dim/` + `history/`; calendário; standings; `hot/current.json` | Home mostra o campeonato 2026 final com bandeiras e logos |
| **3 — Sessões OpenF1** | laps/stints/pit/clima/direção/ultrapassagens 2023→hoje (OpenF1) e 2018–2022 (TracingInsights); limpeza; validação; **comparação cruzada OpenF1 × TracingInsights em 2023–2025** | Backfill 2018–2026 completo no HF; relatório de qualidade publicado em `/data` |
| **4 — Telemetria** | Alinhamento por distância, delta, mini-setores, curvas | Teste de propriedade ok; delta A−A=0; medições de tamanho reais |
| **5 — Dashboard** | `/analysis` Essential → Expert, `ChartCard` + `charts.yaml` + tour | Fluxo “escolher sessão → 2 pilotos → clicar volta → ler delta” em < 5 cliques; CI de docs verde |
| **6 — Circuitos** | Pipeline de geometria + `/circuits` | Todos os circuitos de 2023–2026 com curvas; histórico com GeoJSON |
| **7 — FIA** | Scraper, classificador, parser, `/fia`, painel por corrida | ≥ 95% dos PDFs de decisão com campos extraídos (medido em corpus) |
| **7B — Rules Hub** | `f1lab regs` (sync, parse por cor, diff), `/rules` com Simple/Detailed, Time Machine, penalidade → artigo vigente, RSS | Seção C de 2026 (12 edições) processada; ≥ 95% de concordância rosa × diff; página de artigo com histórico |
| **8 — Equipes** | Scorecard, TPI com *sliders*, `/teams` | Métricas com IC; método documentado; testes numéricos |
| **9 — Histórico** | H1–H12, `/history`, `/query` | Elo reproduzível; “e se” de pontuação verificado em casos conhecidos |
| **9B — IA** | Embeddings no CI, `/ask` Tier 1 (busca semântica com citações), conjunto-ouro e roteador; depois Tier 2–3 e text-to-SQL | recall@5 ≥ 0,9; toda resposta cita artigo + edição + data; modelo baixa sob demanda |
| **10 — Automação** | `data-update`, `keepalive`, backfill retomável, alertas | Simulação ponta a ponta de um fim de semana (dados de exemplo) sem intervenção |
| **11 — Acabamento** | Acessibilidade, desempenho, `/about`, README, licenças | Lighthouse ≥ 90; orçamentos de §12 atendidos |
| **Opcional** | F1TV só se faltar algo; IA Tier 2–4 e estudo de evento; versão em português | Decisão sua depois da v1 |

**MVP utilizável (Fases 0–5):** home + dashboard com telemetria e delta já cobrem o coração do seu pedido.
As demais fases agregam por camadas.

**Como executo quando você disser “vai”:** crio a estrutura em `f1-telemetry/` (monorepo `pipeline/` + `web/` + `.github/`),
rodo cada fase com testes, mostro o site no navegador do app para você validar visualmente ao fim de cada fase
e **não** publico/commito sem sua autorização para ações externas (criar repositório, enviar ao GitHub/HF).

---

## 16. O que preciso de você

### 16.1 Ações que só você pode fazer (ou autorizar)

| # | Ação | Por quê |
|---|---|---|
| 1 | Criar/confirmar **conta e repositório GitHub** (público) e dizer o *username* | Pages + Actions gratuitos |
| 2 | Criar **conta Hugging Face**, o dataset `f1-lab-data` e um **token *fine-grained* de escrita só nesse dataset**; **você** cola o token em *Settings ▸ Secrets ▸ `HF_TOKEN`* | Eu não digito tokens/senhas por você |
| 3 | Instalar (ou autorizar instalar) `gh` para criar repo e *secrets* por linha de comando | Hoje não está instalado |
| 4 | *(Último recurso, provavelmente desnecessário)* Login do F1TV no seu PC (`python -m fastf1 auth f1tv --authenticate`) para cobrir lacunas | A senha é sua; eu não a digito |

### 16.2 Decisões em aberto — meu padrão (responda só o que quiser mudar)

| # | Decisão | Padrão adotado |
|---|---|---|
| D1 | Nome do projeto | ✅ **F1 Telemetry Analytics** (repo `f1-telemetry`, pacote `f1lab`, dataset `Igor-Moreira/f1-lab-data`); nada com “Apex” no nome |
| D2 | Fonte de 2018–2022 | ✅ TracingInsights **permitido se necessário** (sem login); F1TV só se faltar algo (o usuário tem assinatura) |
| D3 | Logos de equipes | ✅ Usar logos **e a cor principal de cada equipe** nas linhas dos gráficos (com fallback e política do §14.2) |
| D4 | Fotos de pilotos | ✅ **Permitidas** (retratos publicados pelo OpenF1, carregados do endereço original; fallback com o código do piloto) |
| D5 | Telemetria de treinos livres | Só voltas rápidas |
| D6 | Série temporal crua no HF | **Não** (reconstruível) |
| D7 | Domínio próprio | Não; `usuario.github.io/f1-telemetry` |
| D8 | Licença do código | MIT; dados não comerciais |
| D9 | Tema | Escuro padrão + claro |
| D10 | Chat com IA | v2 (chave do próprio usuário, sem custo para você) |
| D11 | Agendamento | A cada 3 h sex–seg + diário às 06:00 UTC |
| D12 | Português no site | Depois da v1 |
| D13 | Publicação do texto dos regulamentos da FIA | ✅ **Decidido por você em 2026-12-07: modo *excerpts*:** mudanças oficiais + citações curtas + link ao PDF; texto integral (e Tiers 2–4 sobre ele) só depois de ler os termos da FIA e você aceitar o risco |
| D14 | IA no lançamento | **Tier 0 + Tier 1** (busca semântica com citação, sem geração); Tiers 2–4 depois |
| D15 | Resumos “Simple” das mudanças | Comentários verdes da FIA + explicações **revisadas por você**; IA só como “AI draft” rotulado |
| D16 | Contato com TracingInsights / OpenF1 | **Sim:** avisar, creditar, limitar a frequência |
| D17 | Telemetria 2018–2022 na v1 | ✅ **Teste de qualidade passou (07/12/2026)** → entra na v1: voltas e telemetria via TracingInsights, `dim/sessions.source = 'tracinginsights'`. Resultado: tempos de volta iguais aos do f1db; velocidade ≈ OpenF1 (correlação 0,99, ~3 km/h e ~10 m de diferença em 2026); ~8 amostras/s; falhas conhecidas: 1ª etapa de 2018 ausente na fonte e, em 2022, ~1 volta em 6 com um buraco de ~1 s nas amostras |

---

## 17. Apêndices

### 17.1 Estrutura do repositório

```
f1-telemetry/
├─ pipeline/                  # Python package `f1lab` (see §6.1)
├─ web/                       # Vite + React + TS
│  ├─ public/{tracks,logos,flags}/
│  ├─ src/{pages,components,charts,data,content,locales}/
│  └─ src/content/charts.yaml
├─ data_contracts/            # YAML curated by hand (crosswalks, lineage, logos, regexes)
├─ docs/                      # this design, data dictionary (generated), ADRs
├─ .github/workflows/         # ci.yml, data-update.yml, site-deploy.yml, backfill.yml, keepalive.yml
└─ README.md
```

### 17.2 Exemplo: consultar uma volta no navegador

```sql
-- One driver, one lap, only the columns the chart needs (Parquet row-group pruning applies)
SELECT d_m, speed_kph, throttle, brake, gear
FROM read_parquet('https://huggingface.co/datasets/<user>/f1-lab-data/resolve/main/telemetry/2026/23_abu-dhabi/Q.parquet')
WHERE driver = 'NOR' AND lap = 18
ORDER BY d_m;
```

### 17.3 Exemplo: `manifest.json`

```json
{
  "schema_version": "1.0.0",
  "generated_at": "2026-12-07T06:02:11Z",
  "latest_session": "2026-23-R",
  "pipeline_version": "0.1.0",
  "files": {
    "telemetry/2026/23_abu-dhabi/R.parquet": { "bytes": 2813402, "rows": 664120, "sha256": "…" },
    "sessions/laps/2026.parquet":            { "bytes": 1204511, "rows": 26340,  "sha256": "…" }
  }
}
```

### 17.4 Esboço do `data-update.yml`

```yaml
name: data-update
on:
  schedule:
    - cron: "0 */3 * * 5,6,0,1"   # race weekends
    - cron: "0 6 * * *"           # daily corrections
  workflow_dispatch:
    inputs: { year: {}, round: {}, session: {}, force: { type: boolean } }
concurrency: { group: data-update, cancel-in-progress: false }
jobs:
  update:
    runs-on: ubuntu-latest
    timeout-minutes: 300
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v5
      - run: uv sync --project pipeline
      - run: uv run --project pipeline f1lab plan --out plan.json
      - run: uv run --project pipeline f1lab ingest --plan plan.json
      - run: uv run --project pipeline f1lab build-gold --plan plan.json
      - run: uv run --project pipeline f1lab validate
      - run: uv run --project pipeline f1lab publish
        env: { HF_TOKEN: "${{ secrets.HF_TOKEN }}" }
```

### 17.5 Fontes consultadas nesta pesquisa

- OpenF1 — documentação e página de autenticação: https://openf1.org/docs · https://openf1.org/auth.html
- FastF1 v3.9.0 (exigência de conta F1TV): https://github.com/theOehrly/Fast-F1/releases/tag/v3.9.0
- Jolpica-F1 — limites e dumps: https://github.com/jolpica/jolpica-f1 (`docs/rate_limits.md`, `docs/database_dumps.md`)
- FIA — documentos da F1: https://www.fia.com/documents/championships/fia-formula-one-world-championship-14
- Hugging Face — limites de armazenamento: https://huggingface.co/docs/hub/storage-limits
- DuckDB-WASM: https://github.com/duckdb/duckdb-wasm
- Referências de produto: https://tracinginsights.com · https://www.bigdataf1.com/circuits
- `bacinger/f1-circuits` (MIT) · `lipis/flag-icons` (MIT) · MultiViewer circuit API
- TracingInsights (dados): https://github.com/TracingInsights/2026 (e `2018`…`2025`) · `DATA_REFERENCE.md` · `TracingInsights-Archive/Stats` · `TracingInsights/RaceData` (CC0) · `tif1` (MIT)
- f1db (CC BY 4.0): https://github.com/f1db/f1db
- Regulamentos da FIA: https://www.fia.com/regulation/category/110
- IA no navegador (guias secundários, sem teste próprio): https://developer.chrome.com/docs/ai · https://pinggy.io/amp/blog/run_llm_in_browser_webgpu/ · https://www.sitepoint.com/definitive-guide-local-first-ai-2026/
