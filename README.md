# 🧠 NeuroBuddy — Proactive RAG Assistant

An open-source, multi-tenant, agentic RAG system that ingests documents and acts as a proactive personal assistant — tailored per profession.

## Architecture

```
apps/
├── ui-web/          # Vite + React + Clerk
├── api-core/        # Node.js + Express MVC + BullMQ
└── python-parser/   # FastAPI + Docling + Pandas

packages/
└── shared-types/    # TypeScript types shared across apps

docker-compose.yml   # Qdrant + Redis + Postgres
```

## Quick Start

```bash
# 1. Install everything
make setup

# 2. Fill in your API keys
cp .env.example .env
# Edit .env — set OPENAI_API_KEY, CLERK keys, VOYAGE_API_KEY (for lawyers)

# 3. Start infrastructure
make infra

# 4. Run services (each in a separate terminal)
make dev-parser   # FastAPI on :8000
make dev-api      # Express on :3001
make dev-ui       # Vite on :5173
```

## Profession Presets & Embedding Strategy

| Profession | Embedding Model | Dimensions | Temperature |
|---|---|---|---|
| 🎓 Student | text-embedding-3-small | 1536 | 0.7 |
| 👩‍🏫 Teacher | text-embedding-3-large | 3072 | 0.5 |
| 👨‍💻 Developer | text-embedding-3-large | 3072 | 0.2 |
| 🧾 Accountant | text-embedding-3-large | 3072 | 0.2 |
| ⚖️ Lawyer | **voyage-law-2** (VoyageAI) | 1024 | 0.1 |
| 👥 HR | text-embedding-3-large | 3072 | 0.4 |
| 🩺 Doctor | text-embedding-3-large | 3072 | 0.2 |
| 🔬 Researcher | text-embedding-3-large | 3072 | 0.5 |
| 📊 Financial Analyst | text-embedding-3-large | 3072 | 0.2 |
| ⚙️ Custom (Pro) | user-defined | user-defined | user-defined |

**Qdrant Strategy:** One collection per embedding model type (`nb_text_embedding_3_small`, `nb_text_embedding_3_large`, `nb_voyage_law_2`) with userId payload filtering for multi-tenant isolation.

## Supported File Types

PDF · TXT · DOCX · XLSX · PPT · CSV

## Roadmap

- [x] Step 1: Monorepo scaffold
- [ ] Step 2: `/parse` endpoint + ingestion pipeline end-to-end
- [ ] Step 3: Qdrant collection setup + embedding
- [ ] Step 4: Proactive reminders from extracted dates
- [ ] Step 5: Full chat UI with profession selector