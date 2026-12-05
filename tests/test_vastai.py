"""Unit tests for Vast.ai orchestrator client."""

import json
import sys
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).parent.parent / "orchestrator"))
from vastai_api import VastAIClient


class TestVastAIClient(unittest.TestCase):
    def setUp(self) -> None:
        self.client = VastAIClient(api_key="test_vast_key")

    def test_init_missing_key(self) -> None:
        with self.assertRaises(ValueError):
            VastAIClient(api_key="")

    @patch("urllib.request.urlopen")
    def test_search_gaming_offers(self, mock_urlopen: MagicMock) -> None:
        mock_res = MagicMock()
        mock_res.read.return_value = json.dumps({
            "offers": [
                {
                    "id": 60003552,
                    "geolocation": "Florida, US",
                    "gpu_name": "RTX 2080 Ti",
                    "dph_total": 0.082,
                    "reliability2": 0.992,
                }
            ]
        }).encode("utf-8")
        mock_urlopen.return_value.__enter__.return_value = mock_res

        offers = self.client.search_gaming_offers(regions=["US"], max_price_hr=0.15)
        self.assertEqual(len(offers), 1)
        self.assertEqual(offers[0]["id"], 60003552)
        self.assertEqual(offers[0]["gpu_name"], "RTX 2080 Ti")

    @patch("urllib.request.urlopen")
    def test_destroy_instance(self, mock_urlopen: MagicMock) -> None:
        mock_res = MagicMock()
        mock_res.read.return_value = json.dumps({"success": True}).encode("utf-8")
        mock_urlopen.return_value.__enter__.return_value = mock_res

        res = self.client.destroy_instance(12345)
        self.assertTrue(res["success"])


if __name__ == "__main__":
    unittest.main()
