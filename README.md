# vQM — Quora Marketing Engine

vQM is a local-first Quora research and answer-production workspace for the Smarketers Family Off Page Suite. It searches Quora with a real Chromium session, ranks accessible questions by view count, keeps five questions with at least 1,000 views, generates 300–500 word answer drafts, and stores the complete queue and URL history in SQLite.

The app deliberately keeps publishing, follows, and upvotes behind an operator review gate. It discovers relevant Space and answer URLs and stores them as review tasks, but it does not manufacture engagement or publish without a person confirming that an action is relevant and complies with Quora's current rules.

## Open-source foundations

This repository is built directly from the following free, open-source projects:

- [Next.js Boilerplate](https://github.com/ixartz/Next-js-Boilerplate) — the original Git history and Next.js App Router foundation.
- [shadcn/ui](https://github.com/shadcn-ui/ui) — locally owned accessible component source and design tokens.
- [Playwright for Python](https://github.com/microsoft/playwright-python) — Chromium automation and DOM interaction.

SQLite is part of Python's standard library; no cloud database or paid subscription is required.

## Architecture

- `src/app`: Next.js 16 App Router frontend and server-side API proxy routes.
- `src/components`: branded dashboard and local shadcn-style UI components.
- `worker/main.py`: FastAPI worker API and durable queue runner.
- `worker/quora_automation.py`: Playwright search, DOM extraction, filtering, and ranking.
- `worker/answer_generator.py`: deterministic expert-draft generator with contextual link placement and clearly labeled numerical examples.
- `data/vqm.sqlite3`: campaigns, questions, events, URL history, and engagement-review tasks.

The browser profile and SQLite database stay under `data/` and are ignored by Git.

## Requirements

- Node.js 20.9 or newer
- Python 3.11 or newer
- Git

## Fresh installation

Clone the requested frontend foundation and create a working branch:

```powershell
git clone https://github.com/ixartz/Next-js-Boilerplate.git vqm
cd vqm
git switch -c codex/vqm
```

Copy this vQM implementation over that checkout, or use this repository directly. The shadcn source workflow used by this project can be reproduced with:

```powershell
npx shadcn@latest init -d --base radix
```

Install frontend packages:

```powershell
npm install
```

Create and activate the Python environment:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r worker\requirements.txt
python -m playwright install chromium
```

Initialize SQLite:

```powershell
python -m worker.init_db
```

The schema is created automatically on worker startup as well, so this command is safe to repeat.

## Save an authenticated Quora session

Public pages can be researched without signing in when Quora exposes them. For more consistent access, save a local authenticated browser profile:

```powershell
python -m worker.login
```

Sign in in the Chromium window, return to the terminal, and press Enter. Credentials are handled by Quora in the browser and are never stored in the vQM database. Do not commit the `data/` directory.

## Run vQM

Open two PowerShell terminals from the project directory.

Terminal 1 — start the worker:

```powershell
.\.venv\Scripts\Activate.ps1
python -m uvicorn worker.main:app --host 127.0.0.1 --port 8000
```

Terminal 2 — start the dashboard:

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Enter a primary keyword and an HTTP or HTTPS target URL, then select **Get Started**. The dashboard polls the durable queue every 2.5 seconds and restores the latest campaign from local storage after a refresh.

If the worker uses another address, copy `.env.example` to `.env.local` and update `VQM_WORKER_URL`.

## Pipeline behavior

1. The API validates the keyword and target URL.
2. Playwright opens Quora search with the question filter and requests the “Most Viewed” control when it is present.
3. The worker extracts standard `a[href]`, heading, and visible view-count DOM nodes, visits candidates at a rate-limited pace, and sorts results by parsed views.
4. Only the top five accessible questions with at least 1,000 views continue.
5. Each draft is constrained to 300–500 words. The target link is inserted after the answer has established context, never in the opening sentence.
6. Each draft includes a visible demand signal plus two worked numerical examples. Illustrative numbers are explicitly identified as examples rather than presented as sourced benchmarks.
7. Relevant Spaces are written to `engagement_tasks` with `review_required` status.
8. Up to ten relevant answer permalinks are written to the same review queue. The operator decides whether following or upvoting is genuinely warranted.

When fewer than five public questions meet the view threshold, the campaign fails clearly instead of inventing results. Refine the keyword or save an authenticated browser session and start a new campaign.

## Validation

Run backend unit tests:

```powershell
python -m unittest worker.test_worker
```

Run frontend type checking and the production build:

```powershell
npm run check:types
npm run build-local
```

## Production notes

vQM is designed for a trusted single-user machine. For a shared deployment, add authenticated access to both services, CSRF protection, per-user browser profiles, encrypted secret storage, a job supervisor, and HTTPS before exposing either port. Quora's page structure and platform rules can change; the worker fails closed when required public DOM data is unavailable.

The generated drafts are review material, not claims of guaranteed performance. Verify facts, links, disclosure requirements, and platform policy before publishing.
