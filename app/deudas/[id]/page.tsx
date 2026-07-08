import { notFound } from "next/navigation";
import { Building2, User, Wallet as WalletIcon } from "lucide-react";
import { getDebt } from "@/lib/actions/debts";
import {
  effectiveInstallmentStatus,
  formatCurrency,
  formatDate,
} from "@/lib/format";
import { MarkInstallmentPaidButton } from "@/components/mark-installment-paid-button";
import { ProgressRing } from "@/components/progress-ring";
import { StatusBadge } from "@/components/status-badge";

const entityIcons = {
  tarjeta: WalletIcon,
  persona: User,
  entidad_financiera: Building2,
} as const;

export default async function DebtDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const debt = await getDebt(id);
  if (!debt) notFound();

  const paidCount = debt.installments.filter((i) => i.status === "paid")
    .length;
  const total = debt.installments.length;
  const Icon = entityIcons[debt.entity.kind];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: `${debt.entity.color ?? "#7c6cf6"}22`,
                color: debt.entity.color ?? "#7c6cf6",
              }}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-foreground">
                {debt.title}
              </h1>
              <p className="truncate text-sm text-muted">
                {debt.entity.name} ·{" "}
                {debt.direction === "payable" ? "Por pagar" : "Por cobrar"}
              </p>
            </div>
          </div>
          <StatusBadge status={debt.status} />
        </div>

        <div className="mt-5 flex items-center gap-4">
          <ProgressRing
            value={total === 0 ? 0 : paidCount / total}
            size={52}
            strokeWidth={5}
          />
          <div>
            <p className="text-sm font-medium text-foreground">
              {paidCount}/{total} cuotas pagadas
            </p>
            <p className="text-xs text-muted">
              {formatCurrency(debt.totalAmount)} en total
            </p>
          </div>
        </div>

        {debt.notes && (
          <p className="mt-4 text-sm text-muted">{debt.notes}</p>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-surface shadow-sm">
        <div className="border-b border-border p-5">
          <h2 className="text-sm font-semibold text-foreground">Cuotas</h2>
        </div>
        {debt.installments.length === 0 ? (
          <p className="p-5 text-sm text-muted">
            Esta deuda no tiene cuotas registradas.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {debt.installments.map((installment) => {
              const status = effectiveInstallmentStatus(
                installment.status,
                installment.dueDate
              );
              return (
                <li
                  key={installment.id}
                  className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Cuota #{installment.sequenceNumber}
                    </p>
                    <p className="text-xs text-muted">
                      Vence {formatDate(installment.dueDate)}
                      {installment.paidDate &&
                        ` · Pagada ${formatDate(installment.paidDate)}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium tabular-nums">
                      {formatCurrency(installment.amountDue)}
                    </span>
                    {installment.status === "pending" ? (
                      <MarkInstallmentPaidButton
                        installmentId={installment.id}
                        amountDue={installment.amountDue}
                      />
                    ) : (
                      <StatusBadge status={status} />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
