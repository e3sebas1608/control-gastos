"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { TarjetaForm } from "@/components/tarjeta-form";

export function AddTarjetaButton() {
  const [open, setOpen] = useState(false);

  if (open) {
    return <TarjetaForm onDone={() => setOpen(false)} />;
  }

  return (
    <button
      onClick={() => setOpen(true)}
      className="flex items-center gap-1.5 rounded-lg bg-gradient-to-br from-accent to-accent-strong px-3 py-1.5 text-sm font-medium text-white shadow-[0_0_16px_rgba(124,108,246,0.35)] transition-all active:scale-[0.98]"
    >
      <Plus className="h-4 w-4" /> Nueva tarjeta
    </button>
  );
}
