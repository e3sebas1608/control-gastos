"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createDebtWithInstallments } from "@/lib/actions/debts";

function addMonths(date: string, months: number) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function ConsumoForm({
  entityId,
  onDone,
}: {
  entityId: string;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [diferido, setDiferido] = useState(false);
  const [cuotas, setCuotas] = useState("3");
  const [firstDueDate, setFirstDueDate] = useState(() =>
    addMonths(new Date().toISOString().slice(0, 10), 1)
  );
  const [singleDueDate, setSingleDueDate] = useState(() =>
    addMonths(new Date().toISOString().slice(0, 10), 1)
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title || !amount || !purchaseDate) return;

    startTransition(async () => {
      const n = diferido ? Math.max(2, Number(cuotas) || 2) : 1;
      const perInstallment = (Number(amount) / n).toFixed(2);

      const installments = diferido
        ? Array.from({ length: n }, (_, i) => ({
            amountDue: perInstallment,
            dueDate: addMonths(firstDueDate, i),
          }))
        : [{ amountDue: perInstallment, dueDate: singleDueDate }];

      const debt = await createDebtWithInstallments(
        {
          direction: "payable",
          entityId,
          title,
          totalAmount: amount,
          startDate: purchaseDate,
          icon: null,
          color: null,
          imageUrl: null,
          notes: diferido ? `Diferido a ${n} cuotas` : null,
          reminderDaysBefore: 3,
        },
        installments
      );

      if (debt) {
        onDone?.();
        router.refresh();
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="animate-pop-in space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-sm"
    >
      <input
        type="text"
        required
        placeholder="Descripción (ej. Compra en Amazon)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
      />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs text-muted">Monto</label>
          <input
            type="number"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">
            Fecha de compra
          </label>
          <input
            type="date"
            required
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          checked={diferido}
          onChange={(e) => setDiferido(e.target.checked)}
          className="h-4 w-4 rounded border-border accent-accent"
        />
        ¿Diferido a cuotas?
      </label>

      {!diferido && (
        <div>
          <label className="mb-1 block text-xs text-muted">
            Fecha de pago
          </label>
          <input
            type="date"
            value={singleDueDate}
            onChange={(e) => setSingleDueDate(e.target.value)}
            className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
      )}

      {diferido && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs text-muted">
              Número de cuotas
            </label>
            <input
              type="number"
              min={2}
              value={cuotas}
              onChange={(e) => setCuotas(e.target.value)}
              className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted">
              Primera cuota
            </label>
            <input
              type="date"
              value={firstDueDate}
              onChange={(e) => setFirstDueDate(e.target.value)}
              className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-gradient-to-br from-accent to-accent-strong px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(124,108,246,0.35)] transition-all active:scale-[0.99] disabled:opacity-50"
      >
        {isPending ? "Guardando..." : "Agregar consumo"}
      </button>
    </form>
  );
}
