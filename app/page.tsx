import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CreditCard,
  User,
  Wallet,
} from "lucide-react";
import { listDebts } from "@/lib/actions/debts";
import { listTransactions } from "@/lib/actions/transactions";
import {
  daysUntil,
  effectiveInstallmentStatus,
  formatCurrency,
  formatDate,
} from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";

const entityIcons = {
  tarjeta: CreditCard,
  persona: User,
  entidad_financiera: Building2,
} as const;

export default async function DashboardPage() {
  const [transactions, payableDebts, receivableDebts] = await Promise.all([
    listTransactions(),
    listDebts("payable"),
    listDebts("receivable"),
  ]);

  const now = new Date();
  const monthTransactions = transactions.filter((t) => {
    const d = new Date(t.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const income = monthTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const expense = monthTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const balance = income - expense;

  const allDebts = [...payableDebts, ...receivableDebts];
  const upcoming = allDebts
    .flatMap((debt) =>
      debt.installments
        .filter((i) => i.status === "pending")
        .map((installment) => ({ debt, installment }))
    )
    .sort(
      (a, b) =>
        new Date(a.installment.dueDate).getTime() -
        new Date(b.installment.dueDate).getTime()
    )
    .slice(0, 5);

  const activePayable = payableDebts.filter((d) => d.status === "active");
  const activeReceivable = receivableDebts.filter((d) => d.status === "active");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-accent/10 blur-2xl" />
          <p className="text-sm text-muted">Balance del mes</p>
          <p
            className={`mt-1 text-3xl font-bold tabular-nums ${
              balance >= 0 ? "text-foreground" : "text-danger"
            }`}
          >
            {formatCurrency(balance)}
          </p>
          <div className="mt-3 flex gap-4 text-sm">
            <span className="flex items-center gap-1 text-positive">
              <ArrowUpRight className="h-4 w-4" /> {formatCurrency(income)}
            </span>
            <span className="flex items-center gap-1 text-danger">
              <ArrowDownRight className="h-4 w-4" /> {formatCurrency(expense)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Link
            href="/deudas?tab=payable"
            className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lg"
          >
            <p className="text-sm text-muted">Por pagar</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
              {activePayable.length}
            </p>
          </Link>
          <Link
            href="/deudas?tab=receivable"
            className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lg"
          >
            <p className="text-sm text-muted">Por cobrar</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
              {activeReceivable.length}
            </p>
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <CalendarClock className="h-4 w-4 text-accent-strong" />
            Próximos vencimientos
          </h2>
          <Link
            href="/deudas"
            className="text-sm text-muted hover:text-foreground"
          >
            Ver todas
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            No tienes cuotas pendientes.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {upcoming.map(({ debt, installment }) => {
              const status = effectiveInstallmentStatus(
                installment.status,
                installment.dueDate
              );
              const days = daysUntil(installment.dueDate);
              const Icon = entityIcons[debt.entity.kind];
              return (
                <li
                  key={installment.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: `${debt.entity.color ?? "#7c6cf6"}22`,
                        color: debt.entity.color ?? "#7c6cf6",
                      }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {debt.title}{" "}
                        <span className="text-muted">
                          · cuota #{installment.sequenceNumber}
                        </span>
                      </p>
                      <p className="text-xs text-muted">
                        {formatDate(installment.dueDate)} ·{" "}
                        {days === 0
                          ? "vence hoy"
                          : days > 0
                            ? `vence en ${days} día${days === 1 ? "" : "s"}`
                            : `venció hace ${Math.abs(days)} día${Math.abs(days) === 1 ? "" : "s"}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-sm font-medium tabular-nums">
                      {formatCurrency(installment.amountDue)}
                    </span>
                    <StatusBadge status={status} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Link
        href="/tarjetas"
        className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lg"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent-strong">
          <Wallet className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-medium text-foreground">Tarjetas</p>
          <p className="text-xs text-muted">
            Gestiona tus tarjetas y sus consumos
          </p>
        </div>
      </Link>
    </div>
  );
}
