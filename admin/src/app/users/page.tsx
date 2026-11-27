"use client";

import { useEffect, useState } from "react";
import { User, DollarSign, ShieldBan, ShieldCheck, RefreshCw, PlusCircle } from "lucide-react";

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
          <h2 className="text-2xl font-bold text-white">Usuarios y Billeteras</h2>
          <p className="text-sm text-gray-400 mt-1">
            Control de saldo en dólares, bloqueo de cuentas y auditoría de jugadores.
          </p>
        </div>
        <button
          onClick={fetchUsers}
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
                <th className="px-6 py-4">Usuario</th>
                <th className="px-6 py-4">Saldo (USD)</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4">Fecha de Registro</th>
                <th className="px-6 py-4 text-right">Operaciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-800">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    {loading ? "Cargando usuarios..." : "No hay usuarios registrados."}
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-dark-800/40 transition">
                    <td className="px-6 py-4 font-medium text-white flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-500" />
                      <div>
                        <p>{u.email}</p>
                        <p className="text-xs text-gray-500 font-mono">{u.id}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-base font-bold text-green-400">
                      ${Number(u.balance_usd).toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          u.is_active
                            ? "bg-green-500/10 text-green-400 border border-green-500/30"
                            : "bg-red-500/10 text-red-400 border border-red-500/30"
                        }`}
                      >
                        {u.is_active ? "Activo" : "Bloqueado"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-400 font-mono">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => handleAdjustBalance(u.id)}
                        className="px-2.5 py-1.5 bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 rounded text-xs font-medium transition inline-flex items-center gap-1"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        Recargar Saldo
                      </button>
                      <button
                        onClick={() => handleToggleStatus(u.id)}
                        className={`px-2.5 py-1.5 rounded text-xs font-medium transition inline-flex items-center gap-1 ${
                          u.is_active
                            ? "bg-red-600/20 text-red-400 hover:bg-red-600/30"
                            : "bg-green-600/20 text-green-400 hover:bg-green-600/30"
                        }`}
                      >
                        {u.is_active ? (
                          <>
                            <ShieldBan className="w-3.5 h-3.5" /> Bloquear
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-3.5 h-3.5" /> Desbloquear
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
