"use client";

import { useEffect, useState } from "react";
import { AlertOctagon, RefreshCw, User, Clock } from "lucide-react";

export default function SessionsPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [killingId, setKillingId] = useState<string | null>(null);

  const fetchSessions = () => {
    setLoading(true);
    fetch("/api/admin/sessions")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setSessions(data.sessions);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchSessions();
    const interval = setInterval(fetchSessions, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleKillSession = async (sessionId: string) => {
    if (!confirm("¿SEGURO? Esto cortará inmediatamente la transmisión del jugador y devolverá la GPU al pool.")) {
      return;
    }

    setKillingId(sessionId);
    try {
      const res = await fetch("/api/admin/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json();
      if (!data.success) alert(data.error);
      fetchSessions();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setKillingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">Sesiones de Juego en Vivo</h2>
          <p className="text-sm text-white/90 font-medium mt-1">
            Monitoreo en tiempo real de jugadores, consumo de saldo y botón de corte de emergencia.
          </p>
        </div>
        <button
          onClick={fetchSessions}
          className="flex items-center gap-2 px-4 py-2 bg-dark-800 hover:bg-dark-700 text-sm font-bold rounded-lg text-white border border-dark-600 transition shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 text-white ${loading ? "animate-spin" : ""}`} />
          Refrescar
        </button>
      </div>

      <div className="bg-dark-900 border border-dark-700/80 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-white">
            <thead className="bg-dark-950 text-xs text-white/90 font-bold uppercase border-b border-dark-700">
              <tr>
                <th className="px-6 py-4">Usuario</th>
                <th className="px-6 py-4">Juego</th>
                <th className="px-6 py-4">Servidor GPU</th>
                <th className="px-6 py-4">Tiempo</th>
                <th className="px-6 py-4">Costo Acumulado</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4 text-right">Interrupción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-800 font-medium">
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-white/80 font-bold">
                    No hay sesiones activas en este momento.
                  </td>
                </tr>
              ) : (
                sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-dark-800/60 transition">
                    <td className="px-6 py-4 font-bold text-white flex items-center gap-2">
                      <User className="w-4 h-4 text-green-400" />
                      <div>
                        <p className="text-white font-bold">{s.users?.email || "Desconocido"}</p>
                        <p className="text-xs text-green-300 font-bold font-mono">
                          Saldo: ${Number(s.users?.balance_usd || 0).toFixed(2)}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-white font-extrabold">
                      {s.games?.title || "Juego no especificado"}
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-white/90 font-bold">
                      {s.servers?.name} ({s.servers?.gpu_model})
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-white font-bold">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-white/70" />
                        {s.total_minutes} min
                      </span>
                    </td>
                    <td className="px-6 py-4 font-extrabold text-white font-mono text-base">
                      ${Number(s.total_cost_usd || 0).toFixed(4)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${
                          s.status === "ACTIVE"
                            ? "bg-green-500/20 text-green-300 border-green-400 animate-pulse"
                            : "bg-gray-700 text-white border-gray-500"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {s.status === "ACTIVE" && (
                        <button
                          disabled={killingId === s.id}
                          onClick={() => handleKillSession(s.id)}
                          className="px-3.5 py-1.5 bg-red-600/30 text-red-300 hover:bg-red-600/50 border border-red-400 rounded-lg text-xs font-extrabold transition inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <AlertOctagon className="w-4 h-4 text-white" />
                          Cortar Sesión
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
