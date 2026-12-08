import unittest

from barter_bot.ai_search import AiSearchClient
from barter_bot.listings_client import ListingsClient


class AiSearchDiagnosticsTests(unittest.TestCase):
    def test_ai_http_failure_logs_status_without_query_or_key(self):
        client = AiSearchClient(
            "https://ai.invalid",
            post=lambda *_args: (503, b"private response body"),
        )

        with self.assertLogs("barter_bot.ai_search", level="WARNING") as captured:
            result = client.search(
                "private buyer query",
                [{"id": "listing-1", "title": "test material", "status": "PUBLISHED"}],
                api_key="private-api-key",
            )

        self.assertIsNone(result)
        output = " ".join(captured.output)
        self.assertIn("503", output)
        self.assertNotIn("private buyer query", output)
        self.assertNotIn("private-api-key", output)
        self.assertNotIn("private response body", output)

    def test_catalog_failure_logs_status_without_query_or_token(self):
        client = ListingsClient(
            "https://platform.invalid",
            token="private-access-token",
            ai_search_url="https://ai.invalid",
            get=lambda *_args: (500, b"private response body"),
        )

        with self.assertLogs("barter_bot.listings_client", level="WARNING") as captured:
            result = client.search({
                "type": "search_listings",
                "material": "private buyer query",
                "text": "private buyer query",
            })

        self.assertEqual(result.status, "unavailable")
        output = " ".join(captured.output)
        self.assertIn("500", output)
        self.assertNotIn("private buyer query", output)
        self.assertNotIn("private-access-token", output)
        self.assertNotIn("private response body", output)


if __name__ == "__main__":
    unittest.main()
