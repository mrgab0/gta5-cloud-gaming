"use client";

import { useState } from "react";
import { X, Zap, Mail, Lock } from "lucide-react";
import { supabaseClient } from "@/lib/supabase";

interface PlayerAuthModalProps {
  onClose: () => void;
  onSuccess: (user: { id: string; email: string }) => void;
}

export function PlayerAuthModal({ onClose, onSuccess }: PlayerAuthModalProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = isSignUp
        ? await supabaseClient.auth.signUp({ email, password })
        : await supabaseClient.auth.signInWithPassword({ email, password });

      if (res.error) throw res.error;
      if (res.data.user) {
        onSuccess({ id: res.data.user.id, email: res.data.user.email || email });
        onClose();
      } else {
        setError("Revisa tu correo para confirmar la cuenta.");
      }
    } catch (err: any) {
      setError(err.message || "Error de autenticación");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#141418] border border-white/15 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-[#76b900] flex items-center justify-center">
              <Zap className="w-4 h-4 text-black fill-black" />
            </div>
            <h3 className="font-black text-white text-lg">
              {isSignUp ? "Crear Cuenta CloudNow" : "Iniciar Sesión"}
            </h3>
          </div>
          <button onClick={onClose} className="p-1.5 text-white/70 hover:text-white rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-500/20 border border-red-400 text-red-200 text-xs font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-white/80 uppercase">Email</label>
            <div className="flex items-center bg-[#0b0b0e] border border-white/15 focus-within:border-[#76b900] rounded-xl px-3 py-2.5">
              <Mail className="w-4 h-4 text-white/50 mr-2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="gamer@email.com"
                className="bg-transparent text-sm text-white outline-none w-full"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-white/80 uppercase">Contraseña</label>
            <div className="flex items-center bg-[#0b0b0e] border border-white/15 focus-within:border-[#76b900] rounded-xl px-3 py-2.5">
              <Lock className="w-4 h-4 text-white/50 mr-2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="bg-transparent text-sm text-white outline-none w-full"
              />
            </div>
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full py-3 rounded-xl bg-[#76b900] hover:bg-[#86d100] text-black font-black text-sm uppercase tracking-wider transition"
          >
            {loading ? "Procesando..." : isSignUp ? "Registrarse" : "Entrar"}
          </button>
        </form>

        <button
          onClick={() => setIsSignUp(!isSignUp)}
          className="w-full text-center text-xs font-bold text-white/70 hover:text-[#76b900] transition"
        >
          {isSignUp ? "¿Ya tienes cuenta? Inicia sesión" : "¿No tienes cuenta? Regístrate aquí"}
        </button>
      </div>
    </div>
  );
}
