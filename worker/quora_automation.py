from __future__ import annotations

import asyncio
import re
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import quote_plus, urljoin, urlparse, urlunparse

from playwright.async_api import BrowserContext, Page, TimeoutError as PlaywrightTimeoutError, async_playwright

from worker.database import DATA_DIR

VIEW_PATTERN = re.compile(r"(?P<number>\d[\d,.]*\.?\d*)\s*(?P<suffix>[KMB])?\s+views?", re.IGNORECASE)
BLOCKED_PATHS = ("/profile/", "/topic/", "/search", "/notifications", "/settings", "/about/")


@dataclass(frozen=True)
class QuoraQuestion:
    title: str
    url: str
    views: int
    answer_urls: tuple[str, ...] = field(default_factory=tuple)
    space_urls: tuple[str, ...] = field(default_factory=tuple)


def parse_view_count(text: str) -> int:
    matches = list(VIEW_PATTERN.finditer(text.replace("\u00a0", " ")))
    if not matches:
        return 0
    values: list[int] = []
    multipliers = {"": 1, "K": 1_000, "M": 1_000_000, "B": 1_000_000_000}
    for match in matches:
        number = float(match.group("number").replace(",", ""))
        values.append(int(number * multipliers[(match.group("suffix") or "").upper()]))
    return max(values)


def canonical_quora_url(raw_url: str) -> str:
    parsed = urlparse(raw_url)
    return urlunparse(("https", "www.quora.com", parsed.path.rstrip("/"), "", "", ""))


def is_question_candidate(url: str, text: str) -> bool:
    parsed = urlparse(url)
    if parsed.netloc not in {"www.quora.com", "quora.com"}:
        return False
    if any(blocked in parsed.path.lower() for blocked in BLOCKED_PATHS):
        return False
    return len(parsed.path.strip("/").split("/")) >= 1 and (text.strip().endswith("?") or "question" in url.lower())


async def _dismiss_dialogs(page: Page) -> None:
    for selector in (
        'button[aria-label="Close"]',
        'button:has-text("Not now")',
        '[role="dialog"] button:has-text("Close")',
    ):
        locator = page.locator(selector).first
        if await locator.count():
            try:
                await locator.click(timeout=1_500)
            except PlaywrightTimeoutError:
                pass


async def _apply_most_viewed_filter(page: Page) -> bool:
    controls = page.locator('button, [role="button"], [role="option"]')
    for label in ("Most Viewed", "Most viewed", "Views"):
        option = controls.filter(has_text=re.compile(rf"^{re.escape(label)}$", re.IGNORECASE)).first
        if await option.count():
            try:
                await option.click(timeout=2_500)
                await page.wait_for_timeout(1_000)
                return True
            except PlaywrightTimeoutError:
                continue
    return False


async def _collect_search_links(page: Page) -> list[str]:
    await page.wait_for_timeout(1_500)
    for _ in range(4):
        await page.mouse.wheel(0, 1_300)
        await page.wait_for_timeout(600)
    links = await page.locator('a[href]').evaluate_all(
        """
        (anchors) => anchors.map((anchor) => ({
          href: anchor.href,
          text: (anchor.innerText || anchor.textContent || '').trim()
        }))
        """
    )
    seen: set[str] = set()
    candidates: list[str] = []
    for link in links:
        href = str(link.get("href", ""))
        text = str(link.get("text", ""))
        if is_question_candidate(href, text):
            canonical = canonical_quora_url(href)
            if canonical not in seen:
                seen.add(canonical)
                candidates.append(canonical)
    return candidates[:35]


async def _read_question(page: Page, url: str) -> QuoraQuestion | None:
    try:
        await page.goto(url, wait_until="domcontentloaded", timeout=30_000)
        await _dismiss_dialogs(page)
        await page.wait_for_timeout(900)
    except PlaywrightTimeoutError:
        return None

    title_locator = page.locator('h1, [role="heading"][aria-level="1"], [data-testid="question_title"]').first
    title = (await title_locator.inner_text()).strip() if await title_locator.count() else ""
    if not title:
        title = (await page.title()).removesuffix(" - Quora").strip()

    view_texts = await page.locator('span:has-text("view"), div:has-text("views")').all_inner_texts()
    views = max((parse_view_count(text) for text in view_texts), default=0)
    if views < 1_000:
        return None

    hrefs = await page.locator('a[href]').evaluate_all("anchors => anchors.map(anchor => anchor.href)")
    answer_urls: list[str] = []
    space_urls: list[str] = []
    for href_value in hrefs:
        href = urljoin("https://www.quora.com", str(href_value))
        path = urlparse(href).path
        if "/answer/" in path and href not in answer_urls:
            answer_urls.append(canonical_quora_url(href))
        if (path.startswith("/q/") or path.startswith("/spaces/")) and href not in space_urls:
            space_urls.append(canonical_quora_url(href))
    return QuoraQuestion(title=title, url=url, views=views, answer_urls=tuple(answer_urls[:10]), space_urls=tuple(space_urls[:5]))


async def research_quora(keyword: str) -> tuple[list[QuoraQuestion], list[tuple[str, str, str]]]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    profile_path = Path(DATA_DIR, "playwright-profile")
    async with async_playwright() as playwright:
        context: BrowserContext = await playwright.chromium.launch_persistent_context(
            str(profile_path),
            headless=True,
            viewport={"width": 1365, "height": 900},
            locale="en-US",
        )
        try:
            search_page = await context.new_page()
            search_url = f"https://www.quora.com/search?q={quote_plus(keyword)}&type=question"
            await search_page.goto(search_url, wait_until="domcontentloaded", timeout=30_000)
            await _dismiss_dialogs(search_page)
            await _apply_most_viewed_filter(search_page)
            candidates = await _collect_search_links(search_page)
            qualified: list[QuoraQuestion] = []
            for candidate in candidates:
                result = await _read_question(search_page, candidate)
                if result is not None:
                    qualified.append(result)
                if len(qualified) >= 12:
                    break
                await asyncio.sleep(1.2)
            qualified.sort(key=lambda item: item.views, reverse=True)
            selected = qualified[:5]

            engagement: list[tuple[str, str, str]] = []
            seen: set[tuple[str, str]] = set()
            for question in selected:
                for space_url in question.space_urls:
                    key = ("space_follow", space_url)
                    if key not in seen and sum(1 for item in engagement if item[0] == "space_follow") < 5:
                        seen.add(key)
                        engagement.append(("space_follow", f"Relevant Space for {keyword}", space_url))
                for answer_url in question.answer_urls:
                    key = ("answer_upvote", answer_url)
                    if key not in seen and sum(1 for item in engagement if item[0] == "answer_upvote") < 10:
                        seen.add(key)
                        engagement.append(("answer_upvote", question.title, answer_url))
            return selected, engagement
        finally:
            await context.close()
