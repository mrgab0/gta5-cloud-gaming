"""Vast.ai API v0 Client for Cloud Gaming GPU Orchestration.

Searches verified low-latency GPUs in US/BR/CA and manages instance lifecycle
using Wolf (Games on Whales) or custom Linux/Proton streaming containers.
"""

import json
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional


class VastAIError(Exception):
    """Custom exception for Vast.ai API interactions."""
    pass


class VastAIClient:
    """Client for Vast.ai REST API v0."""

    BASE_URL = "https://console.vast.ai/api/v0"

    def __init__(self, api_key: str) -> None:
        if not api_key:
            raise ValueError("api_key is required.")
        self.api_key = api_key

    def _request(
        self,
        endpoint: str,
        method: str = "GET",
        data: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        url = f"{self.BASE_URL}/{endpoint.lstrip('/')}"
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Accept": "application/json",
            "User-Agent": "CloudNow-VastAI-Orchestrator/1.0",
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
                raw = response.read().decode("utf-8")
                return json.loads(raw) if raw else {"success": True}
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8")
            raise VastAIError(f"HTTP {exc.code} {exc.reason}: {err_body}") from exc
        except urllib.error.URLError as exc:
            raise VastAIError(f"Network error: {exc.reason}") from exc

    def search_gaming_offers(
        self,
        regions: Optional[List[str]] = None,
        min_reliability: float = 0.99,
        datacenter_only: bool = False,
        max_price_hr: float = 0.50,
        limit: int = 10,
    ) -> List[Dict[str, Any]]:
        """Search verified 1x GPU offers in low-latency Americas regions."""
        query: Dict[str, Any] = {
            "verified": {"eq": True},
            "rentable": {"eq": True},
            "geolocation": {"in": regions or ["US", "BR", "CA"]},
            "reliability2": {"gte": min_reliability},
            "num_gpus": {"eq": 1},
            "dph_total": {"lte": max_price_hr},
            "order": [["dph_total", "asc"]],
            "limit": limit,
        }
        if datacenter_only:
            query["hosting_type"] = {"eq": 1}

        res = self._request("/bundles/", method="POST", data=query)
        return res.get("offers", [])

    def list_instances(self) -> List[Dict[str, Any]]:
        """List currently rented Vast.ai instances."""
        res = self._request("/instances/", method="GET")
        return res.get("instances", [])

    def create_instance(
        self,
        offer_id: int,
        image: str = "ghcr.io/games-on-whales/wolf:stable",
        disk_gb: int = 40,
    ) -> Dict[str, Any]:
        """Rent a Vast.ai offer with a streaming container image."""
        payload = {
            "client_id": "me",
            "image": image,
            "disk": disk_gb,
            "runtype": "ssh",
        }
        return self._request(f"/asks/{offer_id}/", method="PUT", data=payload)

    def destroy_instance(self, instance_id: int) -> Dict[str, Any]:
        """Destroy a rented Vast.ai instance immediately to stop billing."""
        return self._request(f"/instances/{instance_id}/", method="DELETE")
