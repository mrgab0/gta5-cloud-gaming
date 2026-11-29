"use client";

import { useEffect, useState } from "react";
import { 
  Play, 
  Gamepad2, 
  Flame, 
  Cpu, 
  Sparkles, 
  Layers, 
  Server
} from "lucide-react";
import { useLatencyBeacon, LatencyBadge } from "@/components/LatencyBeacon";
import { WasmEmulatorModal } from "@/components/WasmEmulatorModal";

export default function StorefrontPage() {
  const [games, setGames] = useState<any[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [activeWasmGame, setActiveWasmGame] = useState<string | null>(null);
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [sessionModal, setSessionModal] = useState<any | null>(null);

  const { regions, bestRegion } = useLatencyBeacon();

  useEffect(() => {
    fetchGames();
  }, [selectedFilter]);

  const fetchGames = () => {
    setLoading(true);
    const url = selectedFilter === "ALL" ? "/api/games" : `/api/games?mode=${selectedFilter}`;
    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setGames(data.games);
      })
      .finally(() => setLoading(false));
  };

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
    { id: "ALL", label: "Todos los Juegos", icon: Layers },
    { id: "GPU_HIGH", label: "AAA / RTX 3070+", icon: Flame },
    { id: "GPU_MID", label: "Esports / Competitivo", icon: Gamepad2 },
    { id: "BROWSER_WASM", label: "Retro / Navegador ($0)", icon: Sparkles },
  ];

  return (
    <div className="space-y-10 pb-16">
      {/* Hero Banner with Strong Contrast */}
      <div className="relative rounded-3xl overflow-hidden border border-dark-700 bg-gradient-to-r from-dark-900 via-dark-850 to-dark-900 p-8 md:p-12 shadow-2xl">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/20 border border-green-400 text-green-300 text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-white" /> Cloud Gaming LATAM v2.0
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
            Juega <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-300 to-emerald-400">GTA V</span> y Triple-A en Cualquier PC.
          </h1>
          <p className="text-white text-base md:text-lg leading-relaxed font-medium">
            Streaming directo con decodificación por hardware, latencia ultra-baja y catálogo retro en navegador sin costo de servidor.
          </p>
          
          {/* Latency stats bar with pure white contrast */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <span className="text-xs text-white font-bold uppercase tracking-wider">Latencia hacia nodos:</span>
            {regions.map((r) => (
              <div key={r.id} className="flex items-center gap-2 bg-dark-950 px-3 py-1.5 rounded-lg border border-dark-700 shadow-sm">
                <span className="text-xs text-white font-bold">{r.name}:</span>
                <LatencyBadge ping={r.ping} status={r.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between border-b border-dark-800 pb-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {filters.map((f) => {
            const Icon = f.icon;
            const active = selectedFilter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setSelectedFilter(f.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                  active
                    ? "bg-green-600 text-white shadow-lg shadow-green-600/30 border border-green-400"
                    : "bg-dark-900 text-white hover:bg-dark-800 border border-dark-700"
                }`}
              >
                <Icon className="w-4 h-4 text-white" />
                {f.label}
              </button>
            );
          })}
        </div>

        <span className="text-xs text-white/90 font-bold hidden md:block">
          Mostrando {games.length} títulos
        </span>
      </div>

      {/* Game Grid with Solid White Titles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {loading ? (
          <div className="col-span-full py-16 text-center text-white font-bold text-base">
            Cargando catálogo con CDN ImageKit...
          </div>
        ) : (
          games.map((game) => (
            <div
              key={game.id}
              className="group bg-dark-900 border border-dark-700/80 rounded-2xl overflow-hidden hover:border-green-400 transition-all duration-300 flex flex-col shadow-xl hover:-translate-y-1"
            >
              {/* Banner Image */}
              <div className="relative aspect-[16/10] overflow-hidden bg-dark-950">
                <img
                  src={game.optimized_banner}
                  alt={game.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
                <div className="absolute top-3 right-3">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-black uppercase tracking-wider border shadow-md ${
                      game.execution_mode === "BROWSER_WASM"
                        ? "bg-emerald-500/30 text-emerald-300 border-emerald-400"
                        : game.execution_mode === "GPU_HIGH"
                        ? "bg-purple-500/30 text-purple-300 border-purple-400"
                        : "bg-blue-500/30 text-blue-300 border-blue-400"
                    }`}
                  >
                    {game.execution_mode === "BROWSER_WASM" ? "GRATIS ($0)" : `$${game.hourly_rate_usd}/h`}
                  </span>
                </div>
              </div>

              {/* Game Info with Ultra-Readable White Typography */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-extrabold text-white text-lg group-hover:text-green-300 transition leading-snug">
                    {game.title}
                  </h3>
                  <p className="text-xs text-white/90 font-bold mt-1.5 flex items-center gap-1.5 font-mono">
                    <Cpu className="w-4 h-4 text-green-400" /> Requisito: {game.min_gpu}
                  </p>
                </div>

                <button
                  disabled={launchingId === game.id}
                  onClick={() => handlePlayGame(game)}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-extrabold bg-green-600 hover:bg-green-500 text-white transition shadow-lg shadow-green-600/20 active:scale-95 border border-green-400"
                >
                  <Play className="w-4 h-4 fill-current text-white" />
                  {launchingId === game.id ? "Reservando GPU..." : "JUGAR AHORA"}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* WASM Modal */}
      {activeWasmGame && (
        <WasmEmulatorModal
          gameTitle={activeWasmGame}
          onClose={() => setActiveWasmGame(null)}
        />
      )}

      {/* Session Connected Modal */}
      {sessionModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-dark-700 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-500/20 border border-green-400 flex items-center justify-center text-green-300">
                <Server className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-extrabold text-white text-lg">GPU Asignada con Éxito</h3>
                <p className="text-sm text-white/90 font-medium">{sessionModal.gameTitle}</p>
              </div>
            </div>

            <div className="bg-dark-950 p-4 rounded-xl space-y-2 border border-dark-700 text-sm font-mono">
              <div className="flex justify-between">
                <span className="text-white/80 font-bold">Servidor:</span>
                <span className="text-white font-extrabold">{sessionModal.server?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/80 font-bold">IP de Transmisión:</span>
                <span className="text-green-300 font-extrabold">{sessionModal.server?.ip || "198.51.100.25"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/80 font-bold">Watchdog:</span>
                <span className="text-yellow-300 font-extrabold">Activo (Corte en 3s)</span>
              </div>
            </div>

            <p className="text-xs text-white/90 leading-relaxed font-medium">
              Abre tu cliente <b>Moonlight</b> en Windows o Android, conecta a la IP indicada y disfruta del juego a 60 FPS con decodificación nativa.
            </p>

            <button
              onClick={() => setSessionModal(null)}
              className="w-full py-3 bg-dark-800 hover:bg-dark-700 text-white rounded-xl text-sm font-extrabold transition border border-dark-600 shadow-md"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
