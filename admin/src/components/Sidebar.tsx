"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Server, 
  Gamepad2, 
  Users, 
  Activity, 
  ShieldAlert,
  Cpu
} from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();

  if (pathname === "/play") {
    return null;
  }

  const links = [
    { href: "/play", label: "Catálogo de Juegos", icon: Gamepad2 },
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/servers", label: "Flota de Servidores", icon: Server },
    { href: "/sessions", label: "Sesiones en Vivo", icon: Activity },
    { href: "/users", label: "Usuarios y Billeteras", icon: Users },
    { href: "/games", label: "Juegos y Precios", icon: Cpu },
  ];

  return (
    <aside className="w-64 bg-dark-900 border-r border-dark-800 flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-dark-800 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-green-500/20 border border-green-500/50 flex items-center justify-center text-green-300">
          <Activity className="w-5 h-5 animate-pulse" />
        </div>
        <div>
          <h1 className="font-extrabold text-white text-base tracking-wide">CLOUD GAMING</h1>
          <p className="text-xs text-white/80 font-medium">Control Plane LATAM</p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1.5">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-bold transition-colors ${
                isActive
                  ? "bg-green-600/30 text-green-300 border border-green-400 shadow-sm"
                  : "text-white/90 hover:text-white hover:bg-dark-800"
              }`}
            >
              <Icon className="w-4 h-4 text-white" />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-dark-800">
        <div className="bg-dark-800/80 rounded-lg p-3 flex items-center gap-3 border border-dark-700">
          <ShieldAlert className="w-5 h-5 text-yellow-400" />
          <div className="text-xs">
            <p className="font-bold text-white">Vercel Serverless</p>
            <p className="text-white/80 font-medium">Supabase Connected</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
