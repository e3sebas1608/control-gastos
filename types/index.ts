import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type {
  categories,
  debts,
  entities,
  installments,
  transactions,
} from "@/lib/db/schema";

export type Category = InferSelectModel<typeof categories>;
export type NewCategory = InferInsertModel<typeof categories>;

export type Entity = InferSelectModel<typeof entities>;
export type NewEntity = InferInsertModel<typeof entities>;

export type Transaction = InferSelectModel<typeof transactions>;
export type NewTransaction = InferInsertModel<typeof transactions>;

export type Debt = InferSelectModel<typeof debts>;
export type NewDebt = InferInsertModel<typeof debts>;

export type Installment = InferSelectModel<typeof installments>;
export type NewInstallment = InferInsertModel<typeof installments>;

export type DebtWithInstallments = Debt & {
  entity: Entity;
  installments: Installment[];
};

export type TransactionWithRelations = Transaction & {
  category: Category;
  entity: Entity | null;
};

export type NewInstallmentInput = {
  amountDue: string;
  dueDate: string;
};
