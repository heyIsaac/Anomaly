<img width="1900" height="480" alt="Assinatura · fundo escuro" src="https://github.com/user-attachments/assets/286af221-c291-4ddf-9ce8-6cff78337554" />

# ANOMALY · Preços em Compras Públicas

Plataforma full stack do piloto **ANOMALY**: importação, classificação semântica, referência estadual por intervalo interquartil (`IQR`), conferência de origem no PNCP e visualização web interativa.

Documentação técnica detalhada (diagramas, FSD, fluxos e modelo de dados): **[docs/ARQUITETURA.md](docs/ARQUITETURA.md)**.

## Estrutura do Repositório

- `shared/` — Contratos e constantes compartilhados ([anomaly.json](shared/constants/anomaly.json), [contracts.ts](shared/ts/contracts.ts), [endpoints.ts](shared/ts/endpoints.ts)).
- `backend/` — Pacote Python 3.12+ (`uv`, FastAPI, `psycopg`, `pytest`), CLI `anomaly-import`, API `anomaly-api` e schema SQL em `backend/db/`.
- `web/` — Frontend Next.js 16 (App Router, Tailwind v4, `shadcn/ui`, Recharts) estruturado em **Feature-Sliced Design (FSD)**.
- `bancada/` — Scripts exploratórios pontuais.
- `dados/` — Extrações brutas do Compras.gov.br e caches do PNCP (não editar à mão).

## Como Rodar

### 1. Backend (API + CLI)

O backend carrega automaticamente `.env` ou `.env.neon` da raiz (ou usa o Postgres local do `docker-compose.yml` na porta `5433`):

```bash
cd backend
uv sync
uv run anomaly-api          # API FastAPI em http://127.0.0.1:8000 (/docs)
```

Para importar uma nova extração ou rodar os testes:

```bash
cd backend
uv run anomaly-import ../dados/2026-11-26-catmat-461506/br_all.json --uf RJ --extraido-em 2026-11-26
uv run pytest               # testes unitários + aceite (testes de carga exigem Postgres no ar)
```

### 2. Frontend (`web/`)

Configure `web/.env.local` apontando para a API (`NEXT_PUBLIC_API_URL=http://127.0.0.1:8000`) e suba o servidor Next.js:

```bash
cd web
pnpm install
pnpm dev                    # http://localhost:3000
```

### Rotas Principais

- `/` — Exploração inicial: categorias (`Gasolina comum`, `Papel A4`), alertas da amostra e gráfico de excesso percentual.
- `/ocorrencias` — Lista paginada (`20` por página com **Ver mais**) e filtros por categoria, situação, município e data da compra.
- `/compras/[id]` — Detalhe da compra com régua de quartis, série mensal (`Q1–Q3`), ranking de comparáveis, texto do objeto e conferência no PNCP.
- `/como-calculamos` — Explicação visual e simulador interativo da regra IQR (`iqr-superior-uf-365d-min10-v1`).
- `/fonte-dos-dados` — Cargas ativas no banco, aproveitamento por classe e fontes oficiais.
