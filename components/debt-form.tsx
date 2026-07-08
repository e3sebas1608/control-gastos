"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { Landmark, Plus, User, X } from "lucide-react";
import { createDebtWithInstallments } from "@/lib/actions/debts";
import { createEntity } from "@/lib/actions/entities";
import type { Entity } from "@/types";

type InstallmentRow = { amountDue: string; dueDate: string };

const entityKinds = [
  { value: "persona", label: "Persona", icon: User },
  { value: "entidad_financiera", label: "Entidad financiera", icon: Landmark },
] as const;

function addMonths(date: string, months: number) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function DebtForm({ entities }: { entities: Entity[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [direction, setDirection] = useState<"payable" | "receivable">(
    "payable"
  );
  const [entityId, setEntityId] = useState("");
  const [newEntityName, setNewEntityName] = useState("");
  const [newEntityKind, setNewEntityKind] =
    useState<(typeof entityKinds)[number]["value"]>("persona");
  const [newEntityColor, setNewEntityColor] = useState("#7c6cf6");

  const [title, setTitle] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [startDate, setStartDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [reminderDaysBefore, setReminderDaysBefore] = useState("3");
  const [notes, setNotes] = useState("");

  const [installments, setInstallments] = useState<InstallmentRow[]>([
    { amountDue: "", dueDate: "" },
  ]);
  const [autoCount, setAutoCount] = useState("1");

  const installmentsTotal = useMemo(
    () =>
      installments.reduce((sum, i) => sum + (Number(i.amountDue) || 0), 0),
    [installments]
  );

  function updateInstallment(index: number, patch: Partial<InstallmentRow>) {
    setInstallments((rows) =>
      rows.map((row, i) => (i === index ? { ...row, ...patch } : row))
    );
  }

  function addInstallment() {
    setInstallments((rows) => [...rows, { amountDue: "", dueDate: "" }]);
  }

  function removeInstallment(index: number) {
    setInstallments((rows) => rows.filter((_, i) => i !== index));
  }

  function autoFillInstallments() {
    const n = Math.max(1, Number(autoCount) || 1);
    const total = Number(totalAmount) || 0;
    const base = startDate || new Date().toISOString().slice(0, 10);
    const perInstallment = total > 0 ? (total / n).toFixed(2) : "";
    setInstallments(
      Array.from({ length: n }, (_, i) => ({
        amountDue: perInstallment,
        dueDate: addMonths(base, i + 1),
      }))
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title || !totalAmount || !startDate) return;
    if (!entityId && !newEntityName.trim()) return;

    startTransition(async () => {
      let resolvedEntityId = entityId;
      if (!resolvedEntityId) {
        const entity = await createEntity({
          name: newEntityName,
          kind: newEntityKind,
          cardKind: null,
          color: newEntityColor,
          icon: null,
          imageUrl: null,
          notes: null,
        });
        if (!entity) return;
        resolvedEntityId = entity.id;
      }

      const validInstallments = installments.filter(
        (i) => i.amountDue && i.dueDate
      );

      const debt = await createDebtWithInstallments(
        {
          direction,
          entityId: resolvedEntityId,
          title,
          totalAmount,
          startDate,
          icon: null,
          color: null,
          imageUrl: null,
          notes: notes || null,
          reminderDaysBefore: Number(reminderDaysBefore) || 3,
        },
        validInstallments
      );

      if (debt) router.push(`/deudas/${debt.id}`);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-foreground">
          1. Dirección y entidad
        </h2>

        <div className="mb-4 flex gap-2">
          {(["payable", "receivable"] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDirection(d)}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-all active:scale-[0.98] ${
                direction === d
                  ? "bg-gradient-to-br from-accent to-accent-strong text-white shadow-[0_0_20px_rgba(124,108,246,0.35)]"
                  : "bg-white/[0.04] text-muted hover:text-foreground"
              }`}
            >
              {d === "payable" ? "Por pagar" : "Por cobrar"}
            </button>
          ))}
        </div>

        <label className="mb-1 block text-xs text-muted">
          Persona o entidad existente
        </label>
        <select
          value={entityId}
          onChange={(e) => setEntityId(e.target.value)}
          className="mb-3 w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
        >
          <option value="">-- Crear nueva abajo --</option>
          {entities.map((entity) => (
            <option key={entity.id} value={entity.id}>
              {entity.name}
            </option>
          ))}
        </select>

        {!entityId && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              placeholder="Nombre (ej. Juan Pérez, Bancolombia)"
              value={newEntityName}
              onChange={(e) => setNewEntityName(e.target.value)}
              className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent sm:flex-1"
            />
            <div className="flex gap-2">
              <select
                value={newEntityKind}
                onChange={(e) =>
                  setNewEntityKind(
                    e.target.value as (typeof entityKinds)[number]["value"]
                  )
                }
                className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
              >
                {entityKinds.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </select>
              <input
                type="color"
                value={newEntityColor}
                onChange={(e) => setNewEntityColor(e.target.value)}
                className="h-10 w-12 shrink-0 rounded-lg border border-border bg-black/20"
              />
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold text-foreground">
          2. Datos de la deuda
        </h2>
        <div className="space-y-3">
          <input
            type="text"
            required
            placeholder="Título (ej. Pagaré maestría)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-muted">
                Monto total
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">
                Fecha de inicio
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">
                Recordatorio (días antes)
              </label>
              <input
                type="number"
                min={0}
                value={reminderDaysBefore}
                onChange={(e) => setReminderDaysBefore(e.target.value)}
                className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>
          </div>
          <input
            type="text"
            placeholder="Notas (opcional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            3. Cuotas (monto y fecha independientes)
          </h2>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              value={autoCount}
              onChange={(e) => setAutoCount(e.target.value)}
              className="w-16 rounded-lg border border-border bg-black/20 px-2 py-1.5 text-sm outline-none focus:border-accent"
            />
            <button
              type="button"
              onClick={autoFillInstallments}
              className="whitespace-nowrap rounded-lg bg-white/[0.06] px-3 py-1.5 text-xs text-foreground hover:bg-white/[0.1]"
            >
              Autocompletar iguales
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {installments.map((row, index) => (
            <div
              key={index}
              className="animate-pop-in flex flex-wrap items-center gap-2 rounded-lg bg-white/[0.02] p-2"
            >
              <span className="w-6 shrink-0 text-xs text-muted">
                #{index + 1}
              </span>
              <input
                type="number"
                step="0.01"
                placeholder="Monto"
                value={row.amountDue}
                onChange={(e) =>
                  updateInstallment(index, { amountDue: e.target.value })
                }
                className="min-w-[110px] flex-1 rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <input
                type="date"
                value={row.dueDate}
                onChange={(e) =>
                  updateInstallment(index, { dueDate: e.target.value })
                }
                className="min-w-[140px] flex-1 rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => removeInstallment(index)}
                className="shrink-0 rounded-lg p-2 text-muted hover:text-danger"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addInstallment}
          className="mt-3 flex items-center gap-1 text-sm text-accent-strong hover:opacity-80"
        >
          <Plus className="h-4 w-4" /> Agregar cuota
        </button>

        <p className="mt-4 text-xs text-muted">
          Suma de cuotas: {installmentsTotal.toLocaleString("es-CO")} · Monto
          total: {Number(totalAmount || 0).toLocaleString("es-CO")}
        </p>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-gradient-to-br from-accent to-accent-strong px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(124,108,246,0.35)] transition-all active:scale-[0.99] disabled:opacity-50"
      >
        {isPending ? "Guardando..." : "Crear deuda"}
      </button>
    </form>
  );
}
