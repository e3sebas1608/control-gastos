import { sql } from "drizzle-orm";
import { db } from "./client";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Ejecuta `callback` dentro de una transacción con el rol `authenticated` y
 * `auth.uid()` seteados a partir de `userId`, para que las políticas RLS del
 * schema se apliquen igual que si la query viniera de PostgREST (la conexión
 * de Drizzle usa el rol `postgres`, que por defecto ignora RLS).
 *
 * `userId` debe venir de `getCurrentUserId()` (que usa `auth.getUser()`,
 * verificado contra el servidor), nunca de `auth.getSession()` sin verificar.
 *
 * El set_config y el cambio de rol van en un solo `unsafe()` (protocolo
 * simple) para ahorrar un round-trip contra la DB remota; dollar-quoting
 * evita el escapado de comillas sin necesitar bind params (no soportados
 * para múltiples statements en un mismo `unsafe`).
 */
export async function withRLS<T>(
  userId: string,
  callback: (tx: Transaction) => Promise<T>
): Promise<T> {
  if (!UUID_RE.test(userId)) {
    throw new Error("userId inválido");
  }

  const claims = JSON.stringify({ sub: userId, role: "authenticated" });

  return db.transaction(async (tx) => {
    await tx.execute(
      sql.raw(
        `select set_config('request.jwt.claims', $jwt$${claims}$jwt$, true); set local role authenticated;`
      )
    );
    return callback(tx);
  });
}
