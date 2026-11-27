/**
 * TensorDock REST API Client for Vercel Serverless Functions.
 */

const TENSORDOCK_BASE_URL = "https://marketplace.tensordock.com/api/v0";

export interface TensorDockServer {
  id: string;
  name: string;
  status: string;
  ip?: string;
  cost_per_hour?: string;
  specs?: {
    gpu?: string;
    vcpus?: number;
    ram?: number;
  };
}

export async function listTensorDockInstances(): Promise<TensorDockServer[]> {
  const apiKey = process.env.TENSORDOCK_API_KEY;
  const apiToken = process.env.TENSORDOCK_API_TOKEN;

  if (!apiKey || !apiToken) {
    throw new Error("Missing TensorDock API credentials in environment variables.");
  }

  const query = new URLSearchParams({
    api_key: apiKey,
    api_token: apiToken,
  });

  const response = await fetch(`${TENSORDOCK_BASE_URL}/client/instances?${query.toString()}`, {
    method: "GET",
    headers: { "User-Agent": "Vercel-CloudGaming-Admin/1.0" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`TensorDock API HTTP error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  if (data.servers && typeof data.servers === "object") {
    return Object.entries(data.servers).map(([id, details]: [string, any]) => ({
      id,
      name: details.name || id,
      status: details.status || "unknown",
      ip: details.ip || details.external_ip || "Pending",
      cost_per_hour: details.cost_per_hour || "N/A",
      specs: details.specs,
    }));
  }

  return [];
}

export async function performServerAction(
  serverId: string,
  action: "start" | "stop" | "reboot" | "delete"
): Promise<{ success: boolean; message?: string }> {
  const apiKey = process.env.TENSORDOCK_API_KEY;
  const apiToken = process.env.TENSORDOCK_API_TOKEN;

  const body = new URLSearchParams({
    api_key: apiKey || "",
    api_token: apiToken || "",
    server: serverId,
    action,
  });

  const response = await fetch(`${TENSORDOCK_BASE_URL}/client/action`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.error || `Failed to perform ${action} on ${serverId}`);
  }

  return { success: true };
}
