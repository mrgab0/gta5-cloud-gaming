import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data: sessions, error } = await supabaseAdmin
      .from("sessions")
      .select(`
        id,
        status,
        started_at,
        ended_at,
        total_minutes,
        total_cost_usd,
        users ( id, email, balance_usd ),
        servers ( id, name, ip_address, gpu_model ),
        games ( id, title, slug )
      `)
      .order("started_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    return NextResponse.json({ success: true, sessions });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// Emergency Kill Switch: terminate active session immediately
export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();
    if (!sessionId) {
      return NextResponse.json({ success: false, error: "Missing sessionId" }, { status: 400 });
    }

    // Call atomic SQL stored procedure to release server and end session
    const { error } = await supabaseAdmin.rpc("stop_game_session", {
      p_session_id: sessionId,
    });

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: `Session ${sessionId} successfully terminated and server returned to pool.`,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
