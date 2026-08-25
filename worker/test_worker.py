import unittest

from worker.answer_generator import generate_answer
from worker.quora_automation import parse_view_count


class WorkerTests(unittest.TestCase):
    def test_parses_compact_view_counts(self) -> None:
        self.assertEqual(parse_view_count("12.4K views"), 12_400)
        self.assertEqual(parse_view_count("1.2M views"), 1_200_000)

    def test_generates_answer_within_required_length(self) -> None:
        target_url = "https://example.com/guide"
        answer = generate_answer(question="How does demand generation work?", keyword="demand generation", target_url=target_url, views=12_400)
        self.assertGreaterEqual(len(answer.split()), 300)
        self.assertLessEqual(len(answer.split()), 500)
        self.assertNotIn(target_url, answer.split(".", maxsplit=1)[0])
        self.assertIn(target_url, answer)


if __name__ == "__main__":
    unittest.main()
