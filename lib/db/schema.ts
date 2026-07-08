import { relations, sql } from "drizzle-orm";
import {
  date,
  integer,
  numeric,
  pgEnum,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { authenticatedRole, authUsers } from "drizzle-orm/supabase";

export { authUsers };

export const transactionTypeEnum = pgEnum("transaction_type", [
  "income",
  "expense",
]);

export const entityKindEnum = pgEnum("entity_kind", [
  "tarjeta",
  "persona",
  "entidad_financiera",
]);

export const cardKindEnum = pgEnum("card_kind", ["credito", "debito"]);

export const debtDirectionEnum = pgEnum("debt_direction", [
  "payable",
  "receivable",
]);

export const debtStatusEnum = pgEnum("debt_status", [
  "active",
  "paid",
  "defaulted",
]);

export const installmentStatusEnum = pgEnum("installment_status", [
  "pending",
  "paid",
  "overdue",
]);

const ownerPolicies = (table: string) => ({
  select: pgPolicy(`${table}_select_own`, {
    for: "select",
    to: authenticatedRole,
    using: sql`user_id = auth.uid()`,
  }),
  insert: pgPolicy(`${table}_insert_own`, {
    for: "insert",
    to: authenticatedRole,
    withCheck: sql`user_id = auth.uid()`,
  }),
  update: pgPolicy(`${table}_update_own`, {
    for: "update",
    to: authenticatedRole,
    using: sql`user_id = auth.uid()`,
    withCheck: sql`user_id = auth.uid()`,
  }),
  delete: pgPolicy(`${table}_delete_own`, {
    for: "delete",
    to: authenticatedRole,
    using: sql`user_id = auth.uid()`,
  }),
});

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: transactionTypeEnum("type").notNull(),
    icon: text("icon"),
    color: text("color"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => {
    const p = ownerPolicies("categories");
    return [p.select, p.insert, p.update, p.delete];
  }
).enableRLS();

export const entities = pgTable(
  "entities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: entityKindEnum("kind").notNull(),
    // Solo aplica cuando kind = 'tarjeta': distingue crédito (genera deudas
    // con consumos) de débito (solo fuente de gasto, sin deuda asociada).
    cardKind: cardKindEnum("card_kind"),
    icon: text("icon"),
    color: text("color"),
    imageUrl: text("image_url"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => {
    const p = ownerPolicies("entities");
    return [p.select, p.insert, p.update, p.delete];
  }
).enableRLS();

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    type: transactionTypeEnum("type").notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    date: date("date").notNull(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    entityId: uuid("entity_id").references(() => entities.id, {
      onDelete: "set null",
    }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => {
    const p = ownerPolicies("transactions");
    return [p.select, p.insert, p.update, p.delete];
  }
).enableRLS();

export const debts = pgTable(
  "debts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    direction: debtDirectionEnum("direction").notNull(),
    entityId: uuid("entity_id")
      .notNull()
      .references(() => entities.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    totalAmount: numeric("total_amount", { precision: 14, scale: 2 }).notNull(),
    startDate: date("start_date").notNull(),
    status: debtStatusEnum("status").notNull().default("active"),
    icon: text("icon"),
    color: text("color"),
    imageUrl: text("image_url"),
    notes: text("notes"),
    reminderDaysBefore: integer("reminder_days_before").notNull().default(3),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => {
    const p = ownerPolicies("debts");
    return [p.select, p.insert, p.update, p.delete];
  }
).enableRLS();

export const installments = pgTable(
  "installments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    debtId: uuid("debt_id")
      .notNull()
      .references(() => debts.id, { onDelete: "cascade" }),
    sequenceNumber: integer("sequence_number").notNull(),
    amountDue: numeric("amount_due", { precision: 14, scale: 2 }).notNull(),
    dueDate: date("due_date").notNull(),
    status: installmentStatusEnum("status").notNull().default("pending"),
    paidAmount: numeric("paid_amount", { precision: 14, scale: 2 }),
    paidDate: date("paid_date"),
    reminderDaysBefore: integer("reminder_days_before"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  () => {
    // installments no tiene user_id propio: hereda la propiedad a través de debt_id.
    return [
      pgPolicy("installments_select_own", {
        for: "select",
        to: authenticatedRole,
        using: sql`debt_id in (select id from ${debts} where user_id = auth.uid())`,
      }),
      pgPolicy("installments_insert_own", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`debt_id in (select id from ${debts} where user_id = auth.uid())`,
      }),
      pgPolicy("installments_update_own", {
        for: "update",
        to: authenticatedRole,
        using: sql`debt_id in (select id from ${debts} where user_id = auth.uid())`,
        withCheck: sql`debt_id in (select id from ${debts} where user_id = auth.uid())`,
      }),
      pgPolicy("installments_delete_own", {
        for: "delete",
        to: authenticatedRole,
        using: sql`debt_id in (select id from ${debts} where user_id = auth.uid())`,
      }),
    ];
  }
).enableRLS();

export const entitiesRelations = relations(entities, ({ many }) => ({
  transactions: many(transactions),
  debts: many(debts),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  category: one(categories, {
    fields: [transactions.categoryId],
    references: [categories.id],
  }),
  entity: one(entities, {
    fields: [transactions.entityId],
    references: [entities.id],
  }),
}));

export const debtsRelations = relations(debts, ({ one, many }) => ({
  entity: one(entities, {
    fields: [debts.entityId],
    references: [entities.id],
  }),
  installments: many(installments),
}));

export const installmentsRelations = relations(installments, ({ one }) => ({
  debt: one(debts, {
    fields: [installments.debtId],
    references: [debts.id],
  }),
}));
