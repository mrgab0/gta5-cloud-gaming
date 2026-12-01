"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Play,
  Search,
  Monitor,
  LayoutDashboard,
  ShieldCheck,
  Zap,
  X,
  ArrowLeft,
} from "lucide-react";
import { invoke } from "@tauri-apps/api/core";
import { fetchGames, matchmakerLaunch } from "./lib/api";

type Game = {
  id: string;
  title: string;
  slug: string;
  execution_mode: string;
  store: string;
  genre: string;
  min_gpu: string;
  hourly_rate_usd: number;
  fps_limit: number;
  is_free_to_play: boolean;
  imagekit_banner_url: string;
};

export default function CloudNowClient() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStore, setSelectedStore] = useState("ALL");
  const [sessionModal, setSessionModal] = useState<any | null>(null);
  const [connecting, setConnecting] = useState(false);

  const regions = [
    { id: "miami", name: "Miami", ping: 42 },
    { id: "dallas", name: "Dallas", ping: 78 },
    { id: "sao-paulo", name: "São Paulo", ping: 31 },
  ];
  const [activeRegion, setActiveRegion] = useState(regions[0]);

  useEffect(() => {
    fetchGames()
      .then((data) => setGames(data))
      .finally(() => setLoading(false));
  }, []);

  const filteredGames = useMemo(() => {
    return games.filter((g) => {
      const matchesStore = selectedStore === "ALL" || g.store === selectedStore;
      const matchesSearch =
        !searchQuery.trim() ||
        g.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (g.genre && g.genre.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesStore && matchesSearch;
    });
  }, [games, selectedStore, searchQuery]);

  const handlePlayGame = async (game: Game) => {
    setConnecting(true);
    try {
      const data = await matchmakerLaunch({
        userId: "00000000-0000-0000-0000-000000000001",
        gameId: game.id,
        preferredRegion: activeRegion.id,
      });

      if (!data.success) {
        alert(data.error || "No hay servidores disponibles en este momento.");
        setConnecting(false);
        return;
      }

      setSessionModal({
        gameTitle: game.title,
        server: data.server || { name: activeRegion.name, ip: "0.0.0.0" },
        sessionId: data.sessionId || "local",
      });

      // Lanzar Moonlight hacia la IP del host
      const ip = data.server?.ip || "0.0.0.0";
      try {
        await invoke("launch_moonlight", { ip });
      } catch (e: any) {
        alert(`No se pudo lanzar Moonlight automáticamente: ${e?.message || e}\n\nInstala Moonlight en Windows y conecta manualmente a: ${ip}`);
      }
    } catch (e: any) {
      alert("Error al contactar el Matchmaker: " + e.message);
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = () => {
    setSessionModal(null);
  };

  const stores = ["ALL", "Steam", "Epic Games", "Ubisoft", "Browser WASM"];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0b0e] text-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#76b900] flex items-center justify-center animate-pulse">
            <Zap className="w-5 h-5 text-black" />
          </div>
          <p className="font-bold text-white">Conectando con CloudNow...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b0e] text-white">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#0b0b0e]/90 backdrop-blur-md border-b border-white/10 px-6 py-3.5 flex items-center justify-between gap-4">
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
                Windows Client • TensorDock
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center bg-[#18181d] border border-white/15 rounded-lg px-3 py-1.5 w-72">
            <Search className="w-4 h-4 text-white/60 mr-2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar GTA V, Dota 2..."
              className="bg-transparent text-sm text-white placeholder-white/50 outline-none w-full font-medium"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 bg-[#18181d] border border-white/15 px-3 py-1.5 rounded-lg">
            <span className="text-xs text-white/80 font-bold">{activeRegion.name}</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                activeRegion.ping < 70 ? "text-[#76b900]" : activeRegion.ping < 120 ? "text-yellow-400" : "text-red-400"
              }`}
            >
              {activeRegion.ping} ms
            </span>
          </div>

          <button
            onClick={() => {
              const idx = regions.findIndex((r) => r.id === activeRegion.id);
              setActiveRegion(regions[(idx + 1) % regions.length]);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#18181d] hover:bg-[#23232a] border border-white/15 text-xs font-bold text-white transition"
          >
            <Monitor className="w-3.5 h-3.5 text-[#76b900]" />
            Cambiar región
          </button>
        </div>
      </header>

      <div className="max-w-[1440px] mx-auto px-6 py-8 space-y-10">
        {/* Filtros */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2 overflow-x-auto">
            {stores.map((st) => (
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
            {filteredGames.length} Títulos disponibles
          </span>
        </section>

        {/* Grid */}
        <section>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredGames.map((game, index) => (
              <div
                key={game.id}
                onClick={() => handlePlayGame(game)}
                className="group relative rounded-2xl overflow-hidden bg-[#141418] border border-white/10 hover:border-[#76b900] transition-all duration-300 cursor-pointer shadow-lg hover:shadow-[0_0_30px_rgba(118,185,0,0.25)]"
              >
                <div className="relative aspect-[460/215] bg-transparent flex items-center justify-center">
                  <img
                    src={game.imagekit_banner_url}
                    alt={game.title}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                    loading={index < 12 ? "eager" : "lazy"}
                    fetchPriority={index < 4 ? "high" : "low"}
                    width={460}
                    height={215}
                    decoding="async"
                  />
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-black/30 text-white text-[10px] font-black uppercase tracking-wider border border-white/20 backdrop-blur-sm">
                      {game.store}
                    </span>
                    <div className="flex gap-1">
                      <div className="w-2 h-4 bg-[#76b900] rounded"></div>
                      <div className="w-2 h-3 bg-[#76b900] rounded opacity-80"></div>
                      <div className="w-2 h-2 bg-[#76b900] rounded opacity-60"></div>
                    </div>
                  </div>
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="px-5 py-2.5 rounded-lg bg-[#76b900] text-black font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-xl transform scale-95 group-hover:scale-100 transition">
                      <Play className="w-4 h-4 fill-black text-black" />
                      {connecting ? "Conectando..." : "Jugar"}
                    </span>
                  </div>
                </div>
                <div className="p-4 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-white text-sm truncate group-hover:text-[#76b900] transition">
                      {game.title}
                    </h3>
                    <p className="text-xs text-white/70 font-semibold flex items-center gap-1 mt-0.5">
                      <span className="text-[#76b900]">▶</span>
                      {game.genre ? `${game.genre} • ${game.min_gpu} a ${game.fps_limit} FPS` : `${game.min_gpu} a ${game.fps_limit} FPS`}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Sesión activa */}
      {sessionModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#141418] border border-[#76b900]/50 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-[0_0_40px_rgba(118,185,0,0.2)]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#76b900]/20 border border-[#76b900] flex items-center justify-center">
                <Monitor className="w-5 h-5 text-[#76b900]" />
              </div>
              <div>
                <h3 className="font-black text-white text-lg">Rig Conectado</h3>
                <p className="text-sm text-white/80 font-semibold">{sessionModal.gameTitle}</p>
              </div>
            </div>
            <div className="bg-[#0b0b0e] p-4 rounded-xl space-y-2.5 border border-white/10 text-sm font-mono">
              <div className="flex justify-between">
                <span className="text-white/70">Nodo:</span>
                <span className="text-white font-bold">{sessionModal.server?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">IP Stream:</span>
                <span className="text-[#76b900] font-black">{sessionModal.server?.ip}</span>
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
              Moonlight debería haberse lanzado automáticamente. Si no, abre Moonlight y conéctate a la IP de arriba.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setSessionModal(null)}
                className="flex-1 py-3 rounded-xl bg-[#1a1a20] hover:bg-[#23232a] border border-white/15 text-white font-bold text-sm uppercase tracking-wider transition"
              >
                Cerrar sesión
              </button>
              <button
                onClick={handleDisconnect}
                className="flex-1 py-3 rounded-xl bg-[#76b900] hover:bg-[#86d100] text-black font-black text-sm uppercase tracking-wider transition"
              >
                Desconectar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
