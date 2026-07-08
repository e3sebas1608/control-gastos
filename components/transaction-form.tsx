"use client";

import { useMemo, useState, useTransition } from "react";
import { createCategory } from "@/lib/actions/categories";
import { createTransaction } from "@/lib/actions/transactions";
import type { Category, Entity } from "@/types";

export function TransactionForm({
  categories,
  entities,
}: {
  categories: Category[];
  entities: Entity[];
}) {
  const [type, setType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [categoryId, setCategoryId] = useState("");
  const [entityId, setEntityId] = useState("");
  const [notes, setNotes] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isPending, startTransition] = useTransition();

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!categoryId || !amount) return;

    startTransition(async () => {
      await createTransaction({
        type,
        amount,
        date,
        categoryId,
        entityId: entityId || null,
        notes: notes || null,
      });
      setAmount("");
      setNotes("");
    });
  }

  function handleCreateCategory() {
    if (!newCategoryName.trim()) return;
    startTransition(async () => {
      const category = await createCategory({ name: newCategoryName, type });
      if (category) setCategoryId(category.id);
      setNewCategoryName("");
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="h-fit space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm"
    >
      <div className="flex gap-2">
        {(["expense", "income"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setType(t);
              setCategoryId("");
            }}
            className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-all active:scale-[0.98] ${
              type === t
                ? t === "expense"
                  ? "bg-gradient-to-br from-danger to-red-500 text-white shadow-[0_0_16px_rgba(248,113,113,0.3)]"
                  : "bg-gradient-to-br from-positive to-emerald-500 text-white shadow-[0_0_16px_rgba(52,211,153,0.3)]"
                : "bg-white/[0.04] text-muted hover:text-foreground"
            }`}
          >
            {t === "expense" ? "Egreso" : "Ingreso"}
          </button>
        ))}
      </div>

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
          <label className="mb-1 block text-xs text-muted">Fecha</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs text-muted">Categoría</label>
        <select
          required
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
        >
          <option value="">Selecciona...</option>
          {filteredCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <div className="mt-2 flex gap-2">
          <input
            type="text"
            placeholder="Nueva categoría"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <button
            type="button"
            onClick={handleCreateCategory}
            className="shrink-0 rounded-lg bg-white/[0.06] px-3 py-2 text-sm text-foreground hover:bg-white/[0.1]"
          >
            + Crear
          </button>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs text-muted">
          Entidad (opcional)
        </label>
        <select
          value={entityId}
          onChange={(e) => setEntityId(e.target.value)}
          className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
        >
          <option value="">Ninguna</option>
          {entities.map((entity) => (
            <option key={entity.id} value={entity.id}>
              {entity.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs text-muted">Notas</label>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full rounded-lg border border-border bg-black/20 px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-gradient-to-br from-accent to-accent-strong px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(124,108,246,0.35)] transition-all active:scale-[0.99] disabled:opacity-50"
      >
        {isPending ? "Guardando..." : "Registrar"}
      </button>
    </form>
  );
}
