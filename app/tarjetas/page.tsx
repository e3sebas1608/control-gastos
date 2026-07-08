import Link from "next/link";
import { CreditCard, Wallet } from "lucide-react";
import { listEntities } from "@/lib/actions/entities";
import { AddTarjetaButton } from "@/components/add-tarjeta-button";

export default async function TarjetasPage() {
  const tarjetas = await listEntities("tarjeta");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-foreground">Tarjetas</h1>
        <AddTarjetaButton />
      </div>

      {tarjetas.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <CreditCard className="h-8 w-8 text-muted" strokeWidth={1.5} />
          <p className="text-sm text-muted">
            Todavía no tienes tarjetas registradas.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {tarjetas.map((tarjeta) => (
            <li key={tarjeta.id}>
              <Link
                href={`/tarjetas/${tarjeta.id}`}
                className="group block rounded-2xl border border-border bg-surface p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lg"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: `${tarjeta.color ?? "#7c6cf6"}22`,
                      color: tarjeta.color ?? "#7c6cf6",
                    }}
                  >
                    {tarjeta.cardKind === "debito" ? (
                      <Wallet className="h-5 w-5" />
                    ) : (
                      <CreditCard className="h-5 w-5" />
                    )}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {tarjeta.name}
                    </p>
                    <p className="text-xs text-muted">
                      {tarjeta.cardKind === "debito"
                        ? "Débito"
                        : "Crédito"}
                    </p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
