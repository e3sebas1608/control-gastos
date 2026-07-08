"use server";

import { and, asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getCurrentUserId } from "@/lib/auth";
import { withRLS } from "@/lib/db/rls";
import { entities } from "@/lib/db/schema";
import type { Entity, NewEntity } from "@/types";

export async function listEntities(kind?: Entity["kind"]) {
  const userId = await getCurrentUserId();
  return withRLS(userId, (tx) =>
    tx.query.entities.findMany({
      where: kind
        ? and(eq(entities.userId, userId), eq(entities.kind, kind))
        : eq(entities.userId, userId),
      orderBy: [asc(entities.name)],
    })
  );
}

export async function getEntity(entityId: string) {
  const userId = await getCurrentUserId();
  return withRLS(userId, (tx) =>
    tx.query.entities.findFirst({
      where: and(eq(entities.id, entityId), eq(entities.userId, userId)),
    })
  );
}

export async function createEntity(
  input: Omit<NewEntity, "id" | "userId" | "createdAt">
) {
  const userId = await getCurrentUserId();
  const [entity] = await withRLS(userId, (tx) =>
    tx
      .insert(entities)
      .values({ ...input, userId })
      .returning()
  );
  revalidatePath("/deudas");
  revalidatePath("/transacciones");
  revalidatePath("/tarjetas");
  return entity;
}
