import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL, { prepare: false });

const ownedTables = ["categories", "entities", "transactions", "debts"];

async function main() {
  for (const table of ownedTables) {
    await sql.unsafe(
      `alter policy "${table}_select_own" on "${table}" using (user_id = auth.uid())`
    );
    await sql.unsafe(
      `alter policy "${table}_insert_own" on "${table}" with check (user_id = auth.uid())`
    );
    await sql.unsafe(
      `alter policy "${table}_update_own" on "${table}" using (user_id = auth.uid()) with check (user_id = auth.uid())`
    );
    await sql.unsafe(
      `alter policy "${table}_delete_own" on "${table}" using (user_id = auth.uid())`
    );
    console.log(`fixed policies for ${table}`);
  }

  const debtOwned = `debt_id in (select id from debts where user_id = auth.uid())`;
  await sql.unsafe(
    `alter policy "installments_select_own" on "installments" using (${debtOwned})`
  );
  await sql.unsafe(
    `alter policy "installments_insert_own" on "installments" with check (${debtOwned})`
  );
  await sql.unsafe(
    `alter policy "installments_update_own" on "installments" using (${debtOwned}) with check (${debtOwned})`
  );
  await sql.unsafe(
    `alter policy "installments_delete_own" on "installments" using (${debtOwned})`
  );
  console.log("fixed policies for installments");

  const rows = await sql`
    select tablename, policyname, qual, with_check
    from pg_policies where schemaname = 'public'
    order by tablename, policyname
  `;
  console.log(JSON.stringify(rows, null, 2));

  await sql.end();
}

main().catch((e) => {
  console.error("ERROR", e.message);
  process.exit(1);
});
