from __future__ import annotations

import sqlite3
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import Iterator

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
DB_PATH = DATA_DIR / "vqm.sqlite3"


def utc_now() -> str:
    return datetime.now(UTC).isoformat()


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH, timeout=30)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA journal_mode = WAL")
    try:
        yield connection
        connection.commit()
    finally:
        connection.close()


def initialize_database() -> None:
    statements = (
        """
        CREATE TABLE IF NOT EXISTS campaigns (
            id TEXT PRIMARY KEY,
            keyword TEXT NOT NULL,
            target_url TEXT NOT NULL,
            stage TEXT NOT NULL DEFAULT 'queued',
            progress INTEGER NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),
            error TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
            title TEXT NOT NULL,
            url TEXT NOT NULL,
            views INTEGER NOT NULL CHECK(views >= 0),
            answer TEXT NOT NULL,
            word_count INTEGER NOT NULL,
            status TEXT NOT NULL DEFAULT 'drafted',
            UNIQUE(campaign_id, url)
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
            message TEXT NOT NULL,
            level TEXT NOT NULL DEFAULT 'info',
            created_at TEXT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS engagement_tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
            task_type TEXT NOT NULL CHECK(task_type IN ('space_follow', 'answer_upvote')),
            label TEXT NOT NULL,
            url TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'review_required',
            UNIQUE(campaign_id, task_type, url)
        )
        """,
        "CREATE INDEX IF NOT EXISTS idx_campaigns_stage_created ON campaigns(stage, created_at)",
        "CREATE INDEX IF NOT EXISTS idx_questions_campaign_views ON questions(campaign_id, views DESC)",
        "CREATE INDEX IF NOT EXISTS idx_events_campaign_id ON events(campaign_id, id)",
        "CREATE INDEX IF NOT EXISTS idx_engagement_campaign_status ON engagement_tasks(campaign_id, status)",
    )
    with connect() as database:
        for statement in statements:
            database.execute(statement)
        database.execute(
            "UPDATE campaigns SET stage = 'queued', progress = 0, updated_at = ? WHERE stage IN ('searching', 'qualifying', 'drafting')",
            (utc_now(),),
        )
        database.execute("PRAGMA optimize")


def add_event(campaign_id: str, message: str, level: str = "info") -> None:
    with connect() as database:
        database.execute(
            "INSERT INTO events(campaign_id, message, level, created_at) VALUES (?, ?, ?, ?)",
            (campaign_id, message, level, utc_now()),
        )


def update_campaign(campaign_id: str, stage: str, progress: int, error: str | None = None) -> None:
    with connect() as database:
        database.execute(
            "UPDATE campaigns SET stage = ?, progress = ?, error = ?, updated_at = ? WHERE id = ?",
            (stage, progress, error, utc_now(), campaign_id),
        )


def campaign_to_dict(campaign_id: str) -> dict[str, object] | None:
    with connect() as database:
        campaign = database.execute("SELECT * FROM campaigns WHERE id = ?", (campaign_id,)).fetchone()
        if campaign is None:
            return None
        questions = database.execute(
            "SELECT id, title, url, views, answer, word_count, status FROM questions WHERE campaign_id = ? ORDER BY views DESC",
            (campaign_id,),
        ).fetchall()
        events = database.execute(
            "SELECT id, message, level, created_at FROM events WHERE campaign_id = ? ORDER BY id",
            (campaign_id,),
        ).fetchall()
    return {
        "id": campaign["id"],
        "keyword": campaign["keyword"],
        "targetUrl": campaign["target_url"],
        "stage": campaign["stage"],
        "progress": campaign["progress"],
        "error": campaign["error"],
        "createdAt": campaign["created_at"],
        "updatedAt": campaign["updated_at"],
        "questions": [
            {
                "id": row["id"],
                "title": row["title"],
                "url": row["url"],
                "views": row["views"],
                "answer": row["answer"],
                "wordCount": row["word_count"],
                "status": row["status"],
            }
            for row in questions
        ],
        "events": [
            {"id": row["id"], "message": row["message"], "level": row["level"], "createdAt": row["created_at"]}
            for row in events
        ],
    }
