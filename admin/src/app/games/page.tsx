"use client";

import { useEffect, useState } from "react";
import { Save, Cpu, DollarSign, RefreshCw } from "lucide-react";

interface CatalogGame {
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
}

export default function GamesPricesPage() {
  const [games, setGames] = useState<CatalogGame[]>([]);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [edits, setEdits] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/games")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && Array.isArray(data.games)) {
          setGames(data.games);
        }
      })
      .catch(() => {});

    fetch("/api/admin/games")
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.prices) {
          setPrices(data.prices);
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (slug: string) => {
    const value = edits[slug];
    if (value === undefined || value === prices[slug]) return;

    setSaving(slug);
    try {
      const res = await fetch("/api/admin/games", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, hourly_rate_usd: value }),
      });
      const data = await res.json();
      if (data.success) {
        setPrices((p) => ({ ...p, [slug]: value }));
        setEdits((e) => { const n = { ...e }; delete n[slug]; return n; });
        setSaved(slug);
        setTimeout(() => setSaved(null), 2000);
      }
    } catch {
      // ignore
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0e] text-white p-6 md:p-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Juegos y Precios</h1>
          <p className="text-white/70 text-sm mt-1">
            Edita la tarifa por hora (USD) de cada juego. Los cambios se reflejan
            inmediatamente en el panel de control y el matchmaker.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.location.reload()}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#18181d] border border-white/10 text-white/80 text-sm font-bold hover:bg-[#23232a] transition"
          >
            <RefreshCw className="w-4 h-4" /> Recargar
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-[#141418] border border-white/10 shadow-xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/10 bg-[#0b0b0e]/50">
              <th className="p-4 text-xs font-black text-white/80 uppercase tracking-wider">Juego</th>
              <th className="p-4 text-xs font-black text-white/80 uppercase tracking-wider">Tienda</th>
              <th className="p-4 text-xs font-black text-white/80 uppercase tracking-wider">Modo</th>
              <th className="p-4 text-xs font-black text-white/80 uppercase tracking-wider">FPS Límite</th>
              <th className="p-4 text-xs font-black text-white/80 uppercase tracking-wider text-right">Precio / hora</th>
              <th className="p-4 text-xs font-black text-white/80 uppercase tracking-wider">Estado</th>
            </tr>
          </thead>
          <tbody>
            {games.map((game) => {
              const currentPrice = prices[game.slug] ?? game.hourly_rate_usd;
              const editValue = edits[game.slug];
              const isEditing = editValue !== undefined;
              return (
                <tr
                  key={game.slug}
                  className="border-b border-white/5 hover:bg-[#18181d]/40 transition"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <Cpu className="w-4 h-4 text-[#76b900] shrink-0" />
                      <span className="font-bold text-white">{game.title}</span>
                      <span className="text-xs text-white/50">{game.store}</span>
                    </div>
                    <p className="text-xs text-white/60 mt-1">{game.genre}</p>
                  </td>
                  <td className="p-4">
                    <span className="px-2 py-1 rounded bg-[#1a1a20] border border-white/10 text-[10px] font-bold text-white/90 uppercase">
                      {game.store}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className="text-xs text-white/80 capitalize">{game.execution_mode}</span>
                  </td>
                  <td className="p-4">
                    <span className="text-xs font-bold text-[#76b900]">
                      {game.fps_limit || 60} FPS
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    {isEditing ? (
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={editValue}
                        className="w-24 bg-[#0b0b0e] border border-white/10 rounded px-2 py-1.5 text-xs font-bold text-white focus:border-[#76b900] outline-none"
                        onChange={(e) => setEdits((s) => ({ ...s, [game.slug]: parseFloat(e.target.value) || 0 }))}
                        onBlur={() => handleSave(game.slug)}
                        onKeyDown={(e) => e.key === "Enter" && handleSave(game.slug)}
                      />
                    ) : (
                      <span className="font-bold text-white flex items-center justify-end gap-1">
                        ${currentPrice.toFixed(2)}
                        <DollarSign className="w-3 h-3 text-[#76b900] ml-1" />
                      </span>
                    )}
                  </td>
                  <td className="p-4">
                    {saving === game.slug ? (
                      <span className="text-[10px] text-white/60 font-bold animate-pulse">Guardando...</span>
                    ) : saved === game.slug ? (
                      <span className="text-[10px] text-[#76b900] font-bold">Guardado ✓</span>
                    ) : (
                      <button
                        onClick={() => setEdits((s) => ({ ...s, [game.slug]: currentPrice }))}
                        className="text-[10px] text-white/60 hover:text-[#76b900] font-bold underline"
                      >
                        Editar
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {Object.keys(edits).length > 0 && (
        <div className="mt-6 p-4 rounded-xl bg-[#76b900]/10 border border-[#76b900]/30 flex items-center gap-3">
          <Save className="w-5 h-5 text-[#76b900]" />
          <span className="text-sm text-white">
            Tienes {Object.keys(edits).length} cambio(s) pendiente(s). Haz clic en "Editar" o presiona Enter en cada campo para guardar.
          </span>
        </div>
      )}
    </div>
  );
}
