"""Unit tests for TensorDock orchestrator client."""

import io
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
        self.client = TensorDockClient(api_key="test_key", api_token="test_token")

    def test_init_missing_credentials(self) -> None:
        with self.assertRaises(ValueError):
            TensorDockClient(api_key="", api_token="token")
        with self.assertRaises(ValueError):
            TensorDockClient(api_key="key", api_token="")

    @patch("urllib.request.urlopen")
    def test_list_instances_success(self, mock_urlopen: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.read.return_value = json.dumps({
            "success": True,
            "servers": {
                "srv-101": {
                    "name": "gta5-node-1",
                    "status": "running",
                    "ip": "198.51.100.10",
                    "cost_per_hour": "$0.32"
                }
            }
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
            "success": True,
            "server": "srv-202",
            "ip": "198.51.100.25"
        }).encode("utf-8")
        mock_urlopen.return_value.__enter__.return_value = mock_response

        result = self.client.deploy_windows_host(
            name="cloud-gaming-node",
            gpu_model="rtx3060",
            vcpus=4,
            ram_gb=16,
            storage_gb=150
        )
        self.assertTrue(result["success"])
        self.assertEqual(result["server"], "srv-202")

    @patch("urllib.request.urlopen")
    def test_api_error_response(self, mock_urlopen: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.read.return_value = json.dumps({
            "success": False,
            "error": "Out of stock in region miami"
        }).encode("utf-8")
        mock_urlopen.return_value.__enter__.return_value = mock_response

        with self.assertRaises(TensorDockError) as ctx:
            self.client.deploy_windows_host(name="node", location="miami")
        self.assertIn("Out of stock", str(ctx.exception))

    @patch("urllib.request.urlopen")
    def test_perform_action_lifecycle(self, mock_urlopen: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.read.return_value = json.dumps({"success": True}).encode("utf-8")
        mock_urlopen.return_value.__enter__.return_value = mock_response

        res_stop = self.client.stop_instance("srv-101")
        self.assertTrue(res_stop["success"])

        res_start = self.client.start_instance("srv-101")
        self.assertTrue(res_start["success"])

        res_destroy = self.client.destroy_instance("srv-101")
        self.assertTrue(res_destroy["success"])

    def test_invalid_action_rejected(self) -> None:
        with self.assertRaises(ValueError):
            self.client.perform_action("srv-101", "invalid_action")


if __name__ == "__main__":
    unittest.main()
