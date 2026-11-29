"use client";

import { useEffect, useState } from "react";
import { Server, Play, Square, Trash2, RefreshCw } from "lucide-react";

export default function ServersPage() {
  const [servers, setServers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchServers = () => {
    setLoading(true);
    fetch("/api/admin/servers")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setServers(data.servers);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchServers();
  }, []);

  const handleAction = async (serverId: string, tensordockId: string, action: string) => {
    if (!confirm(`¿Confirmas ejecutar '${action}' en el servidor ${tensordockId}?`)) return;

    setActionLoading(serverId);
    try {
      const res = await fetch("/api/admin/servers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serverId, tensordockId, action }),
      });
      const data = await res.json();
      if (!data.success) alert(data.error);
      fetchServers();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">Flota de Servidores (TensorDock)</h2>
          <p className="text-sm text-white/90 font-medium mt-1">
            Gestión de instancias GPU, encendido, apagado y aprovisionamiento.
          </p>
        </div>
        <button
          onClick={fetchServers}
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
                <th className="px-6 py-4">Nombre / ID</th>
                <th className="px-6 py-4">Región</th>
                <th className="px-6 py-4">GPU</th>
                <th className="px-6 py-4">IP Pública</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4">Costo / Hora</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-800 font-medium">
              {servers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-white/80 font-bold">
                    {loading ? "Cargando instancias..." : "No hay servidores registrados en la base de datos."}
                  </td>
                </tr>
              ) : (
                servers.map((s) => (
                  <tr key={s.id} className="hover:bg-dark-800/60 transition">
                    <td className="px-6 py-4 font-bold text-white flex items-center gap-2.5">
                      <Server className="w-4 h-4 text-green-400" />
                      <div>
                        <p className="text-white font-bold">{s.name}</p>
                        <p className="text-xs text-white/70 font-mono">{s.tensordock_id}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 uppercase text-xs font-extrabold tracking-wider text-white/90">
                      {s.region}
                    </td>
                    <td className="px-6 py-4 text-white font-bold">{s.gpu_model}</td>
                    <td className="px-6 py-4 font-mono text-xs text-green-300 font-bold">
                      {s.ip_address || "Sin IP"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${
                          s.status === "IDLE"
                            ? "bg-blue-500/20 text-blue-300 border-blue-400"
                            : s.status === "IN_USE"
                            ? "bg-green-500/20 text-green-300 border-green-400"
                            : "bg-gray-700 text-white border-gray-500"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-extrabold text-white">${s.cost_per_hour}/h</td>
                    <td className="px-6 py-4 text-right space-x-2">
                      {s.status === "STOPPED" ? (
                        <button
                          disabled={actionLoading === s.id}
                          onClick={() => handleAction(s.id, s.tensordock_id, "start")}
                          className="px-3 py-1.5 bg-green-600/30 text-green-300 border border-green-400 hover:bg-green-600/50 rounded text-xs font-bold transition inline-flex items-center gap-1 shadow-sm"
                        >
                          <Play className="w-3.5 h-3.5 text-white fill-current" /> Iniciar
                        </button>
                      ) : (
                        <button
                          disabled={actionLoading === s.id}
                          onClick={() => handleAction(s.id, s.tensordock_id, "stop")}
                          className="px-3 py-1.5 bg-yellow-600/30 text-yellow-300 border border-yellow-400 hover:bg-yellow-600/50 rounded text-xs font-bold transition inline-flex items-center gap-1 shadow-sm"
                        >
                          <Square className="w-3.5 h-3.5 text-white fill-current" /> Detener
                        </button>
                      )}
                      <button
                        disabled={actionLoading === s.id}
                        onClick={() => handleAction(s.id, s.tensordock_id, "delete")}
                        className="px-3 py-1.5 bg-red-600/30 text-red-300 border border-red-400 hover:bg-red-600/50 rounded text-xs font-bold transition inline-flex items-center gap-1 shadow-sm"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-white" /> Eliminar
                      </button>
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
