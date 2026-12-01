import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { CATALOG_GAMES } from "@/data/games-catalog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("mode");

  let dbGames: any[] = [];

  try {
    let query = supabaseAdmin.from("games").select("*").eq("is_active", true);

    if (mode && ["BROWSER_WASM", "CPU_ONLY", "GPU_MID", "GPU_HIGH"].includes(mode)) {
      query = query.eq("execution_mode", mode);
    }

    const { data, error } = await query.order("hourly_rate_usd", { ascending: false });
    if (!error && data) {
      dbGames = data;
    }
  } catch (err) {
    console.warn("Supabase games fetch failed, using built-in catalog:", err);
  }

  // Merge DB games with full built-in 250+ catalog (deduplicated by slug)
  const dbBySlug = new Map(dbGames.map((g) => [g.slug, g]));
  const merged = CATALOG_GAMES.filter((g) => !mode || g.execution_mode === mode).map((g) => {
    const dbMatch = dbBySlug.get(g.slug);
    return {
      ...g,
      ...(dbMatch || {}),
      store: g.store,
      genre: g.genre,
      is_free_to_play: g.is_free_to_play,
      description: g.description,
      optimized_banner: (dbMatch?.imagekit_banner_url) || g.imagekit_banner_url,
    };
  });

  return NextResponse.json({ success: true, games: merged });
}
