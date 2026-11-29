"""Unit tests for TensorDock orchestrator client (v2 API)."""

import json
import unittest
import urllib.error
from unittest.mock import MagicMock, patch
import sys
from pathlib import Path

# Add orchestrator to sys.path
sys.path.insert(0, str(Path(__file__).parent.parent / "orchestrator"))
from tensordock_api import TensorDockClient, TensorDockError


class TestTensorDockClient(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TensorDockClient(api_token="test_token", api_key="test_key")

    def test_init_missing_credentials(self) -> None:
        with self.assertRaises(ValueError):
            TensorDockClient(api_token="")

    @patch("urllib.request.urlopen")
    def test_list_instances_success(self, mock_urlopen: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.read.return_value = json.dumps({
            "data": [
                {
                    "id": "srv-101",
                    "attributes": {
                        "name": "gta5-node-1",
                        "status": "running",
                        "ip": "198.51.100.10",
                        "cost_per_hour": "$0.32"
                    }
                }
            ]
        }).encode("utf-8")
        mock_urlopen.return_value.__enter__.return_value = mock_response

        instances = self.client.list_instances()
        self.assertEqual(len(instances), 1)
        self.assertEqual(instances[0]["id"], "srv-101")
        self.assertEqual(instances[0]["name"], "gta5-node-1")
        self.assertEqual(instances[0]["status"], "running")

    @patch("urllib.request.urlopen")
    def test_deploy_windows_host_success(self, mock_urlopen: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.read.return_value = json.dumps({
            "data": {
                "id": "srv-202",
                "name": "cloud-gaming-node",
                "status": "running"
            }
        }).encode("utf-8")
        mock_urlopen.return_value.__enter__.return_value = mock_response

        result = self.client.deploy_windows_host(
            name="cloud-gaming-node",
            gpu_model="geforcertx3060",
            vcpus=4,
            ram_gb=16,
            storage_gb=150
        )
        self.assertIn("data", result)
        self.assertEqual(result["data"]["id"], "srv-202")

    @patch("urllib.request.urlopen")
    def test_start_instance(self, mock_urlopen: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.read.return_value = json.dumps({"success": True}).encode("utf-8")
        mock_urlopen.return_value.__enter__.return_value = mock_response

        res = self.client.start_instance("srv-101")
        self.assertTrue(res.get("success", False))

    @patch("urllib.request.urlopen")
    def test_stop_instance(self, mock_urlopen: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.read.return_value = json.dumps({"success": True}).encode("utf-8")
        mock_urlopen.return_value.__enter__.return_value = mock_response

        res = self.client.stop_instance("srv-101")
        self.assertTrue(res.get("success", False))

    @patch("urllib.request.urlopen")
    def test_destroy_instance(self, mock_urlopen: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.read.return_value = json.dumps({"success": True}).encode("utf-8")
        mock_urlopen.return_value.__enter__.return_value = mock_response

        res = self.client.destroy_instance("srv-101")
        self.assertTrue(res.get("success", False))


if __name__ == "__main__":
    unittest.main()
