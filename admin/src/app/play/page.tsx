"use client";

import { useEffect, useState } from "react";
import { 
  Play, 
  Gamepad2, 
  Flame, 
  Cpu, 
  Sparkles, 
  Layers, 
  Wallet, 
  Server,
  ExternalLink,
  ChevronRight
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
          userId: "00000000-0000-0000-0000-000000000001", // Demo player wallet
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
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden border border-dark-800 bg-gradient-to-r from-dark-900 via-dark-850 to-dark-900 p-8 md:p-12 shadow-2xl">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/30 text-green-400 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Cloud Gaming LATAM v2.0
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Juega <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-500">GTA V</span> y Triple-A en Cualquier PC.
          </h1>
          <p className="text-gray-400 text-sm md:text-base leading-relaxed">
            Streaming directo con decodificación por hardware, latencia ultra-baja y catálogo retro en navegador sin costo de servidor.
          </p>
          
          {/* Latency stats bar */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <span className="text-xs text-gray-500 font-medium">Latencia hacia nodos:</span>
            {regions.map((r) => (
              <div key={r.id} className="flex items-center gap-1.5 bg-dark-950/80 px-2.5 py-1 rounded-lg border border-dark-800">
                <span className="text-xs text-gray-300">{r.name}:</span>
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
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition ${
                  active
                    ? "bg-green-600 text-white shadow-lg shadow-green-600/20"
                    : "bg-dark-900 text-gray-400 hover:text-white hover:bg-dark-800 border border-dark-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {f.label}
              </button>
            );
          })}
        </div>

        <span className="text-xs text-gray-500 hidden md:block">
          Mostrando {games.length} títulos
        </span>
      </div>

      {/* Game Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {loading ? (
          <div className="col-span-full py-16 text-center text-gray-500">
            Cargando catálogo con CDN ImageKit...
          </div>
        ) : (
          games.map((game) => (
            <div
              key={game.id}
              className="group bg-dark-900 border border-dark-800 rounded-2xl overflow-hidden hover:border-green-500/40 transition-all duration-300 flex flex-col shadow-lg hover:-translate-y-1"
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
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                      game.execution_mode === "BROWSER_WASM"
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                        : game.execution_mode === "GPU_HIGH"
                        ? "bg-purple-500/20 text-purple-400 border border-purple-500/40"
                        : "bg-blue-500/20 text-blue-400 border border-blue-500/40"
                    }`}
                  >
                    {game.execution_mode === "BROWSER_WASM" ? "GRATIS ($0)" : `$${game.hourly_rate_usd}/h`}
                  </span>
                </div>
              </div>

              {/* Game Info */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-bold text-white text-base group-hover:text-green-400 transition">
                    {game.title}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5 font-mono">
                    <Cpu className="w-3.5 h-3.5" /> Requisito: {game.min_gpu}
                  </p>
                </div>

                <button
                  disabled={launchingId === game.id}
                  onClick={() => handlePlayGame(game)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold bg-green-600 hover:bg-green-500 text-white transition shadow-md shadow-green-600/10 active:scale-95"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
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
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-dark-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/30 flex items-center justify-center text-green-400">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-base">GPU Asignada con Éxito</h3>
                <p className="text-xs text-gray-400">{sessionModal.gameTitle}</p>
              </div>
            </div>

            <div className="bg-dark-950 p-4 rounded-xl space-y-2 border border-dark-800 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-gray-500">Servidor:</span>
                <span className="text-white">{sessionModal.server?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">IP de Transmisión:</span>
                <span className="text-green-400">{sessionModal.server?.ip || "198.51.100.25"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Watchdog:</span>
                <span className="text-yellow-400">Activo (Corte en 3s)</span>
              </div>
            </div>

            <p className="text-xs text-gray-400 leading-relaxed">
              Abre tu cliente <b>Moonlight</b> en Windows o Android, conecta a la IP indicada y disfruta del juego a 60 FPS con decodificación nativa.
            </p>

            <button
              onClick={() => setSessionModal(null)}
              className="w-full py-2.5 bg-dark-800 hover:bg-dark-700 text-white rounded-xl text-xs font-semibold transition"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
