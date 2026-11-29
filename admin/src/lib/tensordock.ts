/**
 * TensorDock REST API Client (v2) for Vercel Serverless Functions.
 */

const TENSORDOCK_BASE_URL = "https://dashboard.tensordock.com/api/v2";

export interface TensorDockServer {
  id: string;
  name: string;
  status: string;
  ip?: string;
  cost_per_hour?: string;
}

export async function listTensorDockInstances(): Promise<TensorDockServer[]> {
  const apiToken = process.env.TENSORDOCK_API_TOKEN;

  if (!apiToken) {
    throw new Error("Missing TENSORDOCK_API_TOKEN in environment variables.");
  }

  const response = await fetch(`${TENSORDOCK_BASE_URL}/instances`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${apiToken}`,
      "Accept": "application/json",
      "User-Agent": "Vercel-CloudGaming-Admin/2.0",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`TensorDock API HTTP error: ${response.status} ${response.statusText}`);
  }

  const resData = await response.json();
  const instances = resData.data || [];

  if (Array.isArray(instances)) {
    return instances.map((item: any) => {
      const attr = item.attributes || {};
      return {
        id: item.id || "N/A",
        name: attr.name || item.name || "N/A",
        status: attr.status || item.status || "unknown",
        ip: attr.ip || attr.external_ip || "Pending",
        cost_per_hour: attr.cost_per_hour || "N/A",
      };
    });
  }

  return [];
}

export async function performServerAction(
  serverId: string,
  action: "start" | "stop" | "delete"
): Promise<{ success: boolean; message?: string }> {
  const apiToken = process.env.TENSORDOCK_API_TOKEN;

  if (!apiToken) {
    throw new Error("Missing TENSORDOCK_API_TOKEN in environment variables.");
  }

  let endpoint = `${TENSORDOCK_BASE_URL}/instances/${serverId}`;
  let method = "POST";

  if (action === "start") {
    endpoint = `${endpoint}/start`;
  } else if (action === "stop") {
    endpoint = `${endpoint}/stop`;
  } else if (action === "delete") {
    method = "DELETE";
  }

  const response = await fetch(endpoint, {
    method,
    headers: {
      "Authorization": `Bearer ${apiToken}`,
      "Accept": "application/json",
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`TensorDock ${action} failed: ${response.status} ${errorText}`);
  }

  return { success: true };
}
