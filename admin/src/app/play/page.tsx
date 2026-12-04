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
  Wallet,
  Crown,
  LogIn,
  LogOut,
} from "lucide-react";
import { useLatencyBeacon, LatencyBadge } from "@/components/LatencyBeacon";
import { WasmEmulatorModal } from "@/components/WasmEmulatorModal";
import { PlayerAuthModal } from "@/components/PlayerAuthModal";
import { PlansAndWalletModal } from "@/components/PlansAndWalletModal";
import { supabaseClient } from "@/lib/supabase";
import { CATALOG_GAMES } from "@/data/games-catalog";

const INITIAL_GAMES = CATALOG_GAMES.map((g) => ({
  ...g,
  optimized_banner: g.imagekit_banner_url,
}));

export default function GeForceNowStorefront() {
  const [games, setGames] = useState<any[]>(INITIAL_GAMES);
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");
  const [selectedStore, setSelectedStore] = useState<string>("ALL");
  const [selectedGenre, setSelectedGenre] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<string>("FEATURED");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(48);
  const [loading, setLoading] = useState(false);
  const [activeWasmGame, setActiveWasmGame] = useState<string | null>(null);
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [sessionModal, setSessionModal] = useState<any | null>(null);
  const [playerUser, setPlayerUser] = useState<{ id: string; email: string } | null>(null);
  const [playerBalance, setPlayerBalance] = useState<number>(0);
  const [playerSessions, setPlayerSessions] = useState<any[]>([]);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [plansWalletTab, setPlansWalletTab] = useState<"plans" | "wallet" | null>(null);
  const [gameDetail, setGameDetail] = useState<any | null>(null);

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

    supabaseClient.auth.getUser().then(({ data }) => {
      if (data?.user) {
        const u = { id: data.user.id, email: data.user.email || "" };
        setPlayerUser(u);
        loadPlayerProfile(u.id, u.email);
      }
    });
  }, []);

  const loadPlayerProfile = (userId: string, email: string) => {
    fetch(`/api/player/profile?userId=${encodeURIComponent(userId)}&email=${encodeURIComponent(email)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.user) {
          setPlayerBalance(Number(data.user.balance_usd || 0));
          setPlayerSessions(data.sessions || []);
        }
      })
      .catch(() => {});
  };

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = games.filter((g) => {
      const matchesTier =
        selectedFilter === "ALL" ||
        (selectedFilter === "F2P" && g.is_free_to_play) ||
        (selectedFilter === "PAID" && !g.is_free_to_play) ||
        g.execution_mode === selectedFilter;
      const matchesStore = selectedStore === "ALL" || g.store === selectedStore;
      const genreStr = (g.genre || "").toLowerCase();
      const matchesGenre =
        selectedGenre === "ALL" ||
        (selectedGenre === "FPS" && (genreStr.includes("fps") || genreStr.includes("shooter"))) ||
        (selectedGenre === "MOBA" && genreStr.includes("moba")) ||
        (selectedGenre === "BR" && genreStr.includes("battle royale")) ||
        (selectedGenre === "RPG" && (genreStr.includes("rpg") || genreStr.includes("mmo"))) ||
        (selectedGenre === "SURVIVAL" && (genreStr.includes("survival") || genreStr.includes("horror"))) ||
        (selectedGenre === "RACING" && (genreStr.includes("racing") || genreStr.includes("sports"))) ||
        (selectedGenre === "INDIE" && (genreStr.includes("indie") || genreStr.includes("retro") || genreStr.includes("platformer") || genreStr.includes("roguelike")));
      const matchesSearch =
        !q ||
        g.title.toLowerCase().includes(q) ||
        genreStr.includes(q) ||
        (g.store && g.store.toLowerCase().includes(q));
      return matchesTier && matchesStore && matchesGenre && matchesSearch;
    });

    if (sortBy === "PRICE_ASC") {
      return [...list].sort((a, b) => Number(a.hourly_rate_usd) - Number(b.hourly_rate_usd));
    }
    if (sortBy === "AZ") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [games, selectedFilter, selectedStore, selectedGenre, sortBy, searchQuery]);

  const featuredGame =
    games.find((g) => g.slug === "gta-v") || games[0] || null;

  const handlePlayGame = async (game: any) => {
    if (game.execution_mode === "BROWSER_WASM") {
      setActiveWasmGame(game.title);
      return;
    }

    if (!playerUser) {
      setShowAuthModal(true);
      return;
    }

    setLaunchingId(game.id);
    try {
      const res = await fetch("/api/matchmaker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: playerUser.id,
          gameId: game.id,
          preferredRegion: bestRegion,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        alert(data.error || "No hay servidores disponibles en este momento.");
      } else {
        // Auto-launch embedded Moonlight if running inside Tauri Windows app
        const tauriInvoke =
          (window as any).__TAURI__?.core?.invoke ||
          (window as any).__TAURI_INTERNALS__?.invoke;
        if (tauriInvoke && data.server?.ip) {
          try {
            await tauriInvoke("launch_moonlight", {
              serverIp: data.server.ip,
              gameTitle: game.title,
            });
          } catch (e) {
            console.warn("Tauri Moonlight auto-launch fallback to modal:", e);
          }
        }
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
    { id: "F2P", label: "Free-to-Play" },
    { id: "PAID", label: "Own / Paid" },
    { id: "GPU_HIGH", label: "RTX ON / AAA" },
    { id: "BROWSER_WASM", label: "Free Instant ($0)" },
  ];

  const genres = [
    { id: "ALL", label: "All Genres" },
    { id: "FPS", label: "FPS / Shooter" },
    { id: "BR", label: "Battle Royale" },
    { id: "MOBA", label: "MOBA" },
    { id: "RPG", label: "RPG / MMO" },
    { id: "SURVIVAL", label: "Survival / Horror" },
    { id: "RACING", label: "Racing / Sports" },
    { id: "INDIE", label: "Indie / Retro" },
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

        <div className="flex items-center gap-2.5">
          {activeRegion && (
            <div className="hidden lg:flex items-center gap-2 bg-[#18181d] border border-white/15 px-3 py-1.5 rounded-lg">
              <span className="text-xs text-white/80 font-bold">{activeRegion.name}</span>
              <LatencyBadge ping={activeRegion.ping} status={activeRegion.status} />
            </div>
          )}

          <button
            onClick={() => setPlansWalletTab("plans")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181d] hover:bg-[#23232a] border border-white/15 text-xs font-bold text-white transition"
          >
            <Crown className="w-3.5 h-3.5 text-[#76b900]" />
            Plans
          </button>

          <button
            onClick={() => setPlansWalletTab("wallet")}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181d] hover:bg-[#23232a] border border-[#76b900]/40 text-xs font-black text-white transition"
          >
            <Wallet className="w-3.5 h-3.5 text-[#76b900]" />
            ${playerBalance.toFixed(2)}
            <span className="text-[#76b900] ml-0.5">+</span>
          </button>

          {playerUser ? (
            <button
              onClick={async () => {
                await supabaseClient.auth.signOut();
                setPlayerUser(null);
                setPlayerBalance(0);
              }}
              title={playerUser.email}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181d] hover:bg-[#23232a] border border-white/15 text-xs font-bold text-white transition"
            >
              <LogOut className="w-3.5 h-3.5 text-red-400" />
              <span className="hidden sm:inline max-w-[100px] truncate">{playerUser.email}</span>
            </button>
          ) : (
            <button
              onClick={() => setShowAuthModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#76b900] hover:bg-[#86d100] text-xs font-black text-black transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </button>
          )}

          <Link
            href="/"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181d] hover:bg-[#23232a] border border-white/15 text-xs font-bold text-white transition"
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
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    <div className="w-2 h-4 bg-[#76b900] rounded"></div>
                    <div className="w-2 h-3 bg-[#76b900] rounded opacity-80"></div>
                    <div className="w-2 h-2 bg-[#76b900] rounded opacity-60"></div>
                  </div>
                  <span className="text-sm font-bold text-white/90">
                    {featuredGame.fps_limit || 60} FPS
                  </span>
                </div>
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
            {["ALL", "Steam", "Epic Games", "Ubisoft", "Battle.net", "GOG", "Browser WASM"].map((st) => (
              <button
                key={st}
                onClick={() => { setSelectedStore(st); setVisibleCount(48); }}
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
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedGenre}
              onChange={(e) => { setSelectedGenre(e.target.value); setVisibleCount(48); }}
              className="px-3 py-1.5 rounded-lg bg-[#18181d] text-white text-xs font-bold border border-white/15 outline-none focus:border-[#76b900]"
            >
              {genres.map((g) => (
                <option key={g.id} value={g.id} className="bg-[#141418] text-white">
                  {g.label}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-[#18181d] text-white text-xs font-bold border border-white/15 outline-none focus:border-[#76b900]"
            >
              <option value="FEATURED" className="bg-[#141418] text-white">Sort: Featured</option>
              <option value="PRICE_ASC" className="bg-[#141418] text-white">Sort: Price Low-High</option>
              <option value="AZ" className="bg-[#141418] text-white">Sort: A–Z</option>
            </select>
            <span className="text-xs font-bold text-white/80 ml-2">
              {filteredGames.length} Titles
            </span>
          </div>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="aspect-[460/215] rounded-2xl bg-[#18181d] animate-pulse border border-white/10"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6">
              {filteredGames.map((game, index) => (
                <div
                  key={game.id}
                  onClick={() => setGameDetail(game)}
                  className="group relative rounded-2xl overflow-hidden bg-[#141418] border border-white/10 hover:border-[#76b900] transition-all duration-300 cursor-pointer shadow-lg hover:shadow-[0_0_30px_rgba(118,185,0,0.25)]"
                >
                  {/* Poster Image - full visible, no crop */}
                  <div className="relative aspect-[460/215] bg-transparent flex items-center justify-center">
                    <img
                      src={game.optimized_banner}
                      alt={game.title}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                      loading={index < 12 ? "eager" : "lazy"}
                      fetchPriority={index < 4 ? "high" : "low"}
                      width={460}
                      height={215}
                      decoding="async"
                    />

                    {/* Top Badges: Store + battery bars */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-black/30 text-white text-[10px] font-black uppercase tracking-wider border border-white/20 backdrop-blur-sm">
                        {game.store || "Steam"}
                      </span>
                      <div className="flex gap-1">
                        <div className="w-2 h-4 bg-[#76b900] rounded"></div>
                        <div className="w-2 h-3 bg-[#76b900] rounded opacity-80"></div>
                        <div className="w-2 h-2 bg-[#76b900] rounded opacity-60"></div>
                      </div>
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
                        {game.genre ? `${game.genre} • ${game.min_gpu} a ${game.fps_limit || 60} FPS` : `${game.min_gpu} a ${game.fps_limit || 60} FPS`}
                      </p>
                    </div>
                    <Sparkles className="w-4 h-4 text-white/30 group-hover:text-[#76b900] shrink-0 transition" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {filteredGames.length > visibleCount && (
            <div className="pt-6 flex justify-center">
              <button
                onClick={() => setVisibleCount((c) => c + 48)}
                className="px-6 py-3 rounded-xl bg-[#18181d] hover:bg-[#23232a] border border-white/15 text-sm font-extrabold text-white transition"
              >
                Load More ({filteredGames.length - visibleCount} remaining)
              </button>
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

      {/* Auth Modal */}
      {showAuthModal && (
        <PlayerAuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={(u) => {
            setPlayerUser(u);
            loadPlayerProfile(u.id, u.email);
          }}
        />
      )}

      {/* Plans & Wallet Modal */}
      {plansWalletTab && (
        <PlansAndWalletModal
          initialTab={plansWalletTab}
          balance={playerBalance}
          sessions={playerSessions}
          onClose={() => setPlansWalletTab(null)}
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

      {/* Game Detail Layer (GeForce NOW style) */}
      {gameDetail && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-6 md:p-12"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGameDetail(null);
          }}
        >
          <div
            className="bg-[#0f0f13] border border-white/20 rounded-3xl max-w-5xl w-full max-h-[90vh] overflow-hidden shadow-[0_0_60px_rgba(118,185,0,0.3)] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header: Big Banner */}
            <div className="relative h-64 md:h-80 overflow-hidden">
              <img
                src={gameDetail.optimized_banner}
                alt={gameDetail.title}
                className="absolute inset-0 w-full h-full object-cover opacity-60"
                loading="eager"
                decoding="async"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0f0f13] via-transparent to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#0f0f13]/80" />
              <button
                onClick={() => setGameDetail(null)}
                className="absolute top-4 left-4 z-10 w-10 h-10 rounded-full bg-black/60 backdrop-blur text-white flex items-center justify-center hover:bg-[#76b900] hover:text-black transition"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
              <div className="absolute bottom-4 left-4 flex items-center gap-2">
                <span className="px-3 py-1 rounded bg-[#76b900] text-black text-[11px] font-black uppercase tracking-wider">
                  {gameDetail.store || "Steam"}
                </span>
                <div className="flex gap-1">
                  <div className="w-2 h-4 bg-[#76b900] rounded"></div>
                  <div className="w-2 h-3 bg-[#76b900] rounded opacity-80"></div>
                  <div className="w-2 h-2 bg-[#76b900] rounded opacity-60"></div>
                </div>
                <span className="px-3 py-1 rounded text-[11px] font-black uppercase tracking-wider border border-white/20 bg-black/40">
                  {gameDetail.fps_limit || 60} FPS
                </span>
              </div>
            </div>

            {/* Body */}
            <div className="p-8 md:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Info */}
              <div className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <span className="px-3 py-1.5 rounded-xl bg-[#1a1a20] border border-white/10 text-[#76b900] text-[11px] font-black uppercase tracking-wider">
                    RTX ON
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-[#1a1a20] border border-white/10 text-white text-[11px] font-black uppercase tracking-wider">
                    1080p • 60 FPS
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-[#1a1a20] border border-white/10 text-white text-[11px] font-black uppercase tracking-wider">
                    NVENC Low Latency
                  </span>
                </div>

                <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight leading-tight">
                  {gameDetail.title}
                </h2>

                <p className="text-white/80 text-lg font-medium leading-relaxed">
                  {gameDetail.description}
                </p>

                <div className="bg-[#1a1a20] border border-white/10 rounded-2xl p-6 space-y-4">
                  <div className="flex justify-between items-center border-b border-white/5 pb-3">
                    <span className="text-white/60 text-sm font-semibold">Execution Mode</span>
                    <span className="text-white font-bold text-sm capitalize">{gameDetail.execution_mode}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-white/5 pb-3">
                    <span className="text-white/60 text-sm font-semibold">Minimum GPU</span>
                    <span className="text-white font-bold text-sm">{gameDetail.min_gpu}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-white/5 pb-3">
                    <span className="text-white/60 text-sm font-semibold">Store</span>
                    <span className="text-white font-bold text-sm">{gameDetail.store}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-white/60 text-sm font-semibold">Max FPS</span>
                    <span className="text-[#76b900] font-black text-lg">
                      {gameDetail.fps_limit || 60} FPS
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-2">
                  {gameDetail.execution_mode === "BROWSER_WASM" ? (
                    <button
                      onClick={() => {
                        setGameDetail(null);
                        setActiveWasmGame(gameDetail.title);
                      }}
                      className="flex-1 py-4 rounded-xl bg-[#76b900] hover:bg-[#86d100] text-black font-black text-sm uppercase tracking-wider shadow-[0_0_20px_rgba(118,185,0,0.4)] transition"
                    >
                      PLAY IN BROWSER
                    </button>
                  ) : (
                    <button
                      disabled={launchingId === gameDetail.id}
                      onClick={() => {
                        setGameDetail(null);
                        handlePlayGame(gameDetail);
                      }}
                      className="flex-1 py-4 rounded-xl bg-[#76b900] hover:bg-[#86d100] text-black font-black text-sm uppercase tracking-wider shadow-[0_0_20px_rgba(118,185,0,0.4)] transition disabled:opacity-50"
                    >
                      {launchingId === gameDetail.id ? "Connecting..." : "PLAY NOW ON CLOUD"}
                    </button>
                  )}
                  <button
                    onClick={() => setGameDetail(null)}
                    className="flex-1 py-4 rounded-xl bg-[#1a1a20] hover:bg-[#23232a] border border-white/15 text-white font-bold text-sm uppercase tracking-wider transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              {/* Right Column: Quick Stats */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-[#1a1a20] border border-white/10 rounded-2xl p-6 space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#76b900]/20 flex items-center justify-center">
                      <Monitor className="w-5 h-5 text-[#76b900]" />
                    </div>
                    <div>
                      <p className="text-xs text-white/60 font-bold uppercase tracking-wider">Stream Quality</p>
                      <p className="text-white font-bold">1080p @ 60 FPS</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#76b900]/20 flex items-center justify-center">
                      <Zap className="w-5 h-5 text-[#76b900]" />
                    </div>
                    <div>
                      <p className="text-xs text-white/60 font-bold uppercase tracking-wider">Latency</p>
                      <p className="text-white font-bold">{activeRegion?.ping || "—"} ms</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#76b900]/20 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5 text-[#76b900]" />
                    </div>
                    <div>
                      <p className="text-xs text-white/60 font-bold uppercase tracking-wider">Protection</p>
                      <p className="text-white font-bold">3s Auto-Stop</p>
                    </div>
                  </div>
                </div>

                <div className="bg-[#1a1a20] border border-white/10 rounded-2xl p-6">
                  <p className="text-xs text-white/60 font-bold uppercase tracking-wider mb-3">Recommended Rig</p>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-white/60">GPU</span>
                      <span className="text-white font-bold">{gameDetail.min_gpu}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-white/60">Client</span>
                      <span className="text-white font-bold">Moonlight App</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-white/60">Connection</span>
                      <span className="text-white font-bold">Ethernet / 5GHz WiFi</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
