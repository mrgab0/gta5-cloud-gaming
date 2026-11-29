"use client";

import { useEffect, useState } from "react";
import { User, ShieldBan, ShieldCheck, RefreshCw, PlusCircle } from "lucide-react";

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = () => {
    setLoading(true);
    fetch("/api/admin/users")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setUsers(data.users);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleAdjustBalance = async (userId: string) => {
    const amountStr = prompt("Monto en USD a recargar (o restar con signo negativo ej: 5 o -2):", "5");
    if (!amountStr) return;

    const amount = parseFloat(amountStr);
    if (isNaN(amount)) return alert("Monto no válido");

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "adjust_balance", amount }),
      });
      const data = await res.json();
      if (!data.success) alert(data.error);
      fetchUsers();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleToggleStatus = async (userId: string) => {
    if (!confirm("¿Deseas cambiar el estado de acceso de este usuario?")) return;

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "toggle_status" }),
      });
      const data = await res.json();
      if (!data.success) alert(data.error);
      fetchUsers();
    } catch (e: any) {
      alert(e.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-extrabold text-white tracking-tight">Usuarios y Billeteras</h2>
          <p className="text-sm text-white/90 font-medium mt-1">
            Control de saldo en dólares, bloqueo de cuentas y auditoría de jugadores.
          </p>
        </div>
        <button
          onClick={fetchUsers}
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
                <th className="px-6 py-4">Saldo (USD)</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4">Fecha de Registro</th>
                <th className="px-6 py-4 text-right">Operaciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-800 font-medium">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-white/80 font-bold">
                    {loading ? "Cargando usuarios..." : "No hay usuarios registrados."}
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-dark-800/60 transition">
                    <td className="px-6 py-4 font-bold text-white flex items-center gap-2">
                      <User className="w-4 h-4 text-green-400" />
                      <div>
                        <p className="text-white font-bold">{u.email}</p>
                        <p className="text-xs text-white/70 font-mono">{u.id}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-lg font-extrabold text-green-300">
                      ${Number(u.balance_usd).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${
                          u.is_active
                            ? "bg-green-500/20 text-green-300 border-green-400"
                            : "bg-red-500/20 text-red-300 border-red-400"
                        }`}
                      >
                        {u.is_active ? "Activo" : "Bloqueado"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-white font-bold font-mono">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => handleAdjustBalance(u.id)}
                        className="px-3 py-1.5 bg-blue-600/30 text-blue-300 border border-blue-400 hover:bg-blue-600/50 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 shadow-sm"
                      >
                        <PlusCircle className="w-3.5 h-3.5 text-white" />
                        Recargar Saldo
                      </button>
                      <button
                        onClick={() => handleToggleStatus(u.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition inline-flex items-center gap-1 shadow-sm border ${
                          u.is_active
                            ? "bg-red-600/30 text-red-300 border-red-400 hover:bg-red-600/50"
                            : "bg-green-600/30 text-green-300 border-green-400 hover:bg-green-600/50"
                        }`}
                      >
                        {u.is_active ? (
                          <>
                            <ShieldBan className="w-3.5 h-3.5 text-white" /> Bloquear
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-3.5 h-3.5 text-white" /> Desbloquear
                          </>
                        )}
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
