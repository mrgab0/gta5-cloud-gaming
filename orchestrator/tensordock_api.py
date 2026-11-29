"""TensorDock API Client (v2) for Programmatic Cloud Gaming Host Management.

Uses official v2 REST endpoints at https://dashboard.tensordock.com/api/v2
with Bearer token authentication.
"""

import json
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, List, Optional


class TensorDockError(Exception):
    """Custom exception for TensorDock API interactions."""
    pass


class TensorDockClient:
    """Client for TensorDock REST API v2."""

    BASE_URL = "https://dashboard.tensordock.com/api/v2"

    def __init__(self, api_token: str, api_key: Optional[str] = None) -> None:
        if not api_token:
            raise ValueError("api_token is required.")
        self.api_token = api_token
        self.api_key = api_key

    def _request(
        self,
        endpoint: str,
        method: str = "GET",
        data: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Execute HTTP request to TensorDock API v2."""
        url = f"{self.BASE_URL}/{endpoint.lstrip('/')}"
        headers = {
            "Authorization": f"Bearer {self.api_token}",
            "Accept": "application/json",
            "User-Agent": "Antigravity-CloudGaming-Client/2.0",
        }

        encoded_data = None
        if data is not None:
            headers["Content-Type"] = "application/json"
            encoded_data = json.dumps(data).encode("utf-8")

        req = urllib.request.Request(
            url=url, data=encoded_data, headers=headers, method=method
        )

        try:
            with urllib.request.urlopen(req, timeout=30) as response:
                raw_body = response.read().decode("utf-8")
                if not raw_body:
                    return {"success": True}
                return json.loads(raw_body)
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8")
            raise TensorDockError(
                f"HTTP {exc.code} {exc.reason}: {err_body}"
            ) from exc
        except urllib.error.URLError as exc:
            raise TensorDockError(f"Network connection failed: {exc.reason}") from exc
        except json.JSONDecodeError as exc:
            raise TensorDockError(f"Invalid JSON response: {exc}") from exc

    def list_instances(self) -> List[Dict[str, Any]]:
        """Retrieve all active and stopped VM instances."""
        res = self._request("/instances", method="GET")
        data = res.get("data", [])
        if isinstance(data, list):
            instances = []
            for item in data:
                attr = item.get("attributes", {})
                instances.append({
                    "id": item.get("id"),
                    "name": attr.get("name", item.get("name", "N/A")),
                    "status": attr.get("status", item.get("status", "unknown")),
                    "ip": attr.get("ip", attr.get("external_ip", "Pending")),
                    "cost_per_hour": attr.get("cost_per_hour", "N/A"),
                })
            return instances
        return []

    def deploy_windows_host(
        self,
        name: str,
        gpu_model: str = "geforcertx3060",
        gpu_count: int = 1,
        vcpus: int = 4,
        ram_gb: int = 16,
        storage_gb: int = 150,
        image: str = "windows-server-2022",
        location_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Deploy a new Windows GPU VM for Cloud Gaming using v2 payload."""
        payload: Dict[str, Any] = {
            "data": {
                "type": "virtualmachine",
                "attributes": {
                    "name": name,
                    "type": "virtualmachine",
                    "image": image,
                    "resources": {
                        "vcpu_count": vcpus,
                        "ram_gb": ram_gb,
                        "storage_gb": storage_gb,
                        "gpus": {
                            gpu_model: {
                                "count": gpu_count
                            }
                        }
                    },
                    "useDedicatedIp": True,
                }
            }
        }
        if location_id:
            payload["data"]["attributes"]["location_id"] = location_id

        return self._request("/instances", method="POST", data=payload)

    def start_instance(self, server_id: str) -> Dict[str, Any]:
        """Start a stopped instance."""
        return self._request(f"/instances/{server_id}/start", method="POST")

    def stop_instance(self, server_id: str) -> Dict[str, Any]:
        """Stop an instance to save on compute billing."""
        return self._request(f"/instances/{server_id}/stop", method="POST")

    def destroy_instance(self, server_id: str) -> Dict[str, Any]:
        """Delete an instance permanently."""
        return self._request(f"/instances/{server_id}", method="DELETE")
