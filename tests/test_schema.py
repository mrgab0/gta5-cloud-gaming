"""Static integrity test for PostgreSQL database schema."""

import unittest
from pathlib import Path

SCHEMA_FILE = Path(__file__).parent.parent / "database" / "schema.sql"


class TestDatabaseSchema(unittest.TestCase):
    def setUp(self) -> None:
        self.assertTrue(SCHEMA_FILE.exists(), "schema.sql does not exist")
        with open(SCHEMA_FILE, "r", encoding="utf-8") as f:
            self.content = f.read()

    def test_required_tables_exist(self) -> None:
        required_tables = ["users", "games", "servers", "sessions", "transactions"]
        for table in required_tables:
            pattern = f"CREATE TABLE IF NOT EXISTS {table}"
            self.assertIn(
                pattern,
                self.content,
                f"Missing table definition: {table}",
            )

    def test_execution_mode_enum_exists(self) -> None:
        self.assertIn("CREATE TYPE execution_mode AS ENUM", self.content)
        self.assertIn("'BROWSER_WASM'", self.content)
        self.assertIn("'CPU_ONLY'", self.content)
        self.assertIn("'GPU_MID'", self.content)
        self.assertIn("'GPU_HIGH'", self.content)

    def test_atomic_functions_exist(self) -> None:
        required_functions = [
            "start_game_session",
            "charge_session_minute",
            "stop_game_session",
        ]
        for func in required_functions:
            pattern = f"CREATE OR REPLACE FUNCTION {func}"
            self.assertIn(
                pattern,
                self.content,
                f"Missing atomic stored procedure: {func}",
            )

    def test_balance_constraint(self) -> None:
        self.assertIn(
            "CONSTRAINT balance_non_negative CHECK (balance_usd >= 0.0000)",
            self.content,
            "Missing balance check constraint on users table",
        )

    def test_foreign_keys_configured(self) -> None:
        self.assertIn("REFERENCES users(id)", self.content)
        self.assertIn("REFERENCES servers(id)", self.content)
        self.assertIn("REFERENCES games(id)", self.content)


if __name__ == "__main__":
    unittest.main()
