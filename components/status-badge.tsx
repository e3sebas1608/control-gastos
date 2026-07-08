import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";

const styles = {
  pending: "bg-white/[0.06] text-muted",
  paid: "bg-positive/15 text-positive",
  overdue: "bg-danger/15 text-danger",
  active: "bg-white/[0.06] text-muted",
  defaulted: "bg-danger/15 text-danger",
} as const;

const labels = {
  pending: "Pendiente",
  paid: "Pagada",
  overdue: "Vencida",
  active: "Activa",
  defaulted: "En mora",
} as const;

const icons = {
  pending: Clock,
  paid: CheckCircle2,
  overdue: AlertTriangle,
  active: Clock,
  defaulted: XCircle,
} as const;

export function StatusBadge({ status }: { status: keyof typeof styles }) {
  const Icon = icons[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      <Icon className="h-3 w-3" strokeWidth={2.5} />
      {labels[status]}
    </span>
  );
}
