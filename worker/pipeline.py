from __future__ import annotations

import asyncio
import sqlite3
from typing import Any

from worker.answer_generator import generate_answer
from worker.database import add_event, connect, update_campaign, utc_now
from worker.quora_automation import research_quora


def claim_next_campaign() -> sqlite3.Row | None:
    with connect() as database:
        database.execute("BEGIN IMMEDIATE")
        campaign = database.execute(
            "SELECT id, keyword, target_url FROM campaigns WHERE stage = 'queued' ORDER BY created_at LIMIT 1"
        ).fetchone()
        if campaign is not None:
            database.execute(
                "UPDATE campaigns SET stage = 'searching', progress = 10, updated_at = ? WHERE id = ?",
                (utc_now(), campaign["id"]),
            )
        return campaign


async def process_campaign(campaign: sqlite3.Row) -> None:
    campaign_id = str(campaign["id"])
    keyword = str(campaign["keyword"])
    target_url = str(campaign["target_url"])
    try:
        add_event(campaign_id, f'Searching Quora for “{keyword}”')
        questions, engagement = await research_quora(keyword)
        update_campaign(campaign_id, "qualifying", 40)
        add_event(campaign_id, f"Qualified {len(questions)} questions with at least 1,000 views", "success")
        if len(questions) < 5:
            raise RuntimeError(f"Only {len(questions)} public questions met the 1,000-view requirement. Refine the keyword or sign in through the saved browser profile.")

        update_campaign(campaign_id, "drafting", 62)
        add_event(campaign_id, "Generating 300–500 word expert drafts")
        with connect() as database:
            for question in questions:
                answer = generate_answer(question=question.title, keyword=keyword, target_url=target_url, views=question.views)
                database.execute(
                    """
                    INSERT INTO questions(campaign_id, title, url, views, answer, word_count, status)
                    VALUES (?, ?, ?, ?, ?, ?, 'drafted')
                    """,
                    (campaign_id, question.title, question.url, question.views, answer, len(answer.split())),
                )
            for task_type, label, url in engagement:
                database.execute(
                    "INSERT OR IGNORE INTO engagement_tasks(campaign_id, task_type, label, url) VALUES (?, ?, ?, ?)",
                    (campaign_id, task_type, label, url),
                )

        add_event(campaign_id, "Five contextual answers are ready for review", "success")
        add_event(campaign_id, "Relevant Spaces and answers were queued for operator review")
        update_campaign(campaign_id, "review_ready", 100)
    except Exception as error:
        message = str(error) or error.__class__.__name__
        update_campaign(campaign_id, "failed", 100, message)
        add_event(campaign_id, message, "error")


async def run_queue(stop_event: asyncio.Event) -> None:
    while not stop_event.is_set():
        campaign = await asyncio.to_thread(claim_next_campaign)
        if campaign is None:
            try:
                await asyncio.wait_for(stop_event.wait(), timeout=1.0)
            except TimeoutError:
                continue
        else:
            await process_campaign(campaign)
