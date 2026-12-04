import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const email = searchParams.get("email");

    if (!userId) {
      return NextResponse.json({ success: false, error: "Missing userId" }, { status: 400 });
    }

    let { data: user, error } = await supabaseAdmin
      .from("users")
      .select("id, email, balance_usd, is_active, created_at")
      .eq("id", userId)
      .single();

    // Auto-provision wallet row on first login
    if ((error || !user) && email) {
      const { data: created, error: createErr } = await supabaseAdmin
        .from("users")
        .upsert({ id: userId, email, balance_usd: 0.0, is_active: true }, { onConflict: "id" })
        .select("id, email, balance_usd, is_active, created_at")
        .single();
      if (!createErr && created) {
        user = created;
      }
    }

    const { data: sessions } = await supabaseAdmin
      .from("sessions")
      .select("id, status, started_at, total_minutes, total_cost_usd, games ( title )")
      .eq("user_id", userId)
      .order("started_at", { ascending: false })
      .limit(10);

    return NextResponse.json({
      success: true,
      user: user || { id: userId, email, balance_usd: 0, is_active: true },
      sessions: sessions || [],
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
