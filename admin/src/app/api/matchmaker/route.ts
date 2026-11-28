import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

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

    // 1. Fetch game details and execution mode
    const { data: game, error: gameError } = await supabaseAdmin
      .from("games")
      .select("id, title, execution_mode, hourly_rate_usd, is_active")
      .eq("id", gameId)
      .single();

    if (gameError || !game || !game.is_active) {
      return NextResponse.json({ success: false, error: "Game not available" }, { status: 404 });
    }

    // 2. If BROWSER_WASM, no server needed
    if (game.execution_mode === "BROWSER_WASM") {
      const { data: sessionId, error: sessError } = await supabaseAdmin.rpc("start_game_session", {
        p_user_id: userId,
        p_server_id: null,
        p_game_id: gameId,
        p_min_balance_required: 0,
      });

      if (sessError) throw sessError;

      return NextResponse.json({
        success: true,
        executionMode: "BROWSER_WASM",
        sessionId,
        message: "Game runs in client browser emulator. Server cost $0.",
      });
    }

    // 3. For cloud servers, find IDLE server with matching hardware tier
    let serverQuery = supabaseAdmin
      .from("servers")
      .select("id, tensordock_id, name, ip_address, region, hardware_tier, cost_per_hour, last_ping_ms")
      .eq("status", "IDLE")
      .eq("hardware_tier", game.execution_mode);

    if (preferredRegion) {
      serverQuery = serverQuery.eq("region", preferredRegion);
    }

    const { data: availableServers, error: serverError } = await serverQuery
      .order("last_ping_ms", { ascending: true })
      .limit(1);

    if (serverError) throw serverError;

    if (!availableServers || availableServers.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: `No IDLE ${game.execution_mode} servers available in warm pool. Please retry shortly.`,
        },
        { status: 503 }
      );
    }

    const targetServer = availableServers[0];

    // 4. Atomic session reservation
    const { data: sessionId, error: startError } = await supabaseAdmin.rpc("start_game_session", {
      p_user_id: userId,
      p_server_id: targetServer.id,
      p_game_id: gameId,
      p_min_balance_required: 0.5,
    });

    if (startError) throw startError;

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
