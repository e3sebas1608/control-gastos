import Link from "next/link";
import { Building2, Plus, User, Wallet as WalletIcon } from "lucide-react";
import { listDebts } from "@/lib/actions/debts";
import { formatCurrency, formatDate } from "@/lib/format";
import { ProgressBar } from "@/components/progress-bar";
import { StatusBadge } from "@/components/status-badge";

const entityIcons = {
  tarjeta: WalletIcon,
  persona: User,
  entidad_financiera: Building2,
} as const;

export default async function DeudasPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const direction = tab === "receivable" ? "receivable" : "payable";
  const debts = await listDebts(direction);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <Link
            href="/deudas?tab=payable"
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
              direction === "payable"
                ? "bg-gradient-to-br from-accent to-accent-strong text-white shadow-[0_0_16px_rgba(124,108,246,0.3)]"
                : "bg-white/[0.04] text-muted hover:text-foreground"
            }`}
          >
            Por pagar
          </Link>
          <Link
            href="/deudas?tab=receivable"
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
              direction === "receivable"
                ? "bg-gradient-to-br from-accent to-accent-strong text-white shadow-[0_0_16px_rgba(124,108,246,0.3)]"
                : "bg-white/[0.04] text-muted hover:text-foreground"
            }`}
          >
            Por cobrar
          </Link>
        </div>
        <Link
          href="/deudas/nueva"
          className="flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-br from-accent to-accent-strong px-3 py-1.5 text-sm font-medium text-white shadow-[0_0_16px_rgba(124,108,246,0.3)] transition-all active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" /> Nueva deuda
        </Link>
      </div>

      {debts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <WalletIcon className="h-8 w-8 text-muted" strokeWidth={1.5} />
          <p className="text-sm text-muted">
            No hay deudas {direction === "payable" ? "por pagar" : "por cobrar"}{" "}
            registradas.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {debts.map((debt) => {
            const paidCount = debt.installments.filter(
              (i) => i.status === "paid"
            ).length;
            const total = debt.installments.length;
            const Icon = entityIcons[debt.entity.kind];
            return (
              <li key={debt.id}>
                <Link
                  href={`/deudas/${debt.id}`}
                  className="block rounded-2xl border border-border bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lg"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: `${debt.entity.color ?? "#7c6cf6"}22`,
                          color: debt.entity.color ?? "#7c6cf6",
                        }}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {debt.title}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {debt.entity.name}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={debt.status} />
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>
                        {paidCount}/{total} cuotas
                      </span>
                      <span>{formatCurrency(debt.totalAmount)}</span>
                    </div>
                    <ProgressBar value={total === 0 ? 0 : paidCount / total} />
                  </div>

                  <p className="mt-3 text-xs text-muted">
                    Inicio: {formatDate(debt.startDate)}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
