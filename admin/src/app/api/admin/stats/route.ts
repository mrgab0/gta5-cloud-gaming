import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // 1. Total registered users
    const { count: totalUsers } = await supabaseAdmin
      .from("users")
      .select("*", { count: "exact", head: true });

    // 2. Currently active gaming sessions
    const { count: activeSessions } = await supabaseAdmin
      .from("sessions")
      .select("*", { count: "exact", head: true })
      .eq("status", "ACTIVE");

    // 3. Server states (Warm pool vs in use)
    const { data: servers } = await supabaseAdmin
      .from("servers")
      .select("status");

    const idleServers = servers?.filter((s) => s.status === "IDLE").length || 0;
    const inUseServers = servers?.filter((s) => s.status === "IN_USE").length || 0;

    // 4. Total revenue
    const { data: transactions } = await supabaseAdmin
      .from("transactions")
      .select("amount_usd")
      .eq("type", "GAME_USAGE");

    const totalRevenue = transactions?.reduce(
      (acc, t) => acc + Math.abs(Number(t.amount_usd) || 0),
      0
    ) || 0;

    return NextResponse.json({
      success: true,
      data: {
        totalUsers: totalUsers || 0,
        activeSessions: activeSessions || 0,
        idleServers,
        inUseServers,
        totalRevenue: Number(totalRevenue.toFixed(2)),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
