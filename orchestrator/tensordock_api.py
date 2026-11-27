"""TensorDock API Client for Programmatic Cloud Gaming Host Management.

Provides methods to query GPU stock, launch Windows instances, check statuses,
and destroy instances to optimize hourly costs.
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
    """Client for TensorDock REST API v0."""

    BASE_URL = "https://marketplace.tensordock.com/api/v0"

    def __init__(self, api_key: str, api_token: str) -> None:
        if not api_key or not api_token:
            raise ValueError("Both api_key and api_token are required.")
        self.api_key = api_key
        self.api_token = api_token

    def _request(
        self,
        endpoint: str,
        method: str = "GET",
        data: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Execute HTTP request to TensorDock API."""
        url = f"{self.BASE_URL}/{endpoint.lstrip('/')}"
        payload_dict = data.copy() if data else {}
        # Ensure credentials are included
        payload_dict["api_key"] = self.api_key
        payload_dict["api_token"] = self.api_token

        encoded_data = None
        headers = {
            "User-Agent": "Antigravity-CloudGaming-Client/1.0",
        }

        if method == "GET":
            query_string = urllib.parse.urlencode(payload_dict)
            url = f"{url}?{query_string}"
        else:
            headers["Content-Type"] = "application/x-www-form-urlencoded"
            encoded_data = urllib.parse.urlencode(payload_dict).encode("utf-8")

        req = urllib.request.Request(
            url=url, data=encoded_data, headers=headers, method=method
        )

        try:
            with urllib.request.urlopen(req, timeout=30) as response:
                raw_body = response.read().decode("utf-8")
                result = json.loads(raw_body)
                if not result.get("success", True):
                    raise TensorDockError(
                        result.get("error", "Unknown API error from TensorDock.")
                    )
                return result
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
        res = self._request("/client/instances", method="GET")
        servers = res.get("servers", {})
        if isinstance(servers, dict):
            # API returns dict keyed by server id
            return [{"id": k, **v} for k, v in servers.items()]
        elif isinstance(servers, list):
            return servers
        return []

    def deploy_windows_host(
        self,
        name: str,
        gpu_model: str = "rtx3060",
        gpu_count: int = 1,
        vcpus: int = 4,
        ram_gb: int = 16,
        storage_gb: int = 150,
        operating_system: str = "Windows Server 2022 Datacenter",
        location: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Deploy a new Windows GPU VM for Cloud Gaming."""
        payload: Dict[str, Any] = {
            "name": name,
            "gpu_model": gpu_model,
            "gpu_count": gpu_count,
            "vcpus": vcpus,
            "ram": ram_gb,
            "storage": storage_gb,
            "operating_system": operating_system,
        }
        if location:
            payload["location"] = location

        return self._request("/client/deploy/single", method="POST", data=payload)

    def perform_action(self, server_id: str, action: str) -> Dict[str, Any]:
        """Perform lifecycle action on server: start, stop, reboot, delete."""
        valid_actions = {"start", "stop", "reboot", "delete"}
        if action not in valid_actions:
            raise ValueError(f"Action must be one of {valid_actions}")

        payload = {
            "server": server_id,
            "action": action,
        }
        return self._request("/client/action", method="POST", data=payload)

    def stop_instance(self, server_id: str) -> Dict[str, Any]:
        """Stop an instance to save on compute billing."""
        return self.perform_action(server_id, "stop")

    def start_instance(self, server_id: str) -> Dict[str, Any]:
        """Start an existing stopped instance."""
        return self.perform_action(server_id, "start")

    def destroy_instance(self, server_id: str) -> Dict[str, Any]:
        """Delete an instance permanently."""
        return self.perform_action(server_id, "delete")
