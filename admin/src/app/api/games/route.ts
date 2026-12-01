import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

interface GameMetadata {
  store: "Steam" | "Epic Games" | "Ubisoft" | "Browser WASM";
  genre: string;
  is_free_to_play: boolean;
  description: string;
}

const GAME_META_BY_SLUG: Record<string, GameMetadata> = {
  "counter-strike-2": {
    store: "Steam",
    genre: "Tactical FPS",
    is_free_to_play: true,
    description: "Valve's premier competitive 5v5 tactical shooter powered by Source 2.",
  },
  "dota-2": {
    store: "Steam",
    genre: "MOBA",
    is_free_to_play: true,
    description: "Deep 5v5 competitive MOBA with over 120 heroes and zero pay-to-win.",
  },
  "apex-legends": {
    store: "Steam",
    genre: "Battle Royale",
    is_free_to_play: true,
    description: "Fast-paced squad Battle Royale with unique Legends and abilities.",
  },
  "fortnite": {
    store: "Epic Games",
    genre: "Battle Royale",
    is_free_to_play: true,
    description: "Zero Build, Battle Royale, and Creative experiences on Unreal Engine 5.",
  },
  "rocket-league": {
    store: "Epic Games",
    genre: "Sports / Arcade",
    is_free_to_play: true,
    description: "High-octane hybrid of arcade soccer and rocket-powered cars.",
  },
  "warframe": {
    store: "Steam",
    genre: "Action RPG / Sci-Fi",
    is_free_to_play: true,
    description: "Co-op sci-fi action shooter with fluid parkour and deep customization.",
  },
  "destiny-2": {
    store: "Steam",
    genre: "Looter Shooter",
    is_free_to_play: true,
    description: "Bungie's sci-fi MMO FPS with raids, strikes, and PvP arenas.",
  },
  "path-of-exile": {
    store: "Steam",
    genre: "Action RPG",
    is_free_to_play: true,
    description: "Dark fantasy ARPG with massive skill trees and seasonal leagues.",
  },
  "xdefiant": {
    store: "Ubisoft",
    genre: "Arena FPS",
    is_free_to_play: true,
    description: "Fast-paced 6v6 arena shooter featuring factions from Ubisoft worlds.",
  },
  "trackmania": {
    store: "Ubisoft",
    genre: "Arcade Racing",
    is_free_to_play: true,
    description: "Precision time-attack arcade racing with thousands of community tracks.",
  },
  "brawlhalla": {
    store: "Ubisoft",
    genre: "Platform Fighter",
    is_free_to_play: true,
    description: "Cross-play 2D platform fighter with 60+ Legends and ranked modes.",
  },
  "the-finals": {
    store: "Steam",
    genre: "Destruction FPS",
    is_free_to_play: true,
    description: "Team-based combat show with fully destructible arenas.",
  },
  "gta-v": {
    store: "Steam",
    genre: "Open World",
    is_free_to_play: false,
    description: "Los Santos open-world action & GTA Online on dedicated RTX rigs.",
  },
  "super-mario-world": {
    store: "Browser WASM",
    genre: "Retro Platformer",
    is_free_to_play: true,
    description: "Instant-play SNES classic running locally in WebAssembly ($0 server).",
  },
  "street-fighter-alpha-3": {
    store: "Browser WASM",
    genre: "Arcade Fighter",
    is_free_to_play: true,
    description: "Classic arcade fighting action running locally in your browser.",
  },
};

const DEFAULT_GAMES = [
  {
    title: "Counter-Strike 2",
    slug: "counter-strike-2",
    execution_mode: "GPU_MID",
    process_name: "cs2",
    steam_app_id: "730",
    imagekit_banner_url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/730/header.jpg",
    min_gpu: "GTX 1660",
    hourly_rate_usd: 0.25,
    is_active: true,
  },
  {
    title: "Dota 2",
    slug: "dota-2",
    execution_mode: "GPU_MID",
    process_name: "dota2",
    steam_app_id: "570",
    imagekit_banner_url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/570/header.jpg",
    min_gpu: "GTX 1660",
    hourly_rate_usd: 0.25,
    is_active: true,
  },
  {
    title: "Apex Legends",
    slug: "apex-legends",
    execution_mode: "GPU_HIGH",
    process_name: "r5apex",
    steam_app_id: "1172470",
    imagekit_banner_url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1172470/header.jpg",
    min_gpu: "RTX 3060",
    hourly_rate_usd: 0.40,
    is_active: true,
  },
  {
    title: "Fortnite",
    slug: "fortnite",
    execution_mode: "GPU_HIGH",
    process_name: "FortniteClient-Win64-Shipping",
    steam_app_id: null,
    imagekit_banner_url: "https://images.unsplash.com/photo-1589241062272-c0a000072dfa?w=800",
    min_gpu: "RTX 3060",
    hourly_rate_usd: 0.40,
    is_active: true,
  },
  {
    title: "Rocket League",
    slug: "rocket-league",
    execution_mode: "GPU_MID",
    process_name: "RocketLeague",
    steam_app_id: "252950",
    imagekit_banner_url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/252950/header.jpg",
    min_gpu: "GTX 1660",
    hourly_rate_usd: 0.25,
    is_active: true,
  },
  {
    title: "Warframe",
    slug: "warframe",
    execution_mode: "GPU_MID",
    process_name: "Warframe.x64",
    steam_app_id: "230410",
    imagekit_banner_url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/230410/header.jpg",
    min_gpu: "GTX 1660",
    hourly_rate_usd: 0.25,
    is_active: true,
  },
  {
    title: "Destiny 2",
    slug: "destiny-2",
    execution_mode: "GPU_HIGH",
    process_name: "destiny2",
    steam_app_id: "1085660",
    imagekit_banner_url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1085660/header.jpg",
    min_gpu: "RTX 3060",
    hourly_rate_usd: 0.40,
    is_active: true,
  },
  {
    title: "THE FINALS",
    slug: "the-finals",
    execution_mode: "GPU_HIGH",
    process_name: "Discovery",
    steam_app_id: "2073850",
    imagekit_banner_url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2073850/header.jpg",
    min_gpu: "RTX 3060",
    hourly_rate_usd: 0.45,
    is_active: true,
  },
  {
    title: "Path of Exile",
    slug: "path-of-exile",
    execution_mode: "GPU_MID",
    process_name: "PathOfExileSteam",
    steam_app_id: "238960",
    imagekit_banner_url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/238960/header.jpg",
    min_gpu: "GTX 1660",
    hourly_rate_usd: 0.25,
    is_active: true,
  },
  {
    title: "XDefiant",
    slug: "xdefiant",
    execution_mode: "GPU_HIGH",
    process_name: "XDefiant",
    steam_app_id: null,
    imagekit_banner_url: "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800",
    min_gpu: "RTX 3060",
    hourly_rate_usd: 0.40,
    is_active: true,
  },
  {
    title: "Trackmania",
    slug: "trackmania",
    execution_mode: "GPU_MID",
    process_name: "Trackmania",
    steam_app_id: "2225070",
    imagekit_banner_url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2225070/header.jpg",
    min_gpu: "GTX 1660",
    hourly_rate_usd: 0.20,
    is_active: true,
  },
  {
    title: "Brawlhalla",
    slug: "brawlhalla",
    execution_mode: "CPU_ONLY",
    process_name: "Brawlhalla",
    steam_app_id: "291550",
    imagekit_banner_url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/291550/header.jpg",
    min_gpu: "CPU / iGPU",
    hourly_rate_usd: 0.10,
    is_active: true,
  },
  {
    title: "Grand Theft Auto V",
    slug: "gta-v",
    execution_mode: "GPU_HIGH",
    process_name: "GTA5",
    steam_app_id: "271590",
    imagekit_banner_url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/271590/header.jpg",
    min_gpu: "RTX 3060",
    hourly_rate_usd: 0.50,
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
    hourly_rate_usd: 0.0,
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
    hourly_rate_usd: 0.0,
    is_active: true,
  },
];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("mode");

  let games: any[] = [];

  try {
    let query = supabaseAdmin.from("games").select("*").eq("is_active", true);

    if (mode && ["BROWSER_WASM", "CPU_ONLY", "GPU_MID", "GPU_HIGH"].includes(mode)) {
      query = query.eq("execution_mode", mode);
    }

    const { data, error } = await query.order("hourly_rate_usd", { ascending: false });
    if (error) throw error;
    games = data || [];

    // Auto-seed or upsert full F2P + AAA catalog if fewer than 10 games exist
    if (games.length < 10) {
      const { data: seeded, error: seedErr } = await supabaseAdmin
        .from("games")
        .upsert(DEFAULT_GAMES, { onConflict: "slug" })
        .select("*");
      if (!seedErr && seeded && seeded.length > 0) {
        games = seeded;
      }
    }
  } catch (err) {
    console.warn("Supabase games fetch failed, using built-in catalog fallback:", err);
  }

  // Fallback to built-in catalog if DB is unavailable or empty
  if (!games || games.length === 0) {
    games = DEFAULT_GAMES.filter(
      (g) => !mode || g.execution_mode === mode
    ).map((g) => ({ id: g.slug, ...g }));
  }

  const transformedGames = games.map((game) => {
    const meta = GAME_META_BY_SLUG[game.slug] || {
      store: "Steam",
      genre: "Action",
      is_free_to_play: Number(game.hourly_rate_usd) === 0,
      description: "Cloud-ready PC title.",
    };
    return {
      ...game,
      ...meta,
      optimized_banner: game.imagekit_banner_url || "/placeholder-game.png",
    };
  });

  return NextResponse.json({ success: true, games: transformedGames });
}
