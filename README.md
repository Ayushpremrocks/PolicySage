<div align="center">

<img src="frontend/public/favicon.svg" width="72" alt="PolicySage logo" />

# PolicySage

**Agentic RAG for Indian insurance: ask in plain English, and check every answer against the policy itself.**

![Python](https://img.shields.io/badge/Python-3.11-27272a?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-27272a?logo=fastapi&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph-27272a?logo=langchain&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-27272a?logo=googlegemini&logoColor=white)
![React](https://img.shields.io/badge/React_19-27272a?logo=react&logoColor=white)
![Neon](https://img.shields.io/badge/Neon_Postgres-27272a?logo=postgresql&logoColor=white)
![Modal](https://img.shields.io/badge/Modal-27272a)

[Live demo](https://ayushpremrocks--policysage-web.us-east.modal.run) · [Architecture](docs/architecture.md) · [Setup and deployment guide](docs/setup.md)

</div>

---

Insurance policies are long, dense and easy to misread. PolicySage is a conversational assistant that searches published policy documents, **grades whether the evidence actually answers the question**, and replies with numbered citations linking to the excerpt, page and original PDF. When the evidence isn't there, it says so, asks for missing details, or researches selected official websites, rather than guessing.

Admins get a document workflow to upload, review, publish, replace and withdraw policy PDFs. Only published revisions are ever searched.

## Features

| | |
| --- | --- |
| **Adaptive research with LangGraph** | Routes each question using conversation context, splits complex questions into focused searches, and picks a research path based on the evidence. |
| **Hybrid retrieval** | pgvector dense search and BM25 keyword search in Neon Postgres, fused with reciprocal rank fusion and reranked by a MiniLM cross-encoder. |
| **Evidence grading and bounded retries** | Gemini grades passages before answering. If they fall short, it can search official sources and rewrite the query, within retry and token limits. |
| **Inspectable citations** | Answers link to numbered sources with excerpts and page numbers. Citation IDs are validated against the evidence the model received. |
| **Clarifies instead of assuming** | Asks for missing details (insurer, plan) or explains the evidence gap. Research stages stream live to the UI. |
| **Document lifecycle** | Upload, review, approve, replace, retry and withdraw PDFs. Only eligible published revisions are used for new searches. |
| **Operational controls** | Postgres-backed quotas and concurrency locks, request and token budgets, PII redaction for web queries, structured logs, optional LangSmith tracing. |
| **Interface** | Minimal light and dark themes, a source side panel on desktop and a drawer on mobile, copy-to-clipboard answers. |

## Try it

Open the **[live demo](https://ayushpremrocks--policysage-web.us-east.modal.run)** and ask something like:

- *How do cashless and reimbursement claims differ?*
- *How can I complain to IRDAI if my insurer doesn't resolve my complaint?*
- *Will my health insurance cover my upcoming surgery?* (watch it ask for details)

The app scales to zero when idle, so the first request after a quiet period takes about a minute while it starts.

## How it works

```mermaid
flowchart LR
  U["React UI"] --> A["FastAPI"]
  A --> R{"LangGraph router"}
  R -->|direct / needs details| G["Direct reply or clarification"]
  R -->|policy research| D["Decompose question"]
  D --> H["Hybrid retrieval<br/>pgvector + BM25 → RRF → reranker"]
  H --> E{"Grade evidence"}
  E -->|sufficient| C["Gemini answer<br/>validated citations"]
  E -->|weak| W["Official-source web search<br/>or query rewrite"]
  W --> E
  C --> U
  G --> U

  subgraph Ingestion ["Background ingestion"]
    P["Admin uploads PDF"] --> S[("Neon Object Storage")]
    P --> Q[("Neon Postgres<br/>revisions + jobs")]
    Q --> K["Docling parse → chunk → Gemini embeddings"]
    K --> V[("kb_chunks<br/>pgvector + BM25 index")]
  end
  V -.-> H
```

1. The React UI sends a question to FastAPI, and LangGraph decides whether to answer directly, ask for details, or research.
2. Research queries run dense and BM25 search over eligible policy revisions; results are fused, reranked and graded.
3. If evidence is weak and web search is enabled, it researches selected official websites, regrades, and may rewrite the query. It then answers with validated citation IDs, or explains the gap.
4. Admin uploads are stored in Neon Object Storage and registered in Postgres. A separate worker parses them with Docling, chunks and embeds them with Gemini, and verifies the index before publishing.

See [docs/architecture.md](docs/architecture.md) for the full component diagram.

## Tech stack

| Area | Tools |
| --- | --- |
| Interface | React 19, Tailwind CSS, Radix UI, `next-themes` (light/dark) |
| API and agent | FastAPI with streamed events, LangGraph, Google Gemini (`gemini-flash-lite-latest` by default) |
| Retrieval | pgvector, Neon `lakebase_text` BM25, reciprocal rank fusion, MiniLM cross-encoder |
| Ingestion | Docling, semantic chunking, `gemini-embedding-001` (1,536 dimensions) |
| Data | Neon Postgres (revisions, jobs, passages, vectors), Neon Object Storage (original PDFs) |
| Deployment | Modal (web app + ingestion every 15 minutes), Docker for self-hosting |
| Optional | Tavily or Brave web search, LangSmith tracing |

Everything runs on free tiers: Gemini API, Neon Free plan (Postgres and 5 GB of object storage), and Modal's monthly credits.

## Run it locally

You need Python 3.11, [uv](https://docs.astral.sh/uv/), Node.js 22 and Yarn 1.22.22, plus a [Google AI Studio](https://aistudio.google.com/) API key and a [Neon](https://neon.com/) project. The [setup guide](docs/setup.md) explains every setting.

```powershell
git clone https://github.com/Ayushpremrocks/PolicySage
cd PolicySage
Copy-Item .env.example .env
# Fill in .env: GOOGLE_API_KEY, Neon database and storage values, admin password; set APP_ENV=development.
uv sync --locked --python 3.11
yarn --cwd frontend install --frozen-lockfile
yarn --cwd frontend build
uv run --locked python -m app.ingestion init
uv run --locked python -m uvicorn app.main:app --no-access-log --host 127.0.0.1 --port 8000
```

In a second terminal, start the ingestion worker:

```powershell
uv run --locked python -m app.ingestion worker --watch
```

Open [localhost:8000](http://127.0.0.1:8000/) to chat and [localhost:8000/admin](http://127.0.0.1:8000/admin) to upload a PDF. Wait until a document shows as published before asking about it.

<details>
<summary><b>Neon setup in brief</b></summary>

```powershell
npm i -g neon@latest
neon init            # links this folder to your Neon project
neon deploy --env .env   # creates the policysage-docs bucket from neon.ts and pulls DATABASE_URL* and AWS_* values
```

Copy the pulled `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` into the matching `KB_S3_*` settings and set `KB_S3_BUCKET=policysage-docs`. `KB_DATABASE_URL` can stay empty: the app falls back to Neon's direct `DATABASE_URL_UNPOOLED`.

</details>

## Deploy to Modal

```powershell
python -m modal secret create PolicySage --from-dotenv .env --force
python -m modal deploy modal_app.py
```

Modal runs the web app and a scheduled ingestion function from `Dockerfile.modal`. After changing `.env`, update the secret and redeploy (or restart the running container) so the app picks up the new values. Docker instructions are in the [setup guide](docs/setup.md).

## Project structure

```
app/
  api/             FastAPI routes: chat (streamed), admin documents and jobs
  rag/             LangGraph workflow, retrieval, reranking, web search, answer cache
  ingestion/       Worker, Docling parsing, chunking, indexing, CLI (init / worker)
  infrastructure/  Gemini embeddings, pgvector + BM25 store, object storage
  services/        Document lifecycle, request limits, audit log
  core/ db/        Settings, token budgets, observability, schema
frontend/src/
  pages/           Chat, About and Admin pages
  components/      Chat UI (ps/), admin tables and dialogs, Radix-based UI kit
tests/             Python unit tests
modal_app.py       Modal deployment · neon.ts: Neon services (Postgres + bucket)
```

## Testing

```powershell
uv run --locked python -m unittest discover -s tests -v
yarn --cwd frontend test --watchAll=false
```

The tests cover routing, citation validation, access controls, quota handling, and document publication and recovery. Retrieval relevance and answer correctness need separate evaluation.

## Limitations

Generated answers can be wrong or incomplete. Policy terms depend on the product and revision, so verify important details against the applicable original policy. PolicySage is not financial or legal advice. On Gemini's free tier, requests can occasionally fail when Google's models are under heavy load; retrying usually works.

---

<div align="center">

Built by [@Ayushpremrocks](https://github.com/Ayushpremrocks)

</div>
