import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { CATALOG_GAMES } from "@/data/games-catalog";

export const dynamic = "force-dynamic";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Matchmaker API
 * Matches user's game request to the appropriate hardware tier (BROWSER_WASM, CPU_ONLY, GPU_MID, GPU_HIGH)
 * and allocates the lowest-ping IDLE server.
 */
export async function POST(req: NextRequest) {
  try {
    const { userId, gameId, preferredRegion } = await req.json();

    if (!userId || !gameId) {
      return NextResponse.json({ success: false, error: "Missing userId or gameId" }, { status: 400 });
    }

    // 1. Resolve game from Supabase (by UUID or slug) or fallback to built-in catalog
    let game: any = null;
    try {
      const col = UUID_REGEX.test(gameId) ? "id" : "slug";
      const { data } = await supabaseAdmin
        .from("games")
        .select("id, title, slug, execution_mode, hourly_rate_usd, is_active")
        .eq(col, gameId)
        .single();
      if (data && data.is_active) game = data;
    } catch {
      // Fallback below
    }

    if (!game) {
      const catalogMatch = CATALOG_GAMES.find((g) => g.id === gameId || g.slug === gameId);
      if (catalogMatch) {
        game = catalogMatch;
      }
    }

    if (!game) {
      return NextResponse.json({ success: false, error: "Game not available" }, { status: 404 });
    }

    // 2. If BROWSER_WASM, no server needed
    if (game.execution_mode === "BROWSER_WASM") {
      return NextResponse.json({
        success: true,
        executionMode: "BROWSER_WASM",
        sessionId: `wasm-${Date.now()}`,
        message: "Game runs in client browser emulator. Server cost $0.",
      });
    }

    // 3. For cloud servers, find IDLE server with matching hardware tier
    let availableServers: any[] = [];
    try {
      let serverQuery = supabaseAdmin
        .from("servers")
        .select("id, tensordock_id, name, ip_address, region, hardware_tier, cost_per_hour, last_ping_ms")
        .eq("status", "IDLE")
        .eq("hardware_tier", game.execution_mode);

      if (preferredRegion) {
        serverQuery = serverQuery.eq("region", preferredRegion);
      }

      const { data, error: serverError } = await serverQuery
        .order("last_ping_ms", { ascending: true })
        .limit(1);

      if (!serverError && data) {
        availableServers = data;
      }
    } catch {
      // Handled below
    }

    if (!availableServers || availableServers.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: `No IDLE ${game.execution_mode} servers available in warm pool. Deploy a node in /servers or TensorDock first.`,
        },
        { status: 503 }
      );
    }

    const targetServer = availableServers[0];

    // 4. Atomic session reservation (only if game.id is a DB UUID)
    let sessionId = `sess-${Date.now()}`;
    if (UUID_REGEX.test(game.id)) {
      const { data: rpcSessionId, error: startError } = await supabaseAdmin.rpc("start_game_session", {
        p_user_id: userId,
        p_server_id: targetServer.id,
        p_game_id: game.id,
        p_min_balance_required: 0.5,
      });
      if (startError) throw startError;
      sessionId = rpcSessionId;
    }

    return NextResponse.json({
      success: true,
      executionMode: game.execution_mode,
      sessionId,
      server: {
        id: targetServer.id,
        name: targetServer.name,
        ip: targetServer.ip_address,
        region: targetServer.region,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
