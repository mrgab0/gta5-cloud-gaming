import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { listTensorDockInstances, performServerAction } from "@/lib/tensordock";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // 1. Fetch DB records
    const { data: dbServers, error: dbError } = await supabaseAdmin
      .from("servers")
      .select("*")
      .order("created_at", { ascending: false });

    if (dbError) throw dbError;

    // 2. Fetch live data from TensorDock
    let liveInstances: any[] = [];
    try {
      liveInstances = await listTensorDockInstances();
    } catch (e: any) {
      console.warn("Could not reach TensorDock API:", e.message);
    }

    return NextResponse.json({
      success: true,
      servers: dbServers || [],
      liveInstances,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { serverId, tensordockId, action } = await req.json();

    if (!tensordockId || !["start", "stop", "reboot", "delete"].includes(action)) {
      return NextResponse.json(
        { success: false, error: "Invalid action or missing tensordockId" },
        { status: 400 }
      );
    }

    // Call TensorDock API
    await performServerAction(tensordockId, action);

    // Update Supabase state
    const newStatus = action === "start" ? "IDLE" : action === "stop" ? "STOPPED" : "MAINTENANCE";
    if (action === "delete") {
      await supabaseAdmin.from("servers").delete().eq("id", serverId);
    } else {
      await supabaseAdmin
        .from("servers")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", serverId);
    }

    return NextResponse.json({ success: true, message: `Server action '${action}' completed.` });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
