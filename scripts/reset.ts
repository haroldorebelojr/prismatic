/**
 * Zera os dados de simulação para começar a usar o sistema "limpo".
 *   npm run db:reset-limpo            → apaga clientes e orçamentos e zera o estoque;
 *                                       mantém usuários, configurações, insumos e modelos de produto.
 *   npm run db:reset-limpo -- --tudo  → apaga também insumos e modelos de produto.
 * Pede confirmação digitando APAGAR (ou use --sim para pular).
 */
import readline from "node:readline/promises";
import { sql } from "drizzle-orm";
import { db } from "../src/db";

async function main() {
  const all = process.argv.includes("--tudo");
  if (!process.argv.includes("--sim")) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question(
      `Isso vai apagar clientes e orçamentos${all ? ", insumos e produtos" : " e zerar o estoque"}. Digite APAGAR para confirmar: `,
    );
    rl.close();
    if (answer.trim() !== "APAGAR") {
      console.log("Cancelado.");
      process.exit(0);
    }
  }
  await db.execute(sql`TRUNCATE quote_items, quotes, customers RESTART IDENTITY CASCADE`);
  if (all) {
    await db.execute(sql`TRUNCATE products, materials RESTART IDENTITY CASCADE`);
  } else {
    await db.execute(sql`UPDATE materials SET stock_qty = 0`);
  }
  await db.execute(sql`UPDATE settings SET demo_cleared = true`);
  console.log("✓ Dados de simulação apagados. Sistema pronto para uso real.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
