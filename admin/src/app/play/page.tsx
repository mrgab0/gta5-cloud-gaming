"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Play,
  Search,
  Sparkles,
  Cpu,
  Server,
  ShieldCheck,
  Zap,
  Monitor,
  SlidersHorizontal,
  LayoutDashboard,
} from "lucide-react";
import { useLatencyBeacon, LatencyBadge } from "@/components/LatencyBeacon";
import { WasmEmulatorModal } from "@/components/WasmEmulatorModal";
import { CATALOG_GAMES } from "@/data/games-catalog";

const INITIAL_GAMES = CATALOG_GAMES.map((g) => ({
  ...g,
  optimized_banner: g.imagekit_banner_url,
}));

export default function GeForceNowStorefront() {
  const [games, setGames] = useState<any[]>(INITIAL_GAMES);
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");
  const [selectedStore, setSelectedStore] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeWasmGame, setActiveWasmGame] = useState<string | null>(null);
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [sessionModal, setSessionModal] = useState<any | null>(null);

  const { regions, bestRegion } = useLatencyBeacon();
  const activeRegion = regions.find((r) => r.id === bestRegion) || regions[0];

  useEffect(() => {
    fetch("/api/games")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.games) && data.games.length > 0) {
          setGames(data.games);
        }
      })
      .catch(() => {});
  }, []);

  const filteredGames = useMemo(() => {
    return games.filter((g) => {
      const matchesTier = selectedFilter === "ALL" || g.execution_mode === selectedFilter;
      const matchesStore = selectedStore === "ALL" || g.store === selectedStore;
      const matchesSearch =
        !searchQuery.trim() ||
        g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (g.genre && g.genre.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesTier && matchesStore && matchesSearch;
    });
  }, [games, selectedFilter, selectedStore, searchQuery]);

  const featuredGame =
    games.find((g) => g.slug === "gta-v") || games[0] || null;

  const handlePlayGame = async (game: any) => {
    if (game.execution_mode === "BROWSER_WASM") {
      setActiveWasmGame(game.title);
      return;
    }

    setLaunchingId(game.id);
    try {
      const res = await fetch("/api/matchmaker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: "00000000-0000-0000-0000-000000000001",
          gameId: game.id,
          preferredRegion: bestRegion,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        alert(data.error || "No hay servidores disponibles en este momento.");
      } else {
        setSessionModal({
          gameTitle: game.title,
          server: data.server,
          sessionId: data.sessionId,
        });
      }
    } catch (e: any) {
      alert("Error al contactar con el Matchmaker: " + e.message);
    } finally {
      setLaunchingId(null);
    }
  };

  const filters = [
    { id: "ALL", label: "All Games" },
    { id: "GPU_HIGH", label: "RTX ON / AAA" },
    { id: "GPU_MID", label: "Esports" },
    { id: "BROWSER_WASM", label: "Free Instant (WASM)" },
  ];

  return (
    <div className="min-h-screen bg-[#0b0b0e] text-white -m-8">
      {/* Top GeForce NOW Style Header */}
      <header className="sticky top-0 z-40 bg-[#0b0b0e]/90 backdrop-blur-md border-b border-white/10 px-6 md:px-10 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-[#76b900] flex items-center justify-center shadow-[0_0_15px_rgba(118,185,0,0.45)]">
              <Zap className="w-5 h-5 text-black fill-black" />
            </div>
            <div className="leading-none">
              <span className="font-black text-white text-base tracking-wider uppercase">
                CLOUD<span className="text-[#76b900]">NOW</span>
              </span>
              <p className="text-[10px] text-white/70 font-bold tracking-widest uppercase">
                LATAM RTX RIGS
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="hidden md:flex items-center bg-[#18181d] border border-white/15 focus-within:border-[#76b900] rounded-lg px-3 py-1.5 w-72 transition">
            <Search className="w-4 h-4 text-white/60 mr-2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search GTA V, Dota 2..."
              className="bg-transparent text-sm text-white placeholder-white/50 outline-none w-full font-medium"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {activeRegion && (
            <div className="hidden sm:flex items-center gap-2 bg-[#18181d] border border-white/15 px-3 py-1.5 rounded-lg">
              <span className="text-xs text-white/80 font-bold">{activeRegion.name}</span>
              <LatencyBadge ping={activeRegion.ping} status={activeRegion.status} />
            </div>
          )}

          <Link
            href="/"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181d] hover:bg-[#23232a] border border-white/15 text-xs font-bold text-white transition"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-[#76b900]" />
            Admin
          </Link>
        </div>
      </header>

      <div className="max-w-[1440px] mx-auto px-6 md:px-10 py-8 space-y-10">
        {/* Featured Spotlight Hero (GeForce NOW style) */}
        {featuredGame && (
          <section className="relative rounded-2xl overflow-hidden border border-white/15 bg-[#141418] min-h-[340px] md:min-h-[400px] flex items-end shadow-2xl">
            <img
              src={featuredGame.optimized_banner}
              alt={featuredGame.title}
              className="absolute inset-0 w-full h-full object-cover opacity-55"
              loading="eager"
              fetchPriority="high"
              width={1200}
              height={675}
              decoding="async"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0e] via-[#0b0b0e]/65 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0b0b0e] via-[#0b0b0e]/50 to-transparent" />

            <div className="relative z-10 p-8 md:p-12 max-w-2xl space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded bg-[#76b900] text-black text-[11px] font-black uppercase tracking-wider">
                  RTX ON
                </span>
                <span className="px-2.5 py-0.5 rounded bg-white/15 text-white text-[11px] font-bold uppercase tracking-wider border border-white/20">
                  1080p • 60 FPS
                </span>
                <span className="px-2.5 py-0.5 rounded bg-white/15 text-white text-[11px] font-bold uppercase tracking-wider border border-white/20">
                  {featuredGame.min_gpu}
                </span>
              </div>

              <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight">
                {featuredGame.title}
              </h1>
              <p className="text-sm md:text-base text-white/90 font-medium leading-relaxed">
                Stream instantly from TensorDock Cloud GPUs with NVENC ultra-low latency and 3-second auto-termination protection.
              </p>

              <div className="pt-2 flex items-center gap-4">
                <button
                  disabled={launchingId === featuredGame.id}
                  onClick={() => handlePlayGame(featuredGame)}
                  className="px-8 py-3.5 rounded-lg bg-[#76b900] hover:bg-[#86d100] text-black font-black text-sm uppercase tracking-wider flex items-center gap-2.5 shadow-[0_0_25px_rgba(118,185,0,0.4)] transition active:scale-95"
                >
                  <Play className="w-4 h-4 fill-black text-black" />
                  {launchingId === featuredGame.id ? "Connecting..." : "PLAY NOW"}
                </button>
                <span className="text-sm font-bold text-white/90">
                  ${featuredGame.hourly_rate_usd}/hr
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Filter Bar */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 overflow-x-auto">
            <SlidersHorizontal className="w-4 h-4 text-[#76b900] mr-1 shrink-0" />
            {filters.map((f) => {
              const active = selectedFilter === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setSelectedFilter(f.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-extrabold uppercase tracking-wider transition whitespace-nowrap ${
                    active
                      ? "bg-[#76b900] text-black shadow-[0_0_12px_rgba(118,185,0,0.35)]"
                      : "bg-[#18181d] text-white hover:bg-[#23232a] border border-white/10"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            {["ALL", "Steam", "Epic Games", "Ubisoft", "Browser WASM"].map((st) => (
              <button
                key={st}
                onClick={() => setSelectedStore(st)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition whitespace-nowrap ${
                  selectedStore === st
                    ? "bg-white text-black"
                    : "bg-[#18181d] text-white/80 hover:text-white border border-white/10"
                }`}
              >
                {st === "ALL" ? "All Stores" : st}
              </button>
            ))}
          </div>
          <span className="text-xs font-bold text-white/80">
            {filteredGames.length} Titles Available
          </span>
        </section>

        {/* Games Library Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
              <Monitor className="w-5 h-5 text-[#76b900]" />
              Library
            </h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="aspect-[16/10] rounded-xl bg-[#18181d] animate-pulse border border-white/10"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {filteredGames.map((game, index) => (
                <div
                  key={game.id}
                  onClick={() => handlePlayGame(game)}
                  className="group relative rounded-xl overflow-hidden bg-[#141418] border border-white/10 hover:border-[#76b900] transition-all duration-300 cursor-pointer shadow-lg hover:shadow-[0_0_25px_rgba(118,185,0,0.2)]"
                >
                  {/* Poster Image */}
                  <div className="relative aspect-[460/215] overflow-hidden bg-black">
                    <img
                      src={game.optimized_banner}
                      alt={game.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading={index < 12 ? "eager" : "lazy"}
                      fetchPriority={index < 4 ? "high" : "low"}
                      width={460}
                      height={215}
                      decoding="async"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141418] via-transparent to-black/40" />

                    {/* Top Badges */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-black/85 text-white text-[10px] font-black uppercase tracking-wider border border-white/20">
                        {game.store || "Steam"}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                          game.is_free_to_play
                            ? "bg-[#76b900] text-black"
                            : "bg-black/80 text-white border border-white/25"
                        }`}
                      >
                        {game.execution_mode === "BROWSER_WASM"
                          ? "FREE • WASM"
                          : game.is_free_to_play
                          ? `F2P • $${game.hourly_rate_usd}/HR`
                          : `$${game.hourly_rate_usd}/HR`}
                      </span>
                    </div>

                    {/* Hover Play Overlay */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="px-5 py-2.5 rounded-lg bg-[#76b900] text-black font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-xl transform scale-95 group-hover:scale-100 transition">
                        <Play className="w-4 h-4 fill-black text-black" />
                        {launchingId === game.id ? "Starting..." : "Play"}
                      </span>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="p-4 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-white text-sm truncate group-hover:text-[#76b900] transition">
                        {game.title}
                      </h3>
                      <p className="text-xs text-white/70 font-semibold flex items-center gap-1 mt-0.5">
                        <Cpu className="w-3 h-3 text-[#76b900]" />
                        {game.genre ? `${game.genre} • ${game.min_gpu}` : game.min_gpu}
                      </p>
                    </div>
                    <Sparkles className="w-4 h-4 text-white/30 group-hover:text-[#76b900] shrink-0 transition" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* WASM Emulator Modal */}
      {activeWasmGame && (
        <WasmEmulatorModal
          gameTitle={activeWasmGame}
          onClose={() => setActiveWasmGame(null)}
        />
      )}

      {/* GeForce NOW Rig Connection Modal */}
      {sessionModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#141418] border border-[#76b900]/50 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-[0_0_40px_rgba(118,185,0,0.2)]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#76b900]/20 border border-[#76b900] flex items-center justify-center">
                <Server className="w-5 h-5 text-[#76b900]" />
              </div>
              <div>
                <h3 className="font-black text-white text-lg">Rig Ready</h3>
                <p className="text-sm text-white/80 font-semibold">{sessionModal.gameTitle}</p>
              </div>
            </div>

            <div className="bg-[#0b0b0e] p-4 rounded-xl space-y-2.5 border border-white/10 text-sm font-mono">
              <div className="flex justify-between">
                <span className="text-white/70">Node:</span>
                <span className="text-white font-bold">{sessionModal.server?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Stream IP:</span>
                <span className="text-[#76b900] font-black">
                  {sessionModal.server?.ip || "198.51.100.25"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Watchdog:</span>
                <span className="text-white font-bold flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-[#76b900]" />
                  3s Auto-Stop
                </span>
              </div>
            </div>

            <p className="text-xs text-white/80 leading-relaxed font-medium">
              Open <b>Moonlight</b> on Windows or Android, connect to the Stream IP above, and play at 60 FPS with NVENC low-latency encoding.
            </p>

            <button
              onClick={() => setSessionModal(null)}
              className="w-full py-3 bg-[#76b900] hover:bg-[#86d100] text-black rounded-xl text-sm font-black uppercase tracking-wider transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
