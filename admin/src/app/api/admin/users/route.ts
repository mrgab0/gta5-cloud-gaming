import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data: users, error } = await supabaseAdmin
      .from("users")
      .select("id, email, balance_usd, is_active, created_at, updated_at")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    return NextResponse.json({ success: true, users });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId, action, amount } = await req.json();

    if (!userId || !["adjust_balance", "toggle_status"].includes(action)) {
      return NextResponse.json({ success: false, error: "Invalid action or userId" }, { status: 400 });
    }

    if (action === "adjust_balance") {
      const delta = Number(amount);
      if (isNaN(delta)) {
        return NextResponse.json({ success: false, error: "Invalid amount" }, { status: 400 });
      }

      // Fetch user current balance
      const { data: user, error: userErr } = await supabaseAdmin
        .from("users")
        .select("balance_usd")
        .eq("id", userId)
        .single();

      if (userErr || !user) throw new Error("User not found");

      const newBalance = Number(user.balance_usd) + delta;
      if (newBalance < 0) {
        return NextResponse.json({ success: false, error: "Resulting balance cannot be negative" }, { status: 400 });
      }

      // Update balance & insert transaction
      await supabaseAdmin
        .from("users")
        .update({ balance_usd: newBalance, updated_at: new Date().toISOString() })
        .eq("id", userId);

      await supabaseAdmin.from("transactions").insert({
        user_id: userId,
        amount_usd: delta,
        type: delta >= 0 ? "DEPOSIT" : "REFUND",
        reference_id: "ADMIN_MANUAL_ADJUSTMENT",
      });

      return NextResponse.json({ success: true, newBalance });
    }

    if (action === "toggle_status") {
      const { data: user } = await supabaseAdmin
        .from("users")
        .select("is_active")
        .eq("id", userId)
        .single();

      const newStatus = !user?.is_active;
      await supabaseAdmin
        .from("users")
        .update({ is_active: newStatus, updated_at: new Date().toISOString() })
        .eq("id", userId);

      return NextResponse.json({ success: true, is_active: newStatus });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
