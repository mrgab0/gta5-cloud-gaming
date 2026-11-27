"use client";

import { useEffect, useState } from "react";
import { Users, Gamepad2, Server, DollarSign, Activity } from "lucide-react";

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeSessions: 0,
    idleServers: 0,
    inUseServers: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setStats(data.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    {
      title: "Jugadores en Vivo",
      value: stats.activeSessions,
      icon: Gamepad2,
      color: "text-green-400 bg-green-500/10 border-green-500/30",
    },
    {
      title: "Warm Pool (GPUs Disponibles)",
      value: stats.idleServers,
      icon: Server,
      color: "text-blue-400 bg-blue-500/10 border-blue-500/30",
    },
    {
      title: "Usuarios Registrados",
      value: stats.totalUsers,
      icon: Users,
      color: "text-purple-400 bg-purple-500/10 border-purple-500/30",
    },
    {
      title: "Ingresos Totales (USD)",
      value: `$${stats.totalRevenue.toFixed(2)}`,
      icon: DollarSign,
      color: "text-yellow-400 bg-yellow-500/10 border-yellow-500/30",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-white">Panel de Control General</h2>
        <p className="text-sm text-gray-400 mt-1">
          Estado en tiempo real de la plataforma Cloud Gaming en Vercel y TensorDock.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div
              key={i}
              className="bg-dark-900 border border-dark-800 rounded-xl p-5 flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-gray-400">{card.title}</p>
                <p className="text-2xl font-bold text-white mt-1.5">
                  {loading ? "..." : card.value}
                </p>
              </div>
              <div className={`p-3 rounded-lg border ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Status Notice */}
      <div className="bg-dark-900 border border-dark-800 rounded-xl p-6">
        <h3 className="font-semibold text-white mb-2 flex items-center gap-2">
          <Activity className="w-4 h-4 text-green-400" />
          Estado del Matchmaker y Warm Pool
        </h3>
        <p className="text-sm text-gray-400 leading-relaxed">
          Los servidores marcados como <span className="text-blue-400 font-semibold">IDLE</span> están en standby
          recibiendo conexiones inmediatas vía Moonlight en &lt; 3 segundos. Al iniciar una sesión, la función
          atómica de Supabase transfiere el servidor a <span className="text-green-400 font-semibold">IN_USE</span> y
          descuenta el saldo por minuto de forma blindada contra condiciones de carrera.
        </p>
      </div>
    </div>
  );
}
