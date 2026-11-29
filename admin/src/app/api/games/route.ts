import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/**
 * ImageKit CDN Helper
 * Transforms banner URLs into optimized WebP/AVIF images with automatic responsive sizing.
 */
export function buildImageKitUrl(pathOrUrl: string, width = 600, quality = 80): string {
  const imageKitEndpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT || "https://ik.imagekit.io/cloudgaming";
  
  if (!pathOrUrl) return "/placeholder-game.png";
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return `${imageKitEndpoint}/tr:w-${width},q-${quality},f-auto/${encodeURIComponent(pathOrUrl)}`;
  }
  return `${imageKitEndpoint}/tr:w-${width},q-${quality},f-auto/${pathOrUrl.replace(/^\//, "")}`;
}

// Seed catalog if empty
const DEFAULT_GAMES = [
  {
    title: "Grand Theft Auto V",
    slug: "gta-v",
    execution_mode: "GPU_HIGH",
    process_name: "GTA5",
    steam_app_id: "271590",
    imagekit_banner_url: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800",
    min_gpu: "rtx3060",
    hourly_rate_usd: 0.50,
    is_active: true,
  },
  {
    title: "Dota 2",
    slug: "dota-2",
    execution_mode: "GPU_MID",
    process_name: "dota2",
    steam_app_id: "570",
    imagekit_banner_url: "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800",
    min_gpu: "gtx1660",
    hourly_rate_usd: 0.25,
    is_active: true,
  },
  {
    title: "Super Mario World (Retro SNES)",
    slug: "super-mario-world",
    execution_mode: "BROWSER_WASM",
    process_name: null,
    steam_app_id: null,
    imagekit_banner_url: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800",
    min_gpu: "None (WASM)",
    hourly_rate_usd: 0.00,
    is_active: true,
  },
  {
    title: "Cyberpunk 2077",
    slug: "cyberpunk-2077",
    execution_mode: "GPU_HIGH",
    process_name: "Cyberpunk2077",
    steam_app_id: "1091500",
    imagekit_banner_url: "https://images.unsplash.com/photo-1579373903781-fd5c0c30c4cd?w=800",
    min_gpu: "rtx3070",
    hourly_rate_usd: 0.65,
    is_active: true,
  },
  {
    title: "Street Fighter Alpha 3 (Arcade)",
    slug: "street-fighter-alpha-3",
    execution_mode: "BROWSER_WASM",
    process_name: null,
    steam_app_id: null,
    imagekit_banner_url: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800",
    min_gpu: "None (WASM)",
    hourly_rate_usd: 0.00,
    is_active: true,
  }
];

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("mode");

    let query = supabaseAdmin.from("games").select("*").eq("is_active", true);

    if (mode && ["BROWSER_WASM", "CPU_ONLY", "GPU_MID", "GPU_HIGH"].includes(mode)) {
      query = query.eq("execution_mode", mode);
    }

    let { data: games, error } = await query.order("hourly_rate_usd", { ascending: false });

    if (error) throw error;

    // If table is newly created and empty, automatically seed the defaults
    if (!games || games.length === 0) {
      const { data: seeded, error: seedErr } = await supabaseAdmin
        .from("games")
        .insert(DEFAULT_GAMES)
        .select("*");
      if (!seedErr && seeded) {
        games = seeded;
      }
    }

    const transformedGames = (games || []).map((game) => ({
      ...game,
      optimized_banner: buildImageKitUrl(game.imagekit_banner_url, 600, 80),
    }));

    return NextResponse.json({ success: true, games: transformedGames });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
