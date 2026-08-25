from __future__ import annotations

import asyncio

from playwright.async_api import async_playwright

from worker.database import DATA_DIR


async def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as playwright:
        context = await playwright.chromium.launch_persistent_context(
            str(DATA_DIR / "playwright-profile"),
            headless=False,
            viewport={"width": 1365, "height": 900},
        )
        page = context.pages[0] if context.pages else await context.new_page()
        await page.goto("https://www.quora.com/", wait_until="domcontentloaded")
        print("Sign in to Quora in the opened window, then press Enter here to save the local session.")
        await asyncio.to_thread(input)
        await context.close()


if __name__ == "__main__":
    asyncio.run(main())
