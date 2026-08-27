# vQM — Quora Marketing Engine Architecture & Strategy Guide

> **Smarketers Off-Page Suite** — Local-first hybrid application featuring a Next.js frontend paired with a Python FastAPI backend worker that automates Quora research via Playwright Python, ranks high-view questions, generates 300–500 word expert answer drafts, and enforces an operator review gate before publishing.

---

## 🤖 Automation Matrix: Automated vs. Human Operator Boundaries

To strictly comply with Quora's Spam & Moderation Policies and prevent shadowbans or account terminations, vQM enforces an **Operator Review Gate**:

```
┌─────────────────────────────────────────────────────────┬─────────────────────────────────────────────────────────┐
│ ⚡ 100% AUTOMATED BY vQM ENGINE                        │ 👤 HUMAN OPERATOR GATEWAY & REVIEW GATE                 │
├─────────────────────────────────────────────────────────┼─────────────────────────────────────────────────────────┤
│ • Playwright Python Quora keyword search & DOM scraping │ • Entering target brand URLs & primary campaign keywords│
│ • View count parsing & filtering (>= 1,000 views)       │ • Reviewing generated 300–500 word answer drafts        │
│ • Ranking top 5 high-intent question opportunities      │ • Fact-checking claims & adjusting brand voice          │
│ • 6-paragraph structured answer generation              │ • Approving drafts at the Operator Review Gate          │
│ • Contextual link placement ("the guide at {url}...")   │ • Manually submitting approved answers on Quora         │
│ • Word length enforcement (300–500 words)               │ • Monitoring Quora answer upvotes, views, and CTR       │
└─────────────────────────────────────────────────────────┴─────────────────────────────────────────────────────────┘
```

---

## 🎯 Intricate Quora Marketing Strategy Playbook

### 1. High-Intent Question Selection Criteria
Quora answers rank on Google Page 1 for high-volume informational searches. Target questions must satisfy three criteria:
- **View Count Threshold**: Minimum **1,000+ total views** (vQM filters below this automatically).
- **Search Intent Alignment**: Focus on "How to", "Best tools for", or "What is the difference between" questions.
- **Top 5 Ranking**: vQM ranks discovered questions by view count and selects the top 5 opportunities per campaign.

### 2. The 6-Paragraph Answer Framework (`generate_answer`)
`answer_generator.py` constructs answers using a proven conversion framework:
1. **Paragraph 1 (Decision Framework)**: Frames the topic as a repeatable decision process rather than a single tactic.
2. **Paragraph 2 (Baseline Test Calculation)**: Demonstrates technical authority with a worked baseline comparison (e.g. 150% lift model).
3. **Paragraph 3 (Checklist & Demand Signal)**: References the question's view count as a validated demand signal.
4. **Paragraph 4 (Contextual Link Placement)**: Solves the problem completely, then links to your resource as an optional deeper guide (*"the guide at {target_url} is the relevant next step"*).
5. **Paragraph 5 (Review Gate Quality Standard)**: Reinforces factual verification standards.
6. **Paragraph 6 (ROI & Measurement Model)**: Provides an illustrative traffic-to-lead calculation (e.g. 3,000 views → 60 visits → 6 leads).

### 3. Link Safety & Anti-Shadowban Rules
- **No Direct Homepage / Affiliate Links**: Always link to an educational pillar resource page.
- **Provide 100% Value First**: The answer must be completely self-contained and valuable even if the reader never clicks the link.
- **Zero Auto-Posting**: Auto-posting scripts trigger Quora's automated spam detection immediately. Human operator submission guarantees 100% safety.

---

## 🏗️ End-to-End System Architecture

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

## 💻 Code Internals & Technical Deep Dive

### 1. Dual-Process Architecture
- **Frontend (Port 3000)**: Next.js 16 App Router UI providing campaign tracking and review interface.
- **Backend Worker**: Python FastAPI service running locally with strict CORS middleware allowing requests only from `http://localhost:3000`.

### 2. Quora Playwright Automation (`worker/quora_automation.py`)
Parses Quora DOM cards for question titles, URLs, and view counts, selecting the top 5 opportunities with 1,000+ views.

### 3. Structured Answer Generator (`worker/answer_generator.py`)
Enforces 300–500 word bounds, injecting contextually formatted target URLs and formatted view counts.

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
