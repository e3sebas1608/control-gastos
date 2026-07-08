const currencyFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatCurrency(amount: string | number): string {
  return currencyFormatter.format(Number(amount));
}

export function formatDate(date: string | Date): string {
  return dateFormatter.format(new Date(date));
}

export function daysUntil(date: string | Date): number {
  const target = new Date(date);
  target.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/**
 * El cron de recordatorios (Fase 3) todavía no marca cuotas como `overdue`,
 * así que la UI deriva el estado visual comparando la fecha de vencimiento.
 */
export function effectiveInstallmentStatus(
  status: "pending" | "paid" | "overdue",
  dueDate: string | Date
): "pending" | "paid" | "overdue" {
  if (status !== "pending") return status;
  return daysUntil(dueDate) < 0 ? "overdue" : "pending";
}
