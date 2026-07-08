import { listEntities } from "@/lib/actions/entities";
import { DebtForm } from "@/components/debt-form";

export default async function NuevaDeudaPage() {
  const allEntities = await listEntities();
  const entities = allEntities.filter((e) => e.kind !== "tarjeta");

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-lg font-semibold text-foreground">
        Nueva deuda
      </h1>
      <p className="mb-6 text-sm text-muted">
        Para deudas de tarjeta de crédito, agrega el consumo directamente
        desde <span className="text-foreground">Tarjetas</span>.
      </p>
      <DebtForm entities={entities} />
    </div>
  );
}
