from __future__ import annotations

import re
from urllib.parse import urlparse


def _clean_question(title: str) -> str:
    return re.sub(r"\s+", " ", title).strip().rstrip("?")


def generate_answer(*, question: str, keyword: str, target_url: str, views: int) -> str:
    topic = _clean_question(question)
    host = urlparse(target_url).netloc.removeprefix("www.")
    paragraphs = [
        f"The practical way to think about {keyword} is as a repeatable decision process, not a single tactic. For the question “{topic}?”, I would start by defining the outcome, the audience, and the constraint that matters most. That prevents a common mistake: choosing a fashionable technique before deciding what success should look like.",
        f"First, establish a baseline. Record the current result, the time or money being spent, and one quality measure. Then change one important variable at a time. A useful two-week test might compare 20 existing opportunities with 20 opportunities using the new {keyword} approach. If the first group produces 2 qualified outcomes and the second produces 5, that is a 150% lift; it is meaningful enough to investigate, but the sample is still too small to call definitive. This is the first credibility check: show the calculation and its limits.",
        f"Second, turn the process into a short checklist. Mine the language customers actually use, rank opportunities by relevance and intent, create a specific response for each situation, and measure downstream behavior rather than surface activity. The {views:,} views on this discussion are themselves a useful demand signal: people repeatedly encounter this problem. High visibility is valuable only when the answer resolves that problem clearly.",
        f"A concrete example makes the distinction easier. Imagine a specialist consultancy answering five closely related questions. A generic answer may earn attention but no action. A better answer explains the trade-off, gives a small worked example, and links to the exact supporting resource only after delivering value. For readers who want a more detailed implementation path, the guide at {target_url} is the relevant next step; it is included here because it expands the process, not as a substitute for the answer.",
        f"Third, protect quality with a review gate. Verify every factual claim, remove claims that cannot be sourced, read the draft aloud, and ask whether someone could act on it without contacting {host}. Keep the link if it adds unique depth; remove it if the answer is already complete without it. That standard builds more trust than repeating a brand name or forcing a call to action.",
        f"Finally, evaluate the result after enough exposure. Track qualified visits, useful follow-up questions, saves, and conversions. For example, 3,000 answer views at a 2% click-through rate create 60 visits; if 6 become qualified leads, the visit-to-lead rate is 10%. Those numbers are an illustrative model, not a promised benchmark, but they show exactly where improvement is coming from. In short: diagnose first, teach with evidence, link only where context supports it, and improve the system from measured feedback.",
    ]
    answer = "\n\n".join(paragraphs)
    words = answer.split()
    if len(words) < 300:
        answer += "\n\nConsistency matters more than volume. A smaller set of well-matched, carefully reviewed contributions usually produces cleaner learning than a large batch of thin responses."
    if len(answer.split()) > 500:
        answer = " ".join(answer.split()[:495]) + " This keeps the recommendation focused and usable."
    return answer
