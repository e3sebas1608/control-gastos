"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createEntity } from "@/lib/actions/entities";

export function TarjetaForm({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [cardKind, setCardKind] = useState<"credito" | "debito">("credito");
  const [color, setColor] = useState("#7c6cf6");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    startTransition(async () => {
      const entity = await createEntity({
        name,
        kind: "tarjeta",
        cardKind,
        color,
        icon: null,
        imageUrl: null,
        notes: null,
      });
      if (entity) {
        onDone?.();
        router.push(`/tarjetas/${entity.id}`);
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="animate-pop-in space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-sm"
    >
      <div className="flex gap-2">
        {(
          [
            { value: "credito", label: "Crédito" },
            { value: "debito", label: "Débito" },
          ] as const
        ).map((k) => (
          <button
            key={k.value}
            type="button"
            onClick={() => setCardKind(k.value)}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-all active:scale-[0.98] ${
              cardKind === k.value
                ? "bg-gradient-to-br from-accent to-accent-strong text-white"
                : "bg-white/[0.04] text-muted hover:text-foreground"
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          required
          placeholder="Nombre (ej. Visa Bancolombia)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full flex-1 rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="h-10 w-12 shrink-0 rounded-lg border border-border bg-black/20"
        />
      </div>
      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-gradient-to-br from-accent to-accent-strong px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(124,108,246,0.35)] transition-all active:scale-[0.99] disabled:opacity-50"
      >
        {isPending ? "Creando..." : "Crear tarjeta"}
      </button>
    </form>
  );
}
