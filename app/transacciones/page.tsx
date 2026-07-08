import { ArrowDownCircle, ArrowUpCircle, Receipt } from "lucide-react";
import { listCategories } from "@/lib/actions/categories";
import { listEntities } from "@/lib/actions/entities";
import { listTransactions } from "@/lib/actions/transactions";
import { formatCurrency, formatDate } from "@/lib/format";
import { TransactionForm } from "@/components/transaction-form";

export default async function TransaccionesPage() {
  const [transactions, categories, allEntities] = await Promise.all([
    listTransactions(),
    listCategories(),
    listEntities(),
  ]);

  const entities = allEntities.filter(
    (e) => !(e.kind === "tarjeta" && e.cardKind === "credito")
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <div className="border-b border-border p-5">
          <h1 className="text-sm font-semibold text-foreground">
            Transacciones
          </h1>
        </div>
        {transactions.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <Receipt className="h-8 w-8 text-muted" strokeWidth={1.5} />
            <p className="text-sm text-muted">
              Aún no has registrado ingresos ni egresos.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {transactions.map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between gap-3 p-4 transition-colors hover:bg-white/[0.02]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {t.type === "income" ? (
                    <ArrowUpCircle className="h-5 w-5 shrink-0 text-positive" />
                  ) : (
                    <ArrowDownCircle className="h-5 w-5 shrink-0 text-danger" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {t.category.name}
                      {t.entity && (
                        <span className="text-muted"> · {t.entity.name}</span>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {formatDate(t.date)}
                      {t.notes && ` · ${t.notes}`}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-sm font-semibold tabular-nums ${
                    t.type === "income" ? "text-positive" : "text-danger"
                  }`}
                >
                  {t.type === "income" ? "+" : "-"}
                  {formatCurrency(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <TransactionForm categories={categories} entities={entities} />
    </div>
  );
}
