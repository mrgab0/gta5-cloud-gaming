"use client";

import { useState } from "react";
import { X, Check, Wallet, Crown, Clock, CreditCard } from "lucide-react";

interface PlansAndWalletModalProps {
  initialTab?: "plans" | "wallet";
  balance: number;
  sessions: any[];
  onClose: () => void;
}

const PLANS = [
  {
    name: "Free",
    price: "$0.00",
    hours: "WASM Ilimitado",
    rig: "Navegador + CPU Ligero",
    res: "720p/1080p • 60 FPS",
    features: ["Juegos Browser WASM gratis", "20 min/sesión en CPU_ONLY", "Con anuncio previo (15s)"],
    highlight: false,
  },
  {
    name: "Pro",
    price: "$9.99",
    hours: "25 hrs/mes",
    rig: "GTX 1660 / T4 (GPU_MID)",
    res: "1080p • 60 FPS",
    features: ["Sesiones de hasta 2 horas", "Sin anuncios", "Juegos Browser WASM ilimitados"],
    highlight: false,
  },
  {
    name: "Pro+",
    price: "$12.99",
    hours: "15 hrs/mes",
    rig: "RTX 3060 (GPU_HIGH)",
    res: "1080p • 120 FPS",
    features: ["120 FPS competitivos", "Prioridad en Warm Pool", "Acceso a todos los AAA"],
    highlight: false,
  },
  {
    name: "Enthusiast",
    price: "$19.99",
    hours: "50 hrs/mes",
    rig: "RTX 3060 (GPU_HIGH)",
    res: "1440p • 120 FPS",
    features: ["Sesiones de hasta 4 horas", "Prioridad media Warm Pool", "Acceso a todos los AAA"],
    highlight: true,
  },
  {
    name: "Ultimate",
    price: "$34.99",
    hours: "90 hrs/mes",
    rig: "RTX 3070 / 3080+",
    res: "4K • 120 FPS",
    features: ["Sesiones de 6h+", "Máxima prioridad Warm Pool", "Saves en nube + 20% off extra"],
    highlight: false,
  },
];

export function PlansAndWalletModal({
  initialTab = "plans",
  balance,
  sessions,
  onClose,
}: PlansAndWalletModalProps) {
  const [tab, setTab] = useState<"plans" | "wallet">(initialTab);
  const [selectedTopUp, setSelectedTopUp] = useState(10);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#141418] border border-white/15 rounded-2xl max-w-4xl w-full p-6 space-y-6 shadow-2xl my-8">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTab("plans")}
              className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition ${
                tab === "plans" ? "bg-[#76b900] text-black" : "bg-[#18181d] text-white hover:bg-[#23232a]"
              }`}
            >
              <Crown className="w-4 h-4" /> Planes Mensuales
            </button>
            <button
              onClick={() => setTab("wallet")}
              className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition ${
                tab === "wallet" ? "bg-[#76b900] text-black" : "bg-[#18181d] text-white hover:bg-[#23232a]"
              }`}
            >
              <Wallet className="w-4 h-4" /> Billetera (${balance.toFixed(2)})
            </button>
          </div>
          <button onClick={onClose} className="p-1.5 text-white/70 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {tab === "plans" ? (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {PLANS.map((p) => (
              <div
                key={p.name}
                className={`rounded-2xl p-5 flex flex-col justify-between space-y-5 border ${
                  p.highlight
                    ? "bg-[#1a1f16] border-[#76b900] shadow-[0_0_25px_rgba(118,185,0,0.2)]"
                    : "bg-[#0b0b0e] border-white/15"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-white text-lg">{p.name}</h4>
                    {p.highlight && (
                      <span className="px-2 py-0.5 rounded bg-[#76b900] text-black text-[10px] font-black uppercase">
                        Popular
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-3xl font-black text-white">{p.price}</span>
                    <span className="text-xs text-white/70 font-bold"> / mes</span>
                  </div>
                  <div className="text-xs font-extrabold text-[#76b900]">{p.hours} • {p.res}</div>
                  <div className="text-xs text-white/80 font-mono">{p.rig}</div>
                  <ul className="space-y-2 pt-2">
                    {p.features.map((f) => (
                      <li key={f} className="text-xs text-white/90 flex items-center gap-2 font-medium">
                        <Check className="w-3.5 h-3.5 text-[#76b900] shrink-0" /> {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => alert(`Suscripción ${p.name} (${p.price}/mes) lista para pasarela Binance Pay / Stripe.`)}
                  className={`w-full py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                    p.highlight
                      ? "bg-[#76b900] hover:bg-[#86d100] text-black"
                      : "bg-[#18181d] hover:bg-[#23232a] text-white border border-white/15"
                  }`}
                >
                  Elegir {p.name}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#0b0b0e] border border-white/15 rounded-xl p-5 space-y-4">
              <h4 className="font-black text-white text-base flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#76b900]" /> Recargar Saldo (Pay-As-You-Go)
              </h4>
              <div className="grid grid-cols-4 gap-2">
                {[5, 10, 25, 50].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setSelectedTopUp(amt)}
                    className={`py-2.5 rounded-lg text-sm font-black transition ${
                      selectedTopUp === amt
                        ? "bg-[#76b900] text-black"
                        : "bg-[#18181d] text-white border border-white/10"
                    }`}
                  >
                    ${amt}
                  </button>
                ))}
              </div>
              <div className="space-y-2 pt-2">
                <button
                  onClick={() => alert(`Generando orden Binance Pay por $${selectedTopUp} USD...`)}
                  className="w-full py-2.5 rounded-xl bg-[#f3ba2f] text-black font-black text-xs uppercase tracking-wider"
                >
                  Pagar ${selectedTopUp} con Binance Pay (USDT)
                </button>
                <button
                  onClick={() => alert(`Generando pago con Tarjeta / Pago Móvil por $${selectedTopUp} USD...`)}
                  className="w-full py-2.5 rounded-xl bg-[#18181d] hover:bg-[#23232a] text-white border border-white/15 font-black text-xs uppercase tracking-wider"
                >
                  Tarjeta / Pago Móvil
                </button>
              </div>
            </div>

            <div className="bg-[#0b0b0e] border border-white/15 rounded-xl p-5 space-y-3">
              <h4 className="font-black text-white text-base flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#76b900]" /> Historial de Sesiones
              </h4>
              {sessions.length === 0 ? (
                <p className="text-xs text-white/60 py-6 text-center font-medium">
                  No tienes sesiones recientes todavía.
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {sessions.map((s: any) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-[#141418] border border-white/10 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">{s.games?.title || "Cloud Session"}</p>
                        <p className="text-white/60 font-mono">{s.total_minutes} min • {s.status}</p>
                      </div>
                      <span className="font-mono font-black text-[#76b900]">
                        -${Number(s.total_cost_usd || 0).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
