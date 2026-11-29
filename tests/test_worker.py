"""Unit tests for orchestrator billing and warm pool worker."""

import unittest
from pathlib import Path

WORKER_ROUTE = Path(__file__).parent.parent / "admin" / "src" / "app" / "api" / "orchestrator" / "worker" / "route.ts"
VERCEL_JSON = Path(__file__).parent.parent / "admin" / "vercel.json"


class TestOrchestratorWorker(unittest.TestCase):
    def test_worker_route_exists(self) -> None:
        self.assertTrue(WORKER_ROUTE.exists(), "Worker route file does not exist")
        with open(WORKER_ROUTE, "r", encoding="utf-8") as f:
            content = f.read()
        self.assertIn("charge_session_minute", content)
        self.assertIn("TARGET_IDLE_POOL", content)
        self.assertIn("performServerAction", content)

    def test_vercel_cron_configured(self) -> None:
        self.assertTrue(VERCEL_JSON.exists(), "vercel.json does not exist")
        with open(VERCEL_JSON, "r", encoding="utf-8") as f:
            content = f.read()
        self.assertIn("/api/orchestrator/worker", content)
        self.assertIn("* * * * *", content)


if __name__ == "__main__":
    unittest.main()
