"use server";

import { and, asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getCurrentUserId } from "@/lib/auth";
import { withRLS } from "@/lib/db/rls";
import { debts, installments } from "@/lib/db/schema";
import type { Debt, NewDebt, NewInstallmentInput } from "@/types";

export async function listDebts(direction?: Debt["direction"]) {
  const userId = await getCurrentUserId();
  return withRLS(userId, (tx) =>
    tx.query.debts.findMany({
      where: direction
        ? and(eq(debts.userId, userId), eq(debts.direction, direction))
        : eq(debts.userId, userId),
      orderBy: [asc(debts.startDate)],
      with: {
        entity: true,
        installments: { orderBy: [asc(installments.sequenceNumber)] },
      },
    })
  );
}

export async function listDebtsByEntity(entityId: string) {
  const userId = await getCurrentUserId();
  return withRLS(userId, (tx) =>
    tx.query.debts.findMany({
      where: and(eq(debts.userId, userId), eq(debts.entityId, entityId)),
      orderBy: [asc(debts.startDate)],
      with: {
        installments: { orderBy: [asc(installments.sequenceNumber)] },
      },
    })
  );
}

export async function getDebt(debtId: string) {
  const userId = await getCurrentUserId();
  return withRLS(userId, (tx) =>
    tx.query.debts.findFirst({
      where: and(eq(debts.id, debtId), eq(debts.userId, userId)),
      with: {
        entity: true,
        installments: { orderBy: [asc(installments.sequenceNumber)] },
      },
    })
  );
}

export async function createDebtWithInstallments(
  debtInput: Omit<NewDebt, "id" | "userId" | "createdAt" | "status">,
  installmentInputs: NewInstallmentInput[]
) {
  const userId = await getCurrentUserId();

  const debt = await withRLS(userId, async (tx) => {
    const [createdDebt] = await tx
      .insert(debts)
      .values({ ...debtInput, userId })
      .returning();

    if (installmentInputs.length > 0) {
      await tx.insert(installments).values(
        installmentInputs.map((installment, index) => ({
          debtId: createdDebt.id,
          sequenceNumber: index + 1,
          amountDue: installment.amountDue,
          dueDate: installment.dueDate,
        }))
      );
    }

    return createdDebt;
  });

  revalidatePath("/");
  revalidatePath("/deudas");
  revalidatePath("/tarjetas");
  return debt;
}

export async function markInstallmentPaid(
  installmentId: string,
  paidAmount: string,
  paidDate: string
) {
  const userId = await getCurrentUserId();

  await withRLS(userId, async (tx) => {
    const [installment] = await tx
      .update(installments)
      .set({ status: "paid", paidAmount, paidDate })
      .where(eq(installments.id, installmentId))
      .returning();

    const remaining = await tx.query.installments.findMany({
      where: and(
        eq(installments.debtId, installment.debtId),
        eq(installments.status, "pending")
      ),
    });

    if (remaining.length === 0) {
      await tx
        .update(debts)
        .set({ status: "paid" })
        .where(eq(debts.id, installment.debtId));
    }
  });

  revalidatePath("/");
  revalidatePath("/deudas");
  revalidatePath("/tarjetas");
}
