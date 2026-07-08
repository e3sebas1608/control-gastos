"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle"
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setStatus(error ? "error" : "sent");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border border-white/10 bg-white/[0.03] p-8 shadow-xl backdrop-blur">
        <div className="space-y-1 text-center">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            control-gastos
          </h1>
          <p className="text-sm text-foreground/60">
            Accede con un enlace mágico a tu correo.
          </p>
        </div>

        {status === "sent" ? (
          <p className="rounded-lg bg-emerald-500/10 px-4 py-3 text-center text-sm text-emerald-400">
            Revisa {email}: te enviamos un enlace de acceso.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              type="email"
              required
              placeholder="tu@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-black/20 px-4 py-2.5 text-sm text-foreground outline-none focus:border-white/30"
            />
            <button
              type="submit"
              disabled={status === "sending"}
              className="w-full rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {status === "sending" ? "Enviando..." : "Enviar enlace"}
            </button>
            {status === "error" && (
              <p className="text-center text-sm text-red-400">
                Algo falló. Intenta de nuevo.
              </p>
            )}
          </form>
        )}
      </div>
    </main>
  );
}
