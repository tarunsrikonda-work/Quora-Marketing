from __future__ import annotations

import asyncio
import json
from pathlib import Path

from playwright.async_api import async_playwright


async def main() -> None:
    screenshot_path = Path(".artifacts/vqm-home.png").resolve()
    screenshot_path.parent.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(channel="msedge", headless=True)
        page = await browser.new_page(viewport={"width": 1440, "height": 1100})
        console_errors: list[str] = []
        page.on("console", lambda message: console_errors.append(message.text) if message.type == "error" else None)
        await page.goto("http://localhost:3000", wait_until="networkidle")
        results = {
            "title": await page.title(),
            "hasContent": len((await page.locator("body").inner_text()).strip()) > 300,
            "errorOverlay": await page.locator('[data-nextjs-dialog], .vite-error-overlay, #webpack-dev-server-client-overlay').count(),
            "keywordInput": await page.get_by_placeholder("Primary keyword").count(),
            "targetInput": await page.get_by_placeholder("https://yourbrand.com/resource").count(),
            "getStartedButton": await page.get_by_role("button", name="Get Started").count(),
            "consoleErrors": console_errors,
            "screenshot": str(screenshot_path),
        }
        await page.screenshot(path=str(screenshot_path), full_page=True)
        print(json.dumps(results, indent=2))
        await browser.close()
    if not results["hasContent"] or results["errorOverlay"] or results["keywordInput"] != 1 or results["targetInput"] != 1 or results["getStartedButton"] != 1 or results["consoleErrors"]:
        raise SystemExit(1)


if __name__ == "__main__":
    asyncio.run(main())
