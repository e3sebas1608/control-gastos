"use server";

import { asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getCurrentUserId } from "@/lib/auth";
import { withRLS } from "@/lib/db/rls";
import { categories } from "@/lib/db/schema";
import type { NewCategory } from "@/types";

export async function listCategories() {
  const userId = await getCurrentUserId();
  return withRLS(userId, (tx) =>
    tx.query.categories.findMany({
      where: eq(categories.userId, userId),
      orderBy: [asc(categories.name)],
    })
  );
}

export async function createCategory(
  input: Omit<NewCategory, "id" | "userId" | "createdAt">
) {
  const userId = await getCurrentUserId();
  const [category] = await withRLS(userId, (tx) =>
    tx
      .insert(categories)
      .values({ ...input, userId })
      .returning()
  );
  revalidatePath("/transacciones");
  return category;
}
