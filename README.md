# vQM — Quora Marketing Engine Architecture & Guide

> **Smarketers Off-Page Suite** — Local-first hybrid application featuring a Next.js frontend paired with a Python FastAPI backend worker that automates Quora research via Playwright Python, ranks high-view questions, generates 300–500 word expert answer drafts, and enforces an operator review gate before publishing.

---

## 🏗️ System Architecture Overview

```mermaid
flowchart TD
    User([User Input: Keyword + Target URL]) --> NextUI[Next.js Dashboard UI - Port 3000]
    NextUI -->|API Proxy: src/lib/worker-api.ts| NextAPI[Next.js API Proxy Routes]
    NextAPI -->|HTTP REST localhost| FastWorker[Python FastAPI Worker - worker/main.py]
    
    subgraph FastAPI Background Lifespan
        FastWorker --> InitDB[worker/database.py - Init SQLite]
        FastWorker --> AsyncQueue[worker/pipeline.py - run_queue Loop]
    end
    
    subgraph Playwright Scraper & Question Ranking
        AsyncQueue --> Playwright[quora_automation.py - Playwright Python]
        Playwright -->|Search Quora & Extract DOM| QuestionList[Raw Quora Question List]
        QuestionList -->|Filter: Views >= 1000| FilterViews[Filter 1000+ View Questions]
        FilterViews -->|Rank Top 5| RankedTop5[Top 5 High-Intent Questions]
    end
    
    subgraph Expert Answer Generator
        RankedTop5 --> Gen[answer_generator.py - generate_answer]
        Gen -->|Structure 6 Paragraphs| Paragraphs[Draft Answer Construction]
        Paragraphs -->|Inject Contextual Link| LinkInject[Inject target_url into Paragraph 4]
        Paragraphs -->|Enforce 300-500 Word Bounds| BoundsCheck[Word Length Evaluator]
    end
    
    BoundsCheck --> SaveSQLite[(SQLite Database vqm.sqlite3)]
    SaveSQLite --> HumanGate[Human Operator Review Gate - Manual Publish]
```

---

## 🔍 Process Architecture & Engine Internals

### 1. Dual-Process Architecture
- **Frontend (Port 3000)**: Next.js 16 App Router UI providing campaign tracking and review interface.
- **Backend Worker**: Python FastAPI service running locally with strict CORS middleware allowing requests only from `http://localhost:3000`.
- **FastAPI Lifespan Manager**: Starts an asynchronous background task `run_queue(stop_event)` upon launch and cleanly shuts down worker threads when SIGINT is received.

### 2. Quora Playwright Automation (`worker/quora_automation.py`)
- Launches Playwright Python in Chromium context.
- Searches Quora for campaign keywords and parses DOM question cards.
- Extracts question titles, target URLs, and view counts.
- Filters out low-visibility questions (< 1,000 views) and selects the top 5 highest-view opportunities per keyword.

### 3. Structured Answer Generation Engine (`worker/answer_generator.py`)
`generate_answer()` builds a 6-paragraph educational answer based on proven copywriting frameworks:
```python
def generate_answer(*, question: str, keyword: str, target_url: str, views: int) -> str:
    # Paragraph 1: Decision framework definition
    # Paragraph 2: Baseline test calculation & 150% lift example
    # Paragraph 3: Checklist & view count demand signal ({views:,} views)
    # Paragraph 4: Worked example & contextual link placement ("the guide at {target_url}...")
    # Paragraph 5: Review gate & quality standard
    # Paragraph 6: ROI measurement model
```
- **Word Count Enforcement**: Dynamically appends context if under 300 words, or truncates at 495 words if over 500 words.

### 4. Operator Review Gate
- **No Unsafe Auto-Posting**: All research data, question links, and answer drafts are persisted to SQLite (`data/vqm.sqlite3`) as review tasks.
- Operators review, edit, and approve drafts within the Next.js dashboard before taking any publishing action.

---

## 📊 Tech Stack

- **Frontend**: Next.js 16 (App Router), React, TypeScript, Tailwind CSS
- **Backend**: Python 3.11+, FastAPI, Uvicorn, Pydantic v2
- **Automation**: Playwright Python (`playwright`)
- **Database**: SQLite3 (`worker/database.py`)

---

## 🚀 Running Locally

```bash
# 1. Start Python Worker
cd worker
python -m venv .venv
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
playwright install chromium
uvicorn worker.main:app --reload --port 8000

# 2. Start Next.js Frontend (in root)
npm install
npm run dev

# Open in browser
http://localhost:3000
```

---

## 🌐 Part of Smarketers Off-Page Suite
vQM is part of the Smarketers Off-Page Suite — open-source, local-first marketing applications designed for privacy, speed, and reliability without SaaS dependencies.
