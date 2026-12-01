# Arquitetura do Projeto · ANOMALY

Documentação técnica completa da arquitetura full stack do **ANOMALY** — plataforma de análise estatística de preços em compras públicas (Compras.gov.br / PNCP) usando intervalo interquartil (IQR) estadual.

---

## 1. Visão Geral e Stack Tecnológica

O repositório está organizado como um **monorepo** dividido em três blocos principais (`shared/`, `backend/` e `web/`), além de pastas de apoio (`bancada/` e `dados/`):

| Camada | Tecnologias | Responsabilidade |
| --- | --- | --- |
| **Contratos (`shared/`)** | JSON, TypeScript | Fonte única de rotas da API, enums (`situacoes`, `origem-status`, `classes`), constantes da regra IQR e tipos DTO |
| **Backend (`backend/`)** | Python 3.12+, `uv`, FastAPI, Pydantic v2, `psycopg` v3, `python-dotenv`, `pytest` | Pipeline de ingestão/classificação/cálculo IQR (CLI), acesso ao PostgreSQL e API REST |
| **Banco de Dados** | PostgreSQL 17 (Neon em nuvem / Docker local na porta `5433`) | Armazenamento de lotes (`SHA-256`), registros brutos (`jsonb`), avaliações IQR (`numeric`) e comparáveis |
| **Frontend (`web/`)** | Next.js 16 (App Router + Turbopack), React 19, TypeScript, Tailwind CSS v4, `shadcn/ui`, Recharts 3, Lucide | Interface editorial e interativa organizada em **Feature-Sliced Design (FSD)** |

### Diagrama de Arquitetura do Sistema

```mermaid
flowchart LR
    Compras["Compras.gov.br\n(Extração JSON)"] --> CLI["Backend CLI\n(anomaly-import)"]
    PNCP["PNCP API\n(Conferência de origem)"] --> CLI
    CLI --> DB[("PostgreSQL 17\n(Neon / Docker)")]

    DB --> Repo["Backend Repositories\n(psycopg dict_row)"]
    Repo --> API["FastAPI\n(/api/v1/*)"]
    Shared["shared/\n(anomaly.json + contracts.ts)"] -.-> API
    Shared -.-> Web["Frontend Next.js 16\n(FSD + shadcn/ui + Recharts)"]
    API -- "HTTP JSON + X-Total-Count" --> Web
```

---

## 2. Pasta `shared/` (Contratos e Constantes Compartilhadas)

Localizada na raiz ([shared/](file:///home/sallein/Projects/anomaly/shared)), evita duplicação de strings de rotas, labels e enums entre Python e TypeScript:

```text
shared/
├── constants/
│   └── anomaly.json        # Rotas (/api/v1/*), situações, origem-status, classes e regra IQR
├── ts/
│   ├── contracts.ts        # Tipos DTO (Lote, Ocorrencia, Detalhe, Comparavel, SerieMensalItem...)
│   └── endpoints.ts        # Builders tipados de URLs e mapas de labels em kebab-case
└── index.ts                # Barrel exportado para o frontend via alias @shared/*
```

- O **Backend** carrega `shared/constants/anomaly.json` em [shared.py](file:///home/sallein/Projects/anomaly/backend/src/anomaly/shared.py).
- O **Frontend** importa via `@shared/index` configurado em [web/tsconfig.json](file:///home/sallein/Projects/anomaly/web/tsconfig.json) e `turbopack.root` em [web/next.config.ts](file:///home/sallein/Projects/anomaly/web/next.config.ts).

---

## 3. Arquitetura do Backend (`backend/`)

O backend segue separação em camadas (**Domain → Services → Repositories → API**), isolando regras matemáticas puras de I/O e HTTP:

```text
backend/
├── pyproject.toml                  # Dependências, scripts (anomaly-import, anomaly-api) e pytest
├── uv.lock
├── db/
│   ├── schema.sql                  # Schema idempotente (lote, registro, avaliacao, avaliacao_comparavel)
│   └── leitura.sql                 # Role somente leitura (anomaly_leitura)
├── src/anomaly/
│   ├── shared.py                   # Leitura de shared/constants/anomaly.json
│   ├── domain/                     # Regras puras (sem HTTP nem SQL)
│   │   ├── categorias.py           # Gasolina comum (CATMAT 461506) e Papel A4 (PDM 19746)
│   │   ├── classificar.py          # Classificação semântica e pistas de revisão
│   │   └── regra.py                # Regra IQR estadual (quartil_inc em Decimal, janela 365d, min 10)
│   ├── services/                   # Orquestração de pipeline
│   │   ├── importar.py             # CLI: lê JSON, grava lote/registro, avalia UF e confere origem
│   │   └── origem.py               # Cliente HTTP + cache local do PNCP
│   ├── repositories/               # Consultas SQL isoladas (psycopg + dict_row)
│   │   ├── database.py             # Auto-carregamento de .env / .env.neon e pool/conexão
│   │   ├── lotes.py                # lotes_atuais, lote_por_id, contagens_por_lote, municipios_por_lote
│   │   └── ocorrencias.py          # listar_ocorrencias (limit/offset), contar_ocorrencias, detalhe, série mensal
│   └── api/                        # Camada HTTP (FastAPI)
│       ├── main.py                 # App FastAPI, CORS (expondo X-Total-Count) e entrypoint uvicorn
│       ├── routes.py               # Endpoints /api/v1/*
│       └── schemas.py              # Contratos Pydantic v2
└── tests/                          # Testes unitários e de integração (pytest)
```

### Fluxo do Pipeline de Ingestão (`anomaly-import`)

```mermaid
flowchart TD
    A["Arquivo JSON\n(Compras.gov.br)"] --> B["SHA-256 + Deduplicação\npor idCompraItem"]
    B --> C["Classificação por Categoria\n(preco_litro / preco_resma vs. excluídos)"]
    C --> D["Normalização de Preço\n(preco_normalizado em Decimal)"]
    D --> E["Avaliação IQR por UF\n(365 dias anteriores, mínimo 10 comparáveis)"]
    E --> F["Conferência no PNCP\n(Cache local ou HTTP)"]
    F --> G[("Persistência no Postgres\nlote, registro, avaliacao, avaliacao_comparavel")]
```

### Endpoints REST (`FastAPI`)

| Método | Rota | Parâmetros | Retorno |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | — | `{"status": "ok"}` |
| `GET` | `/api/v1/lotes` | — | `Lote[]` (lote mais recente de cada categoria) |
| `GET` | `/api/v1/lotes/{lote_id}/contagens` | `lote_id` | `{acima_da_referencia, sem_alerta, referencia_insuficiente}` |
| `GET` | `/api/v1/lotes/{lote_id}/municipios` | `lote_id` | `string[]` |
| `GET` | `/api/v1/ocorrencias` | `categoria`, `situacao`, `municipio`, `data_inicio`, `data_fim`, `limit`, `offset` | `Ocorrencia[]` + header `X-Total-Count` |
| `GET` | `/api/v1/compras/{id_compra_item}` | `id_compra_item` | `{detalhe, lote, comparaveis, serie_mensal}` |

---

## 4. Arquitetura do Frontend (`web/` — Feature-Sliced Design)

O frontend adota **Feature-Sliced Design (FSD)** com nomenclatura integralmente em **kebab-case** e separação explícita entre **camadas de negócio** (`views`, `widgets`, `features`, `entities`) e **componentes apresentacionais ("burros")** em `src/components/`.

> **Nota sobre Next.js App Router + FSD**: a camada FSD *Pages* é nomeada `src/views/` para evitar conflito com o Pages Router (`src/pages/`) do Next.js. Os arquivos em `src/app/` atuam apenas como pontos de entrada de rota.

```text
web/src/
├── app/                            # Roteamento Next.js App Router + layout global + globals.css
│   ├── layout.tsx                  # Fontes (Inter, IBM Plex Mono, Source Serif 4), Header e Footer
│   ├── page.tsx                    # Rota / -> HomePage
│   ├── ocorrencias/page.tsx        # Rota /ocorrencias -> OcorrenciasPage
│   ├── compras/[id]/page.tsx       # Rota /compras/[id] -> CompraDetalhePage
│   ├── como-calculamos/page.tsx    # Rota /como-calculamos -> ComoCalculamosPage
│   └── fonte-dos-dados/page.tsx    # Rota /fonte-dos-dados -> FonteDosDadosPage
│
├── views/                          # Composição completa das telas (FSD Pages)
│   ├── home/                       # Tela 1: Exploração (Hero, Bento Grid, Alertas da amostra, ExcessoChart)
│   ├── ocorrencias/                # Tela 2: Lista paginada com abas e 3 filtros
│   ├── compra-detalhe/             # Tela 3: Resumo, Régua IQR, Evolução mensal, Ranking, Objeto e PNCP
│   ├── como-calculamos/            # Tela 4: Simulador IQR interativo, pipeline e Média vs. Mediana
│   └── fonte-dos-dados/            # Tela 5: Lotes ao vivo, origens oficiais e integridade
│
├── widgets/                        # Blocos independentes de UI ligados a domínio
│   ├── header/                     # Cabeçalho principal com logo e navegação
│   ├── footer/                     # Rodapé institucional
│   ├── ocorrencias-painel/         # Tabela paginada com botão "Ver mais" (+20)
│   └── compra-evidencia/           # Tabela de compras comparáveis usadas na referência
│
├── features/                       # Interações do usuário que disparam navegação/filtros
│   ├── trocar-categoria/           # Abas Todas / Gasolina comum / Papel A4 + indicador de unidade
│   └── filtrar-ocorrencias/        # Dropdowns de Situação, Município e Data da Compra + model/constants.ts
│
├── entities/                       # Entidades de negócio (model + api + ui)
│   ├── lote/                       # lotesAtuais(), loteDe()
│   ├── ocorrencia/                 # ocorrencias(), destaques(), contagens(), municipios(), SeloSituacao
│   └── compra/                     # compraDetalhe(), Regua (SVG distribuição), Origem (PNCP)
│
├── components/                     # Componentes "burros" (sem lógica de negócio, só props e estilo)
│   ├── ui/                         # Primitivos shadcn/ui (badge.tsx, card.tsx, chart.tsx)
│   ├── alerta-row.tsx              # Linha de destaque de alerta na Home
│   ├── aviso-alcance.tsx           # Callout editorial de limite interpretativo
│   ├── categoria-card.tsx          # Cards Bento escuro/claro da Home
│   ├── comparador-media-iqr.tsx    # Experimento interativo Média vs. Mediana
│   ├── evolucao-chart.tsx          # Gráfico Recharts (faixa Q1-Q3 + mediana mensal + linhas de ref.)
│   ├── excesso-chart.tsx           # Gráfico Recharts de barras horizontais (% acima do limite)
│   ├── lote-fonte-card.tsx         # Card de aproveitamento e classes de um lote
│   ├── passo-pipeline.tsx          # Card de etapa do pipeline metodológico
│   ├── ranking-chart.tsx           # Gráfico Recharts de ranking frente aos comparáveis
│   └── simulador-iqr.tsx           # Régua interativa com slider e presets
│
└── shared/                         # Infraestrutura do frontend
    ├── api/client.ts               # apiFetch e apiFetchWithTotal (lendo X-Total-Count)
    ├── config/contracts.ts         # Reexportação de @shared/index
    └── lib/                        # formato.ts (BRL, datas, links PNCP) e utils.ts (cn)
```

### Hierarquia de Dependências FSD

```mermaid
flowchart TD
    App["app/ (Next.js Routes)"] --> Views["views/"]
    Views --> Widgets["widgets/"]
    Views --> Features["features/"]
    Views --> Entities["entities/"]
    Views --> Components["components/ (UI pura + shadcn)"]
    Widgets --> Features
    Widgets --> Entities
    Widgets --> Components
    Features --> Entities
    Entities --> Shared["shared/"]
    Components --> Shared
```

---

## 5. Onde cada Feature está localizada no Frontend

| Funcionalidade | Onde mora | Descrição |
| --- | --- | --- |
| **Exploração inicial e destaques** | [views/home](file:///home/sallein/Projects/anomaly/web/src/views/home/ui/home-page.tsx) + [categoria-card.tsx](file:///home/sallein/Projects/anomaly/web/src/components/categoria-card.tsx) + [excesso-chart.tsx](file:///home/sallein/Projects/anomaly/web/src/components/excesso-chart.tsx) | Bento Grid de categorias, top alertas da amostra e gráfico de excesso percentual |
| **Troca de categoria (Abas)** | [features/trocar-categoria](file:///home/sallein/Projects/anomaly/web/src/features/trocar-categoria/ui/categoria-tabs.tsx) | Abas `Todas`, `Gasolina comum`, `Papel A4` com indicador de unidade |
| **Filtros de ocorrências** | [features/filtrar-ocorrencias](file:///home/sallein/Projects/anomaly/web/src/features/filtrar-ocorrencias/ui/filtros-ocorrencias.tsx) | Dropdowns de Situação, Município e Data da Compra sincronizados com URL SearchParams |
| **Lista paginada ("Ver mais")** | [widgets/ocorrencias-painel](file:///home/sallein/Projects/anomaly/web/src/widgets/ocorrencias-painel/ui/ocorrencias-tabela.tsx) | Carrega 20 itens no SSR e busca lotes adicionais via `offset` + `X-Total-Count` |
| **Régua de distribuição IQR** | [entities/compra/ui/regua.tsx](file:///home/sallein/Projects/anomaly/web/src/entities/compra/ui/regua.tsx) | SVG customizado com caixa `Q1–Q3`, mediana, jitter determinístico, limite e halo no observado |
| **Série mensal e Ranking** | [evolucao-chart.tsx](file:///home/sallein/Projects/anomaly/web/src/components/evolucao-chart.tsx) + [ranking-chart.tsx](file:///home/sallein/Projects/anomaly/web/src/components/ranking-chart.tsx) | Gráficos dinâmicos em `Recharts` + `ChartContainer` (`shadcn/ui`) |
| **Objeto e conferência PNCP** | [views/compra-detalhe](file:///home/sallein/Projects/anomaly/web/src/views/compra-detalhe/ui/compra-detalhe-page.tsx) + [entities/compra/ui/origem.tsx](file:///home/sallein/Projects/anomaly/web/src/entities/compra/ui/origem.tsx) | Texto integral do objeto contratado, pistas de revisão e links oficiais PNCP/Compras.gov.br |
| **Simulador lúdico do IQR** | [views/como-calculamos](file:///home/sallein/Projects/anomaly/web/src/views/como-calculamos/ui/como-calculamos-page.tsx) + [simulador-iqr.tsx](file:///home/sallein/Projects/anomaly/web/src/components/simulador-iqr.tsx) + [comparador-media-iqr.tsx](file:///home/sallein/Projects/anomaly/web/src/components/comparador-media-iqr.tsx) | Slider interativo da regra IQR, simulação de `n < 10` e comparação Média vs. Mediana |
| **Auditoria das fontes e lotes** | [views/fonte-dos-dados](file:///home/sallein/Projects/anomaly/web/src/views/fonte-dos-dados/ui/fonte-dos-dados-page.tsx) + [lote-fonte-card.tsx](file:///home/sallein/Projects/anomaly/web/src/components/lote-fonte-card.tsx) | Cards ao vivo dos lotes no banco, aproveitamento por classe e referências oficiais |

---

## 6. Fluxo de Paginação ("Ver mais") e Carregamento

```mermaid
sequenceDiagram
    participant U as Usuário
    participant N as Next.js (/ocorrencias SSR)
    participant B as FastAPI (/api/v1/ocorrencias)
    participant DB as PostgreSQL (Neon)

    U->>N: Acessa /ocorrencias?categoria=todas
    N->>B: GET ?limit=20&offset=0
    B->>DB: COUNT(*) + SELECT LIMIT 20 OFFSET 0
    DB-->>B: 20 linhas + total (662)
    B-->>N: 200 OK (JSON + X-Total-Count: 662)
    N-->>U: Renderiza 20 linhas + "Ver mais (+20)"

    U->>N: Clica em "Ver mais (+20)" (Client)
    N->>B: GET ?limit=20&offset=20
    B-->>N: 200 OK (próximos 20 itens)
    N-->>U: Anexa linhas à tabela sem recarregar
```

---

## 7. Modelo de Dados (PostgreSQL)

```mermaid
erDiagram
    LOTE ||--o{ REGISTRO : "contém"
    LOTE ||--o{ AVALIACAO : "origina"
    REGISTRO ||--o| AVALIACAO : "avaliado em"
    AVALIACAO ||--o{ AVALIACAO_COMPARAVEL : "usa"
    REGISTRO ||--o{ AVALIACAO_COMPARAVEL : "referenciado em"

    LOTE {
        serial id PK
        text categoria
        text nome_categoria
        text unidade_comparacao
        text codigo_tipo
        int catmat
        text sha256
        date extraido_em
        int total_unico
    }
    REGISTRO {
        int lote_id PK,FK
        text id_compra_item PK
        date data_compra
        text uf
        text municipio
        text nome_orgao
        numeric preco_unitario
        numeric preco_normalizado
        text classe
        text origem_status
        text numero_controle_pncp
        jsonb bruto
    }
    AVALIACAO {
        serial id PK
        int lote_id FK
        text id_compra_item FK
        text versao_regra
        text grupo
        int n
        numeric q1
        numeric mediana
        numeric q3
        numeric iqr
        numeric limite
        numeric preco_observado
        text situacao
    }
```
