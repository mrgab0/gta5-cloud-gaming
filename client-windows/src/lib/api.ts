const API_BASE = "https://gta5-cloud-gaming-gabriel-cavaneris-projects.vercel.app";

export async function fetchGames(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/api/games`);
  const data = await res.json();
  return data.success && Array.isArray(data.games) ? data.games : [];
}

export async function matchmakerLaunch(payload: {
  userId: string;
  gameId: string;
  preferredRegion?: string;
}): Promise<{ success: boolean; server?: any; sessionId?: string; error?: string }> {
  const res = await fetch(`${API_BASE}/api/matchmaker`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function invokeTauri(cmd: string, args: any = {}): Promise<any> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke(cmd, args);
}
