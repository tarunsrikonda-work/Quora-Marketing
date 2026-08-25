from __future__ import annotations

import asyncio
import uuid
from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, HttpUrl, field_validator

from worker.database import add_event, campaign_to_dict, connect, initialize_database, utc_now
from worker.pipeline import run_queue


class CampaignCreate(BaseModel):
    keyword: str = Field(min_length=2, max_length=160)
    targetUrl: HttpUrl

    @field_validator("keyword")
    @classmethod
    def clean_keyword(cls, value: str) -> str:
        cleaned = " ".join(value.split())
        if len(cleaned) < 2:
            raise ValueError("Keyword must contain at least two characters")
        return cleaned


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    initialize_database()
    stop_event = asyncio.Event()
    queue_task = asyncio.create_task(run_queue(stop_event))
    yield
    stop_event.set()
    await queue_task


app = FastAPI(title="vQM worker", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:3000", "http://localhost:3000"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["content-type"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/campaigns")
def list_campaigns() -> list[dict[str, object]]:
    with connect() as database:
        campaign_ids = [row["id"] for row in database.execute("SELECT id FROM campaigns ORDER BY created_at DESC LIMIT 50")]
    return [campaign for campaign_id in campaign_ids if (campaign := campaign_to_dict(str(campaign_id))) is not None]


@app.post("/api/campaigns", status_code=201)
def create_campaign(payload: CampaignCreate) -> dict[str, object]:
    campaign_id = str(uuid.uuid4())
    timestamp = utc_now()
    with connect() as database:
        database.execute(
            """
            INSERT INTO campaigns(id, keyword, target_url, stage, progress, created_at, updated_at)
            VALUES (?, ?, ?, 'queued', 0, ?, ?)
            """,
            (campaign_id, payload.keyword, str(payload.targetUrl), timestamp, timestamp),
        )
    add_event(campaign_id, "Campaign added to the local queue", "success")
    campaign = campaign_to_dict(campaign_id)
    if campaign is None:
        raise HTTPException(status_code=500, detail="Campaign could not be created")
    return campaign


@app.get("/api/campaigns/{campaign_id}")
def get_campaign(campaign_id: uuid.UUID) -> dict[str, object]:
    campaign = campaign_to_dict(str(campaign_id))
    if campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return campaign


@app.get("/api/campaigns/{campaign_id}/engagement")
def get_engagement_tasks(campaign_id: uuid.UUID) -> list[dict[str, object]]:
    with connect() as database:
        rows = database.execute(
            "SELECT id, task_type, label, url, status FROM engagement_tasks WHERE campaign_id = ? ORDER BY task_type, id",
            (str(campaign_id),),
        ).fetchall()
    return [
        {"id": row["id"], "taskType": row["task_type"], "label": row["label"], "url": row["url"], "status": row["status"]}
        for row in rows
    ]
