import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { listTensorDockInstances, performServerAction } from "@/lib/tensordock";

export const dynamic = "force-dynamic";

/**
 * Warm Pool Replenisher & Session Billing Worker
 * Triggered automatically by Vercel Cron or administrative heartbeat.
 * 
 * 1. Iterates all active gaming sessions and executes `charge_session_minute()`.
 *    - If user balance hits $0, session is marked FORCE_STOPPED.
 * 2. Checks Warm Pool depth per hardware_tier (GPU_MID, GPU_HIGH).
 *    - If IDLE servers < TARGET_IDLE_POOL (default: 1), attempts to boot a stopped instance.
 * 3. Inspects orphaned servers: if a server has status IN_USE but no active session, frees it to IDLE.
 */

const TARGET_IDLE_POOL = 1;

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET || process.env.ADMIN_SECRET_KEY;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      // Allow internal Vercel Cron invocations
      const isVercelCron = req.headers.get("user-agent")?.includes("vercel-cron");
      if (!isVercelCron) {
        return NextResponse.json({ success: false, error: "Unauthorized cron execution" }, { status: 401 });
      }
    }

    const report: {
      chargedSessions: number;
      terminatedZeroBalance: number;
      freedOrphanServers: number;
      poolAdjustments: string[];
    } = {
      chargedSessions: 0,
      terminatedZeroBalance: 0,
      freedOrphanServers: 0,
      poolAdjustments: [],
    };

    // -------------------------------------------------------------------------
    // 1. BILLING TICK: Process all currently ACTIVE sessions
    // -------------------------------------------------------------------------
    const { data: activeSessions, error: sessError } = await supabaseAdmin
      .from("sessions")
      .select("id, user_id, server_id, games ( hourly_rate_usd, execution_mode )")
      .eq("status", "ACTIVE");

    if (!sessError && activeSessions) {
      for (const session of activeSessions) {
        const game = session.games as any;
        if (!game || game.execution_mode === "BROWSER_WASM") continue;

        const ratePerMinute = (Number(game.hourly_rate_usd) || 0.5) / 60;

        // Call atomic stored procedure
        const { data: isCharged, error: chargeError } = await supabaseAdmin.rpc("charge_session_minute", {
          p_session_id: session.id,
          p_rate_per_minute: ratePerMinute,
        });

        if (!chargeError && isCharged) {
          report.chargedSessions++;
        } else {
          // Balance was insufficient, session force-stopped
          report.terminatedZeroBalance++;
          if (session.server_id) {
            // Free the server back to IDLE
            await supabaseAdmin.from("servers").update({ status: "IDLE" }).eq("id", session.server_id);
          }
        }
      }
    }

    // -------------------------------------------------------------------------
    // 2. ORPHAN CLEANUP: Ensure no server is locked in IN_USE without active session
    // -------------------------------------------------------------------------
    const { data: inUseServers } = await supabaseAdmin
      .from("servers")
      .select("id, tensordock_id")
      .eq("status", "IN_USE");

    if (inUseServers && inUseServers.length > 0) {
      const activeServerIds = new Set((activeSessions || []).map((s) => s.server_id).filter(Boolean));

      for (const srv of inUseServers) {
        if (!activeServerIds.has(srv.id)) {
          await supabaseAdmin.from("servers").update({ status: "IDLE" }).eq("id", srv.id);
          report.freedOrphanServers++;
        }
      }
    }

    // -------------------------------------------------------------------------
    // 3. WARM POOL HEALTH: Ensure at least TARGET_IDLE_POOL available per tier
    // -------------------------------------------------------------------------
    const tiers: ("GPU_MID" | "GPU_HIGH")[] = ["GPU_MID", "GPU_HIGH"];

    for (const tier of tiers) {
      const { data: idleServers } = await supabaseAdmin
        .from("servers")
        .select("id, tensordock_id")
        .eq("status", "IDLE")
        .eq("hardware_tier", tier);

      const idleCount = idleServers ? idleServers.length : 0;

      if (idleCount < TARGET_IDLE_POOL) {
        // Look for stopped standby servers in this tier to boot up
        const { data: stoppedServers } = await supabaseAdmin
          .from("servers")
          .select("id, tensordock_id")
          .eq("status", "STOPPED")
          .eq("hardware_tier", tier)
          .limit(TARGET_IDLE_POOL - idleCount);

        if (stoppedServers && stoppedServers.length > 0) {
          for (const srv of stoppedServers) {
            try {
              if (process.env.TENSORDOCK_API_TOKEN) {
                await performServerAction(srv.tensordock_id, "start");
              }
              await supabaseAdmin.from("servers").update({ status: "IDLE" }).eq("id", srv.id);
              report.poolAdjustments.push(`Booted stopped server ${srv.tensordock_id} to replenish ${tier} pool`);
            } catch (err: any) {
              report.poolAdjustments.push(`Failed to boot ${srv.tensordock_id}: ${err.message}`);
            }
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      report,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
