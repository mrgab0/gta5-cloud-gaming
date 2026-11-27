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
          <h2 className="text-2xl font-bold text-white">Flota de Servidores (TensorDock)</h2>
          <p className="text-sm text-gray-400 mt-1">
            Gestión de instancias GPU, encendido, apagado y aprovisionamiento.
          </p>
        </div>
        <button
          onClick={fetchServers}
          className="flex items-center gap-2 px-3 py-2 bg-dark-800 hover:bg-dark-700 text-sm font-medium rounded-lg text-gray-200 border border-dark-700 transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refrescar
        </button>
      </div>

      <div className="bg-dark-900 border border-dark-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-dark-950 text-xs text-gray-400 uppercase border-b border-dark-800">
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
            <tbody className="divide-y divide-dark-800">
              {servers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                    {loading ? "Cargando instancias..." : "No hay servidores registrados en la base de datos."}
                  </td>
                </tr>
              ) : (
                servers.map((s) => (
                  <tr key={s.id} className="hover:bg-dark-800/40 transition">
                    <td className="px-6 py-4 font-medium text-white flex items-center gap-2.5">
                      <Server className="w-4 h-4 text-gray-500" />
                      <div>
                        <p>{s.name}</p>
                        <p className="text-xs text-gray-500 font-mono">{s.tensordock_id}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 uppercase text-xs font-semibold tracking-wider text-gray-400">
                      {s.region}
                    </td>
                    <td className="px-6 py-4 text-gray-300 font-medium">{s.gpu_model}</td>
                    <td className="px-6 py-4 font-mono text-xs text-gray-400">
                      {s.ip_address || "Sin IP"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          s.status === "IDLE"
                            ? "bg-blue-500/10 text-blue-400 border border-blue-500/30"
                            : s.status === "IN_USE"
                            ? "bg-green-500/10 text-green-400 border border-green-500/30"
                            : "bg-gray-500/10 text-gray-400 border border-gray-500/30"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-white">${s.cost_per_hour}/h</td>
                    <td className="px-6 py-4 text-right space-x-2">
                      {s.status === "STOPPED" ? (
                        <button
                          disabled={actionLoading === s.id}
                          onClick={() => handleAction(s.id, s.tensordock_id, "start")}
                          className="px-2.5 py-1.5 bg-green-600/20 text-green-400 hover:bg-green-600/30 rounded text-xs font-medium transition inline-flex items-center gap-1"
                        >
                          <Play className="w-3 h-3" /> Iniciar
                        </button>
                      ) : (
                        <button
                          disabled={actionLoading === s.id}
                          onClick={() => handleAction(s.id, s.tensordock_id, "stop")}
                          className="px-2.5 py-1.5 bg-yellow-600/20 text-yellow-400 hover:bg-yellow-600/30 rounded text-xs font-medium transition inline-flex items-center gap-1"
                        >
                          <Square className="w-3 h-3" /> Detener
                        </button>
                      )}
                      <button
                        disabled={actionLoading === s.id}
                        onClick={() => handleAction(s.id, s.tensordock_id, "delete")}
                        className="px-2.5 py-1.5 bg-red-600/20 text-red-400 hover:bg-red-600/30 rounded text-xs font-medium transition inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" /> Eliminar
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
