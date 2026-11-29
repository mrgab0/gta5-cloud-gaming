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
      color: "text-green-300 bg-green-500/20 border-green-400",
    },
    {
      title: "Warm Pool (GPUs Disponibles)",
      value: stats.idleServers,
      icon: Server,
      color: "text-blue-300 bg-blue-500/20 border-blue-400",
    },
    {
      title: "Usuarios Registrados",
      value: stats.totalUsers,
      icon: Users,
      color: "text-purple-300 bg-purple-500/20 border-purple-400",
    },
    {
      title: "Ingresos Totales (USD)",
      value: `$${stats.totalRevenue.toFixed(2)}`,
      icon: DollarSign,
      color: "text-yellow-300 bg-yellow-500/20 border-yellow-400",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-extrabold text-white tracking-tight">Panel de Control General</h2>
        <p className="text-sm text-white/90 font-medium mt-1">
          Estado en tiempo real de la plataforma Cloud Gaming en Vercel y TensorDock.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div
              key={i}
              className="bg-dark-900 border border-dark-700/80 rounded-xl p-5 flex items-center justify-between shadow-md"
            >
              <div>
                <p className="text-xs font-bold text-white/80 uppercase tracking-wide">{card.title}</p>
                <p className="text-3xl font-extrabold text-white mt-1.5">
                  {loading ? "..." : card.value}
                </p>
              </div>
              <div className={`p-3 rounded-lg border ${card.color}`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Status Notice */}
      <div className="bg-dark-900 border border-dark-700/80 rounded-xl p-6 shadow-md">
        <h3 className="font-bold text-white text-lg mb-2 flex items-center gap-2">
          <Activity className="w-5 h-5 text-green-400" />
          Estado del Matchmaker y Warm Pool
        </h3>
        <p className="text-sm text-white/90 leading-relaxed font-medium">
          Los servidores marcados como <span className="text-blue-300 font-bold bg-blue-500/20 px-2 py-0.5 rounded border border-blue-400">IDLE</span> están en standby
          recibiendo conexiones inmediatas vía Moonlight en &lt; 3 segundos. Al iniciar una sesión, la función
          atómica de Supabase transfiere el servidor a <span className="text-green-300 font-bold bg-green-500/20 px-2 py-0.5 rounded border border-green-400">IN_USE</span> y
          descuenta el saldo por minuto de forma blindada contra condiciones de carrera.
        </p>
      </div>
    </div>
  );
}
