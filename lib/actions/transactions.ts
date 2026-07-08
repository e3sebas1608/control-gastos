"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getCurrentUserId } from "@/lib/auth";
import { withRLS } from "@/lib/db/rls";
import { transactions } from "@/lib/db/schema";
import type { NewTransaction } from "@/types";

export async function listTransactions() {
  const userId = await getCurrentUserId();
  return withRLS(userId, (tx) =>
    tx.query.transactions.findMany({
      where: eq(transactions.userId, userId),
      orderBy: [desc(transactions.date), desc(transactions.createdAt)],
      with: { category: true, entity: true },
    })
  );
}

export async function listTransactionsByEntity(entityId: string) {
  const userId = await getCurrentUserId();
  return withRLS(userId, (tx) =>
    tx.query.transactions.findMany({
      where: and(
        eq(transactions.userId, userId),
        eq(transactions.entityId, entityId)
      ),
      orderBy: [desc(transactions.date), desc(transactions.createdAt)],
      with: { category: true },
    })
  );
}

export async function createTransaction(
  input: Omit<NewTransaction, "id" | "userId" | "createdAt">
) {
  const userId = await getCurrentUserId();
  const [transaction] = await withRLS(userId, (tx) =>
    tx
      .insert(transactions)
      .values({ ...input, userId })
      .returning()
  );
  revalidatePath("/");
  revalidatePath("/transacciones");
  return transaction;
}
