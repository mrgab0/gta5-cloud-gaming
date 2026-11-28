import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/**
 * Watchdog Termination Webhook
 * Called by the host-setup/watchdog.ps1 daemon when a game exits or stream disconnects.
 */
export async function POST(req: NextRequest) {
  try {
    const watchdogSecret = req.headers.get("x-watchdog-secret");
    const configuredSecret = process.env.ADMIN_SECRET_KEY;

    if (configuredSecret && watchdogSecret !== configuredSecret) {
      return NextResponse.json({ success: false, error: "Unauthorized watchdog signal" }, { status: 401 });
    }

    const { sessionId, reason } = await req.json();

    if (!sessionId) {
      return NextResponse.json({ success: false, error: "Missing sessionId" }, { status: 400 });
    }

    // Call atomic stored procedure to stop session and return server to IDLE
    const { error: rpcError } = await supabaseAdmin.rpc("stop_game_session", {
      p_session_id: sessionId,
    });

    if (rpcError) {
      throw rpcError;
    }

    return NextResponse.json({
      success: true,
      message: `Session ${sessionId} terminated by host watchdog (${reason || "IDLE"}).`,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
