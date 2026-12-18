/**
 * Zera os dados de simulação para começar a usar o sistema "limpo".
 *   npm run db:reset-limpo            → apaga clientes, orçamentos, fornecedores, compras, produção, financeiro, equipe e agenda, e zera o estoque;
 *                                       mantém usuários, configurações, insumos e modelos de produto.
 *   npm run db:reset-limpo -- --tudo  → apaga também insumos e modelos de produto.
 * Pede confirmação digitando APAGAR (ou use --sim para pular).
 */
import { rm } from "node:fs/promises";
import path from "node:path";
import readline from "node:readline/promises";
import { sql } from "drizzle-orm";
import { db } from "../src/db";

async function main() {
  const all = process.argv.includes("--tudo");
  if (!process.argv.includes("--sim")) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question(
      `Isso vai apagar clientes, orçamentos (e anexos), parceiros, histórico da IA, pedidos do site, trabalhos de exemplo do portfólio, fornecedores, compras, ordens de produção, financeiro, equipe e agenda${all ? ", insumos e produtos" : " e zerar o estoque"}. Digite APAGAR para confirmar: `,
    );
    rl.close();
    if (answer.trim() !== "APAGAR") {
      console.log("Cancelado.");
      process.exit(0);
    }
  }
  await db.execute(sql`TRUNCATE financial_payments, financial_entries, time_entries, deliveries, employees RESTART IDENTITY CASCADE`);
  await db.execute(sql`UPDATE financial_accounts SET opening_balance = 0`);
  await db.execute(sql`TRUNCATE stock_movements, production_order_items, production_orders, purchase_order_items, purchase_orders RESTART IDENTITY CASCADE`);
  // site: pedidos recebidos (e seus arquivos) e os trabalhos de exemplo; trabalhos reais do portfólio ficam
  const siteFiles = await db.execute<{ stored_name: string }>(
    sql`SELECT stored_name FROM site_lead_files UNION ALL SELECT i.stored_name FROM portfolio_images i JOIN portfolio_items p ON p.id = i.item_id WHERE p.demo`,
  );
  for (const f of siteFiles.rows) await rm(path.join(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"), f.stored_name), { force: true });
  await db.execute(sql`TRUNCATE site_lead_files, site_leads RESTART IDENTITY CASCADE`);
  await db.execute(sql`DELETE FROM portfolio_items WHERE demo`);
  // anexos: apaga os arquivos da pasta e os registros
  const files = await db.execute<{ stored_name: string }>(sql`SELECT stored_name FROM quote_attachments`);
  for (const f of files.rows) await rm(path.join(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"), f.stored_name), { force: true });
  await db.execute(sql`TRUNCATE quote_attachments, quote_items, quotes, customers, partners RESTART IDENTITY CASCADE`);
  await db.execute(sql`TRUNCATE agent_runs, ai_conversations RESTART IDENTITY CASCADE`);
  // DELETE (e não TRUNCATE ... CASCADE): materials aponta para suppliers e não pode ser apagada junto
  await db.execute(sql`UPDATE materials SET supplier_id = NULL`);
  await db.execute(sql`DELETE FROM suppliers`);
  await db.execute(sql`ALTER SEQUENCE suppliers_id_seq RESTART WITH 1`);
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
