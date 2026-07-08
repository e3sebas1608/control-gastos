"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { markInstallmentPaid } from "@/lib/actions/debts";

export function MarkInstallmentPaidButton({
  installmentId,
  amountDue,
}: {
  installmentId: string;
  amountDue: string;
}) {
  const [open, setOpen] = useState(false);
  const [paidAmount, setPaidAmount] = useState(amountDue);
  const [paidDate, setPaidDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [isPending, startTransition] = useTransition();

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-foreground transition-all hover:bg-white/[0.1] active:scale-[0.98]"
      >
        Marcar como pagada
      </button>
    );
  }

  return (
    <div className="animate-pop-in flex flex-wrap items-center gap-2">
      <input
        type="number"
        step="0.01"
        value={paidAmount}
        onChange={(e) => setPaidAmount(e.target.value)}
        className="w-24 rounded-lg border border-border bg-black/20 px-2 py-1.5 text-xs outline-none focus:border-accent"
      />
      <input
        type="date"
        value={paidDate}
        onChange={(e) => setPaidDate(e.target.value)}
        className="rounded-lg border border-border bg-black/20 px-2 py-1.5 text-xs outline-none focus:border-accent"
      />
      <button
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            await markInstallmentPaid(installmentId, paidAmount, paidDate);
            setOpen(false);
          })
        }
        className="flex items-center gap-1 rounded-lg bg-positive/15 px-3 py-1.5 text-xs font-medium text-positive transition-all hover:bg-positive/25 active:scale-[0.98] disabled:opacity-50"
      >
        <Check className="h-3.5 w-3.5" /> Confirmar
      </button>
    </div>
  );
}
