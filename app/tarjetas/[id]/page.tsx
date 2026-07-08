import Link from "next/link";
import { notFound } from "next/navigation";
import { CreditCard, Wallet } from "lucide-react";
import { getEntity } from "@/lib/actions/entities";
import { listDebtsByEntity } from "@/lib/actions/debts";
import { listTransactionsByEntity } from "@/lib/actions/transactions";
import { formatCurrency, formatDate } from "@/lib/format";
import { AddConsumoButton } from "@/components/add-consumo-button";
import { ProgressRing } from "@/components/progress-ring";
import { StatusBadge } from "@/components/status-badge";

export default async function TarjetaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const entity = await getEntity(id);
  if (!entity || entity.kind !== "tarjeta") notFound();

  const isCredito = entity.cardKind !== "debito";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
          style={{
            backgroundColor: `${entity.color ?? "#7c6cf6"}22`,
            color: entity.color ?? "#7c6cf6",
          }}
        >
          {isCredito ? (
            <CreditCard className="h-6 w-6" />
          ) : (
            <Wallet className="h-6 w-6" />
          )}
        </span>
        <div>
          <h1 className="text-base font-semibold text-foreground">
            {entity.name}
          </h1>
          <p className="text-sm text-muted">
            {isCredito ? "Tarjeta de crédito" : "Tarjeta débito"}
          </p>
        </div>
      </div>

      {isCredito ? <Consumos entityId={entity.id} /> : <Movimientos entityId={entity.id} />}
    </div>
  );
}

async function Consumos({ entityId }: { entityId: string }) {
  const consumos = await listDebtsByEntity(entityId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">Consumos</h2>
        <AddConsumoButton entityId={entityId} />
      </div>

      {consumos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-muted">
          Sin consumos registrados todavía.
        </p>
      ) : (
        <ul className="space-y-3">
          {consumos.map((consumo) => {
            const paidCount = consumo.installments.filter(
              (i) => i.status === "paid"
            ).length;
            const total = consumo.installments.length;
            const diferido = total > 1;
            return (
              <li key={consumo.id}>
                <Link
                  href={`/deudas/${consumo.id}`}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lg"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {consumo.title}
                    </p>
                    <p className="text-xs text-muted">
                      {diferido
                        ? `Diferido a ${total} cuotas`
                        : "Pago único"}{" "}
                      · {formatDate(consumo.startDate)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-sm font-medium tabular-nums">
                      {formatCurrency(consumo.totalAmount)}
                    </span>
                    {diferido ? (
                      <ProgressRing
                        value={total === 0 ? 0 : paidCount / total}
                        size={40}
                        strokeWidth={4}
                        label={`${paidCount}/${total}`}
                      />
                    ) : (
                      <StatusBadge status={consumo.status} />
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

async function Movimientos({ entityId }: { entityId: string }) {
  const movimientos = await listTransactionsByEntity(entityId);

  return (
    <div className="space-y-4">
      <h2 className="text-sm font-semibold text-foreground">
        Movimientos recientes
      </h2>
      {movimientos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center text-sm text-muted">
          Sin movimientos registrados. Regístralos desde Transacciones.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
          {movimientos.map((t) => (
            <li key={t.id} className="flex items-center justify-between p-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {t.category.name}
                </p>
                <p className="text-xs text-muted">{formatDate(t.date)}</p>
              </div>
              <span
                className={`text-sm font-medium tabular-nums ${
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
  );
}
