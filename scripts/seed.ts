/**
 * Uso:
 *   npm run db:seed          → cria admin, configurações, catálogo de insumos/produtos e DADOS DE SIMULAÇÃO
 *   npm run db:seed -- --sem-demo   → só admin, configurações e catálogo
 */
import bcrypt from "bcryptjs";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "../src/db";
import { priceItem, quoteTotals } from "../src/lib/pricing";
import { itemFromProduct, type ProductRow } from "../src/lib/quote-build";
import { toPricingSettings } from "../src/lib/settings";
import { CATALOG_V2, letterPartsFor, MATERIALS, PRODUCTS } from "./catalog";
import { getCalcConfigs } from "../src/lib/calc-config-server";
import { createProductionOrderFromQuote, issueMaterials, moveStock, nextNumber, purchaseTotal, receivePurchase } from "../src/lib/operations-server";
import { createQuoteReceivables, registerPayment, syncPurchasePayable } from "../src/lib/finance-server";
import { defaultInstallInput, defaultLetterInput, deriveCalcItem, type CalcContext, type ItemCalc } from "../src/lib/item-calc";

const { users, settings, materials, products, customers, quotes, quoteItems } = schema;

export async function ensureBase() {
  await db
    .insert(settings)
    .values({
      id: 1,
      companyName: "Prismatic Comunicação Visual",
      quoteTerms:
        "Pagamento: 50% na aprovação e 50% na entrega.\nInstalação não inclusa, salvo quando descrita.\nArte final sujeita a aprovação do cliente antes da produção.",
    })
    .onConflictDoNothing();

  const email = (process.env.ADMIN_EMAIL ?? "admin@prismatic.local").toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "admin123";
  await db
    .insert(users)
    .values({ name: "Administrador", email, passwordHash: await bcrypt.hash(password, 10), role: "ADMIN" })
    .onConflictDoNothing();
  console.log(`✓ Usuário administrador: ${email}`);
}

const CATALOG_VERSION = 2;

/** Aplica uma vez, em bancos que já existem, os insumos que entraram depois (ex.: filamentos PETG). */
async function upgradeCatalog() {
  const [cfg] = await db.select({ v: settings.catalogVersion }).from(settings);
  if (!cfg || cfg.v >= CATALOG_VERSION) return;
  const skus = CATALOG_V2.map((m) => m.sku);
  const existing = await db.select({ sku: materials.sku }).from(materials).where(inArray(materials.sku, skus));
  const have = new Set(existing.map((m) => m.sku));
  const missing = CATALOG_V2.filter((m) => !have.has(m.sku));
  if (missing.length)
    await db.insert(materials).values(
      missing.map((m) => ({ sku: m.sku, letterParts: letterPartsFor(m.sku), name: m.name, category: m.category, unit: m.unit, unitCost: String(m.unitCost), stockQty: String(m.stock ?? 0), minStockQty: String(m.min ?? 0) })),
    );
  await db.update(materials).set({ category: "Letra caixa" }).where(and(eq(materials.sku, "FITA-AL-LAT"), eq(materials.category, "Ferragens")));
  await db.update(settings).set({ catalogVersion: CATALOG_VERSION });
  console.log(`✓ Catálogo atualizado: ${missing.length} insumos novos (filamentos PETG e laterais de letra caixa).`);
}

export async function ensureCatalog() {
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(materials);
  if (count > 0) {
    console.log(`• Insumos já cadastrados (${count}), catálogo mantido.`);
    await upgradeCatalog();
    return;
  }
  const inserted = await db
    .insert(materials)
    .values(
      MATERIALS.map((m) => ({
        sku: m.sku,
        letterParts: letterPartsFor(m.sku),
        name: m.name,
        category: m.category,
        unit: m.unit,
        unitCost: String(m.unitCost),
        stockQty: String(m.stock ?? 0),
        minStockQty: String(m.min ?? 0),
      })),
    )
    .returning({ id: materials.id, sku: materials.sku });
  const idBySku = new Map(inserted.map((m) => [m.sku!, m.id]));

  await db.insert(products).values(
    PRODUCTS.map((p) => ({
      name: p.name,
      type: p.type,
      description: p.description,
      materials: p.lines.map((l) => {
        const id = idBySku.get(l.sku);
        if (!id) throw new Error(`SKU não encontrado no catálogo: ${l.sku}`);
        return { materialId: id, basis: l.basis, factor: l.factor };
      }),
      machineMinutesFixed: String(p.machine[0]),
      machineMinutesPerM2: String(p.machine[1]),
      machineMinutesPerM: String(p.machine[2]),
      laborMinutesFixed: String(p.labor[0]),
      laborMinutesPerM2: String(p.labor[1]),
      laborMinutesPerM: String(p.labor[2]),
    })),
  );
  await db.execute(sql`
    insert into stock_movements (material_id, kind, quantity, unit_cost, balance_after, note)
    select id, 'SALDO_INICIAL', stock_qty, unit_cost, stock_qty, 'Catálogo inicial' from materials where stock_qty <> 0`);
  await db.execute(sql`UPDATE products SET ncm = '9405.61.00', cfop = '5101' WHERE ncm IS NULL AND service_code IS NULL AND type IN ('NEON_LED','LETRA_CAIXA')`);
  await db.execute(sql`UPDATE products SET ncm = '3926.90.90', cfop = '5101' WHERE ncm IS NULL AND service_code IS NULL AND type IN ('CORTE_LASER','PLACA')`);
  await db.execute(sql`UPDATE products SET service_code = '24.01' WHERE ncm IS NULL AND service_code IS NULL AND type IN ('ADESIVO','INSTALACAO')`);
  console.log(`✓ Catálogo: ${MATERIALS.length} insumos e ${PRODUCTS.length} modelos de produto`);
  await db.update(settings).set({ catalogVersion: CATALOG_VERSION });
}

const DEMO_CUSTOMERS = [
  { name: "Café Aurora Ltda", document: "12.345.678/0001-90", contactName: "Marina Souza", phone: "(11) 98888-1001", email: "contato@cafeaurora.exemplo", city: "São Paulo", state: "SP" },
  { name: "Studio Bella Estética", document: "23.456.789/0001-01", contactName: "Paula Lima", phone: "(11) 98888-1002", email: "studio@bella.exemplo", city: "Santo André", state: "SP" },
  { name: "Academia Força Total", document: "34.567.890/0001-12", contactName: "Ricardo Alves", phone: "(11) 98888-1003", city: "Guarulhos", state: "SP" },
  { name: "Clínica Sorriso Pleno", document: "45.678.901/0001-23", contactName: "Dra. Helena Rocha", phone: "(11) 98888-1004", city: "São Paulo", state: "SP" },
  { name: "Ana Carolina Mendes", document: "123.456.789-09", phone: "(11) 98888-1005", city: "Osasco", state: "SP", notes: "Cliente pessoa física: festa de casamento." },
  { name: "Hamburgueria Brasa & Co", document: "56.789.012/0001-34", contactName: "Diego Martins", phone: "(11) 98888-1006", city: "São Paulo", state: "SP" },
  { name: "Construtora Horizonte", document: "67.890.123/0001-45", contactName: "Eng. Fábio Costa", phone: "(11) 98888-1007", city: "Barueri", state: "SP" },
  { name: "Loja Ponto Kids", document: "78.901.234/0001-56", contactName: "Juliana Prado", phone: "(11) 98888-1008", city: "São Bernardo do Campo", state: "SP" },
];

type DemoItem =
  | { product: number; description: string; quantity: number; w: number; h: number; linear?: number }
  | { calc: "LETRA" | "INST"; description: string };
const DEMO_QUOTES: { customer: number; title: string; status: "RASCUNHO" | "ENVIADO" | "APROVADO" | "RECUSADO"; discount?: number; daysAgo: number; items: DemoItem[] }[] = [
  { customer: 0, title: "Neon da vitrine + placa do balcão", status: "APROVADO", daysAgo: 12, items: [
    { product: 2, description: "Neon “Aurora Café” branco quente", quantity: 1, w: 90, h: 40, linear: 4.5 },
    { product: 0, description: "Placa de cardápio em acrílico 3 mm", quantity: 2, w: 40, h: 60 },
  ] },
  { customer: 1, title: "Neon instagramável rosa", status: "ENVIADO", daysAgo: 5, items: [
    { product: 2, description: "Neon “Bella” rosa com coração", quantity: 1, w: 70, h: 50, linear: 3.8 },
  ] },
  { customer: 2, title: "Fachada com letra caixa", status: "APROVADO", discount: 300, daysAgo: 20, items: [
    { calc: "LETRA", description: "Letra caixa “FORÇA TOTAL”, 60 cm, iluminação frontal" },
    { calc: "INST", description: "Instalação na fachada a 5 m, com plataforma tesoura" },
    { product: 6, description: "Fachada em ACM preto", quantity: 1, w: 600, h: 150 },
  ] },
  { customer: 3, title: "Sinalização interna da clínica", status: "RASCUNHO", daysAgo: 1, items: [
    { product: 5, description: "Placas de porta (consultórios)", quantity: 8, w: 30, h: 10 },
    { product: 4, description: "Logo em acrílico 10 mm na recepção", quantity: 1, w: 120, h: 40 },
  ] },
  { customer: 4, title: "Decoração de casamento", status: "ENVIADO", daysAgo: 3, items: [
    { product: 2, description: "Neon “Ana & Pedro” branco frio", quantity: 1, w: 100, h: 45, linear: 5.2 },
    { product: 1, description: "Topo de bolo e marcadores de mesa em MDF", quantity: 30, w: 15, h: 10 },
  ] },
  { customer: 5, title: "Adesivos da vitrine", status: "RECUSADO", daysAgo: 30, items: [
    { product: 7, description: "Adesivo do logo e horários na porta", quantity: 1, w: 120, h: 90 },
  ] },
  { customer: 7, title: "Letras decorativas da loja", status: "RASCUNHO", daysAgo: 0, items: [
    { product: 4, description: "Letras “Ponto Kids” coloridas", quantity: 1, w: 150, h: 35 },
    { product: 7, description: "Adesivos de parede", quantity: 4, w: 60, h: 60 },
  ] },
];

export async function seedDemo() {
  const [cfg] = await db.select({ demoCleared: settings.demoCleared }).from(settings);
  if (cfg?.demoCleared) {
    console.log("• Dados de simulação já foram zerados antes, não serão recriados.");
    return;
  }
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(quotes);
  if (count > 0) {
    console.log("• Já existem orçamentos, dados de simulação não foram recriados.");
    return;
  }
  const custRows = await db.insert(customers).values(DEMO_CUSTOMERS).returning({ id: customers.id });
  const prodRows = (await db.select().from(products).orderBy(products.id)) as unknown as ProductRow[];
  const matRows = await db.select().from(materials);
  const matById = new Map(matRows.map((m) => [m.id, m]));
  const [s] = await db.select().from(settings);
  const ps = toPricingSettings(s);
  const calcConfig = await getCalcConfigs();
  const ctx: CalcContext = {
    letter: calcConfig.letter,
    install: calcConfig.install,
    materials: new Map(matRows.map((m) => [m.id, { id: m.id, name: m.name, unit: m.unit, unitCost: Number(m.unitCost) }])),
    laborHourCost: ps.laborHourCost,
  };
  const letterCalc: ItemCalc = {
    kind: "LETRA_CAIXA",
    input: { ...defaultLetterInput(calcConfig.letter), text: "FORÇA TOTAL", heightCm: 60, depthCm: 8 },
  };
  const installCalc: ItemCalc = {
    kind: "INSTALACAO",
    input: {
      ...defaultInstallInput(calcConfig.install, { pieces: 10, areaM2: 1.485 }),
      distanceKm: 15,
      heightM: 5,
      equipmentIndex: Math.max(0, calcConfig.install.equipment.findIndex((e) => /tesoura/i.test(e.name))),
    },
  };
  const [admin] = await db.select().from(users).limit(1);

  let number = 1001;
  for (const q of DEMO_QUOTES) {
    const created = new Date(Date.now() - q.daysAgo * 86400000);
    const priced = q.items.map((it, position) => {
      if ("calc" in it) {
        const calc = it.calc === "LETRA" ? letterCalc : installCalc;
        const d = deriveCalcItem(calc, ctx);
        const input = {
          quantity: 1, widthCm: 0, heightCm: 0, linearM: 0, machineMinutes: d.machineMinutes, laborMinutes: d.laborMinutes,
          extraCost: d.extraCost, marginPercent: ps.marginPercent, materials: d.materials,
          passThroughCost: d.passThroughCost, passThroughMarginPercent: d.passThroughMarginPercent,
        };
        return { it, product: null, calc, input, result: priceItem(input, ps), position };
      }
      const product = prodRows[it.product];
      const input = itemFromProduct(product, matById, { quantity: it.quantity, widthCm: it.w, heightCm: it.h, linearM: it.linear ?? 0 }, ps.marginPercent);
      return { it, product, calc: null, input: { ...input, passThroughCost: 0, passThroughMarginPercent: 0 }, result: priceItem(input, ps), position };
    });
    const totals = quoteTotals(priced.map((p) => p.result), q.discount ?? 0);
    const validUntil = new Date(created.getTime() + s.quoteValidityDays * 86400000);
    const [quote] = await db
      .insert(quotes)
      .values({
        number: number++,
        customerId: custRows[q.customer].id,
        status: q.status,
        title: q.title,
        validUntil: validUntil.toISOString().slice(0, 10),
        deliveryDays: 10,
        discount: String(totals.discount),
        subtotal: String(totals.subtotal),
        total: String(totals.total),
        totalCost: String(totals.totalCost),
        createdById: admin?.id,
        approvedAt: q.status === "APROVADO" ? created : null,
        createdAt: created,
        updatedAt: created,
      })
      .returning({ id: quotes.id });
    await db.insert(quoteItems).values(
      priced.map(({ it, product, calc, input, result, position }) => ({
        quoteId: quote.id,
        position,
        productId: product?.id ?? null,
        type: (calc?.kind ?? product!.type) as (typeof schema.productType.enumValues)[number],
        calc,
        passThroughCost: String(input.passThroughCost),
        passThroughMarginPercent: String(input.passThroughMarginPercent),
        description: it.description,
        quantity: String(input.quantity),
        widthCm: String(input.widthCm),
        heightCm: String(input.heightCm),
        linearM: String(input.linearM),
        machineMinutes: String(input.machineMinutes),
        laborMinutes: String(input.laborMinutes),
        extraCost: String(input.extraCost),
        marginPercent: String(input.marginPercent),
        materials: result.materials.map((m) => ({
          materialId: m.materialId, name: m.name, unit: m.unit, basis: m.basis, factor: m.factor,
          unitCost: m.unitCost, consumption: m.consumption, cost: m.cost,
        })),
        unitCost: String(result.unitCost),
        unitPrice: String(result.unitPrice),
        totalPrice: String(result.totalPrice),
      })),
    );
  }
  console.log(`✓ Simulação: ${DEMO_CUSTOMERS.length} clientes e ${DEMO_QUOTES.length} orçamentos`);
}

const DEMO_SUPPLIERS = [
  { name: "Acrílicos Paulista", contactName: "Renata", phone: "(11) 3333-1010", city: "São Paulo", supplies: "acrílico em chapa", leadTimeDays: 2, categories: ["Acrílico"] },
  { name: "Chapas & ACM Center", contactName: "Marcos", phone: "(11) 3333-2020", city: "Guarulhos", supplies: "ACM, PVC, MDF, fitas de lateral, vinil", leadTimeDays: 3, categories: ["Chapas", "Letra caixa", "Vinil e adesivos"] },
  { name: "LED Brasil Distribuidora", contactName: "Paulo", phone: "(11) 3333-3030", city: "São Paulo", supplies: "LED, neon, fontes, cabos", leadTimeDays: 4, categories: ["LED", "Neon LED", "Fontes", "Elétrica"] },
  { name: "Casa das Tintas e Colas", contactName: "Sílvia", phone: "(11) 3333-4040", city: "Osasco", supplies: "tintas, colas, ferragens", leadTimeDays: 1, categories: ["Tintas", "Colas e químicos", "Ferragens", "Embalagem"] },
  { name: "Filamentos 3D Express", contactName: "Diego", phone: "(11) 3333-5050", city: "Campinas", supplies: "filamento PETG, bicos", leadTimeDays: 5, categories: ["Impressão 3D"] },
];

/** Fornecedores, compras, ordens de produção e movimentos de estoque de exemplo (etapa 2). */
export async function seedOperations() {
  const [cfg] = await db.select({ demoCleared: settings.demoCleared }).from(settings);
  if (cfg?.demoCleared) return;
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.suppliers);
  if (count > 0) return;
  const [admin] = await db.select().from(users).limit(1);
  const uid = admin?.id ?? null;
  const sups = await db
    .insert(schema.suppliers)
    .values(DEMO_SUPPLIERS.map(({ categories: _c, ...s }) => s))
    .returning({ id: schema.suppliers.id });
  for (const [i, s] of DEMO_SUPPLIERS.entries())
    await db.update(materials).set({ supplierId: sups[i].id }).where(inArray(materials.category, s.categories));

  const bySku = new Map((await db.select().from(materials)).map((m) => [m.sku, m]));
  const days = (n: number) => new Date(Date.now() - n * 86400000);

  // Compras: uma recebida, uma a caminho e um rascunho
  const plans = [
    { sup: 0, status: "RECEBIDO", ago: 12, items: [["ACR-BL-3", 6, 205], ["ACR-CR-3", 4, 195]] },
    { sup: 2, status: "ENVIADO", ago: 2, items: [["MOD-LED-3", 300, 2.4], ["FONTE-12-10", 4, 72]] },
    { sup: 4, status: "RASCUNHO", ago: 0, items: [["PETG-BR", 3, 105], ["PETG-PT", 2, 105]] },
  ] as const;
  for (const p of plans) {
    await db.transaction(async (tx) => {
      const number = await nextNumber(tx, "purchase_orders", 100);
      const [po] = await tx
        .insert(schema.purchaseOrders)
        .values({ number, supplierId: sups[p.sup].id, status: p.status === "RECEBIDO" ? "ENVIADO" : p.status, createdById: uid, createdAt: days(p.ago), expectedDate: days(p.ago - DEMO_SUPPLIERS[p.sup].leadTimeDays).toISOString().slice(0, 10), sentAt: p.status === "RASCUNHO" ? null : days(p.ago) })
        .returning({ id: schema.purchaseOrders.id });
      const rows = await tx
        .insert(schema.purchaseOrderItems)
        .values(p.items.flatMap(([sku, q, c]) => { const m = bySku.get(sku); return m ? [{ purchaseOrderId: po.id, materialId: m.id, quantity: String(q), unitCost: String(c) }] : []; }))
        .returning();
      await tx.update(schema.purchaseOrders).set({ total: String(await purchaseTotal(tx, po.id)) }).where(eq(schema.purchaseOrders.id, po.id));
      if (p.status === "RECEBIDO") await receivePurchase(tx, po.id, rows.map((r) => ({ itemId: r.id, quantity: Number(r.quantity) })), uid);
    });
  }

  // Produção: cada orçamento aprovado vira ordem, em etapas diferentes
  const approved = await db.select({ id: quotes.id }).from(quotes).where(eq(quotes.status, "APROVADO")).orderBy(quotes.number);
  const stages = ["PRODUCAO", "AGUARDANDO", "ACABAMENTO", "PRONTO", "ENTREGUE"] as const;
  for (const [i, q] of approved.entries()) {
    await db.transaction(async (tx) => {
      const id = await createProductionOrderFromQuote(tx, q.id);
      const status = stages[i % stages.length];
      if (status !== "AGUARDANDO") await issueMaterials(tx, id, uid);
      await tx
        .update(schema.productionOrders)
        .set({
          status,
          startedAt: status === "AGUARDANDO" ? null : days(3),
          finishedAt: ["PRONTO", "ENTREGUE"].includes(status) ? days(1) : null,
          deliveredAt: status === "ENTREGUE" ? days(0) : null,
          // uma delas atrasada, para ver o alerta
          dueDate: i === 0 ? days(1).toISOString().slice(0, 10) : undefined,
          priority: i === 0 ? 1 : 0,
        })
        .where(eq(schema.productionOrders.id, id));
    });
  }

  const acr = bySku.get("ACR-BL-3");
  if (acr) await db.transaction((tx) => moveStock(tx, { materialId: acr.id, kind: "SAIDA", quantity: -0.3, note: "Chapa trincou no corte", userId: uid }));
  console.log(`✓ Simulação da etapa 2: ${DEMO_SUPPLIERS.length} fornecedores, ${plans.length} compras, ${approved.length} ordens de produção`);
}

const DEMO_EMPLOYEES = [
  { name: "Carlos Mendes", role: "Operador de laser", monthlyPay: "2600", chargesPercent: "70" },
  { name: "Juliana Prado", role: "Montadora e elétrica", monthlyPay: "2400", chargesPercent: "70" },
  { name: "Rafael Souza", role: "Instalador", monthlyPay: "2800", chargesPercent: "70" },
  { name: "Marcos Lima", role: "Instalador (freelancer)", monthlyPay: "1800", chargesPercent: "0", hoursPerMonth: "100" },
];

/** Etapa 3: equipe, horas, financeiro (recebimentos, despesas fixas, compras) e agenda de entregas. */
export async function seedStage3() {
  const [cfg] = await db.select({ demoCleared: settings.demoCleared }).from(settings);
  if (cfg?.demoCleared) return;
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.employees);
  if (count > 0) return;
  const [{ quotesN }] = await db.select({ quotesN: sql<number>`count(*)::int` }).from(quotes);
  if (!quotesN) return;
  const [admin] = await db.select().from(users).limit(1);
  const uid = admin?.id ?? null;
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const day = (n: number) => { const d = new Date(); d.setUTCHours(12, 0, 0, 0); d.setUTCDate(d.getUTCDate() + n); return d; };

  await db.update(settings).set({ companyAddress: "Rua das Indústrias, 120, Campinas - SP", companyZip: "13050-000" }).where(and(eq(settings.id, 1), sql`${settings.companyAddress} is null`));
  // CEP para os clientes de exemplo (o 1º fica sem, para mostrar o aviso de dados fiscais)
  const custs = await db.select().from(customers).orderBy(customers.id);
  for (const [i, c] of custs.entries()) if (i > 0 && !c.zipCode) await db.update(customers).set({ zipCode: `130${String(10 + i).padStart(2, "0")}-000` }).where(eq(customers.id, c.id));

  const emps = await db.insert(schema.employees).values(DEMO_EMPLOYEES.map((e) => ({ ...e, hireDate: "2025-03-01" }))).returning();
  const accounts = await db.select().from(schema.financialAccounts).orderBy(schema.financialAccounts.id);
  const [caixa, banco] = accounts;
  if (banco) await db.update(schema.financialAccounts).set({ openingBalance: "18000" }).where(eq(schema.financialAccounts.id, banco.id));
  if (caixa) await db.update(schema.financialAccounts).set({ openingBalance: "1500" }).where(eq(schema.financialAccounts.id, caixa.id));

  await db.transaction(async (tx) => {
    // Orçamentos aprovados → recebimentos; compras enviadas/recebidas → contas a pagar
    const approved = await tx.select().from(quotes).where(eq(quotes.status, "APROVADO"));
    for (const q of approved) await createQuoteReceivables(tx, q.id, uid);
    const pos = await tx.select({ id: schema.purchaseOrders.id }).from(schema.purchaseOrders);
    for (const p of pos) await syncPurchasePayable(tx, p.id, uid);

    // A entrada da maioria já foi paga (uma fica vencida, para cobrar)
    const entries = await tx.select().from(schema.financialEntries).where(eq(schema.financialEntries.installment, 1)).orderBy(schema.financialEntries.id);
    const firstRecv = entries.filter((e) => e.type === "RECEBER");
    for (const [i, e] of firstRecv.entries()) {
      if (i === 0) { await tx.update(schema.financialEntries).set({ dueDate: iso(day(-6)) }).where(eq(schema.financialEntries.id, e.id)); continue; }
      if (banco) await registerPayment(tx, e.id, { accountId: banco.id, amount: Number(e.amount), date: iso(day(-2 - i)), method: "PIX", userId: uid });
    }
    const recvPO = entries.find((e) => e.type === "PAGAR" && e.purchaseOrderId);
    if (recvPO && banco) await registerPayment(tx, recvPO.id, { accountId: banco.id, amount: Number(recvPO.amount), date: iso(day(-3)), method: "BOLETO", userId: uid });

    // Despesas fixas: mês passado pagas, este mês e o próximo em aberto
    const fixed = [["Aluguel do galpão", "Aluguel", 3200, 10], ["Energia elétrica", "Energia e água", 890, 15], ["Internet e telefone", "Internet e telefone", 220, 20], ["Simples Nacional (DAS)", "Impostos", 1450, 20]] as const;
    for (const [desc, cat, amount, dd] of fixed) {
      for (const offset of [-1, 0, 1]) {
        const d = day(0); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + offset); d.setUTCDate(dd);
        const [row] = await tx.insert(schema.financialEntries).values({ type: "PAGAR", description: desc, category: cat, amount: String(amount), dueDate: iso(d), createdById: uid }).returning();
        if (offset < 0 && banco) await registerPayment(tx, row.id, { accountId: banco.id, amount, date: iso(d), method: "BOLETO", userId: uid });
      }
    }
    // Folha do mês passado paga
    for (const e of emps) {
      const d = day(0); d.setUTCDate(5);
      const [row] = await tx.insert(schema.financialEntries).values({ type: "PAGAR", description: `Folha do mês anterior: ${e.name}`, category: "Salários", amount: e.monthlyPay, dueDate: iso(d), employeeId: e.id, createdById: uid }).returning();
      if (banco) await registerPayment(tx, row.id, { accountId: banco.id, amount: Number(e.monthlyPay), date: iso(d), method: "PIX", userId: uid });
    }
    // Venda avulsa recebida no caixa
    const [avulsa] = await tx.insert(schema.financialEntries).values({ type: "RECEBER", description: "Placa de porta avulsa (balcão)", category: "Vendas", amount: "180", dueDate: iso(day(-1)), customerId: custs[0]?.id, createdById: uid }).returning();
    if (caixa) await registerPayment(tx, avulsa.id, { accountId: caixa.id, amount: 180, date: iso(day(-1)), method: "DINHEIRO", userId: uid });

    // Horas apontadas nas ordens já iniciadas
    const ops = await tx.select().from(schema.productionOrders).orderBy(schema.productionOrders.id);
    const acts = [["Corte a laser", 0], ["Montagem", 1], ["Elétrica e LED", 1], ["Pintura e acabamento", 1]] as const;
    for (const [i, op] of ops.entries()) {
      if (op.status === "AGUARDANDO" || op.status === "CANCELADO") continue;
      for (const [j, [activity, who]] of acts.entries()) {
        if (op.status === "PRODUCAO" && j > 1) break;
        await tx.insert(schema.timeEntries).values({ employeeId: emps[who].id, productionOrderId: op.id, date: iso(day(-3 + Math.min(j, 2))), minutes: 60 + ((i * 37 + j * 53) % 150), activity });
      }
    }

    // Agenda: entrega concluída, instalação marcada para as prontas
    const custById = new Map(custs.map((c) => [c.id, c]));
    const addr = (id: number) => { const c = custById.get(id); return c ? [c.address, c.city, c.state].filter(Boolean).join(", ") || "Endereço a confirmar" : null; };
    for (const op of ops) {
      if (op.status === "ENTREGUE") {
        const [d] = await tx.insert(schema.deliveries).values({ kind: "ENTREGA", status: "CONCLUIDA", productionOrderId: op.id, customerId: op.customerId, date: iso(day(0)), time: "09:00", address: addr(op.customerId), vehicle: "Fiorino", team: [emps[2].id], receivedBy: "Recepção", completedAt: new Date() }).returning();
        await tx.insert(schema.timeEntries).values({ employeeId: emps[2].id, deliveryId: d.id, productionOrderId: op.id, date: iso(day(0)), minutes: 90, activity: "Entrega" });
      }
      if (op.status === "PRONTO") {
        await tx.insert(schema.deliveries).values({ kind: "INSTALACAO", productionOrderId: op.id, customerId: op.customerId, date: iso(day(1)), time: "08:30", address: addr(op.customerId), vehicle: "Fiorino", team: [emps[2].id, emps[3].id], notes: "Levar escada de 6 m e furadeira de impacto" });
      }
      if (op.status === "PRODUCAO" || op.status === "ACABAMENTO") {
        await tx.insert(schema.deliveries).values({ kind: "INSTALACAO", productionOrderId: op.id, customerId: op.customerId, date: iso(day(3)), time: "09:00", address: addr(op.customerId), vehicle: "Fiorino", team: [emps[2].id, emps[3].id], notes: "Confirmar com o cliente 1 dia antes" });
      }
    }
    if (custs[1]) await tx.insert(schema.deliveries).values({ kind: "VISITA", customerId: custs[1].id, date: iso(day(1)), time: "14:00", address: addr(custs[1].id), team: [emps[2].id], notes: "Medir fachada para letra caixa" });
  });
  console.log(`✓ Simulação da etapa 3: ${emps.length} funcionários, financeiro, horas e agenda`);
}

/** Etapa 4: parceiros de demonstração e um orçamento indicado. */
export async function seedStage4() {
  const [cfg] = await db.select({ demoCleared: settings.demoCleared }).from(settings);
  if (cfg?.demoCleared) return;
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.partners);
  if (count > 0) return;
  const [{ quotesN }] = await db.select({ quotesN: sql<number>`count(*)::int` }).from(quotes);
  if (!quotesN) return;
  const [ana] = await db
    .insert(schema.partners)
    .values([
      { name: "Ana Paula Eventos", kind: "Cerimonialista", phone: "(19) 99777-1010", email: "ana@exemplo.com", pixKey: "ana@exemplo.com", commissionPercent: "10" },
      { name: "Studio Arq Linha", kind: "Arquiteto(a)", phone: "(19) 99777-2020", commissionPercent: "8" },
    ])
    .returning({ id: schema.partners.id });
  // o primeiro rascunho passa a ser indicação da cerimonialista
  const [draft] = await db.select({ id: quotes.id }).from(quotes).where(eq(quotes.status, "RASCUNHO")).limit(1);
  if (draft) await db.update(quotes).set({ partnerId: ana.id, partnerCommissionPercent: "10" }).where(eq(quotes.id, draft.id));
  await db.update(settings).set({ companyPixKey: "financeiro@prismatic.local" }).where(and(eq(settings.id, 1), sql`${settings.companyPixKey} is null`));
  console.log("✓ Simulação da etapa 4: 2 parceiros");
}

/** Site: trabalhos de exemplo (marcados como exemplo, sem foto) e dois pedidos recebidos. */
export async function seedSite() {
  const [cfg] = await db.select({ demoCleared: settings.demoCleared }).from(settings);
  if (cfg?.demoCleared) return;
  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.portfolioItems);
  if (count > 0) return;
  const year = new Date().getFullYear();
  await db.insert(schema.portfolioItems).values([
    { slug: "exemplo-neon-cafeteria", title: "Neon Bom Dia · Cafeteria", category: "NEON", accent: "#ff3d9a", featured: true, position: 1, demo: true, year, location: "Campinas - SP",
      summary: "Neon cursivo rosa sobre acrílico cristal para a parede principal do salão.", description: "Trabalho de exemplo. Troque por um trabalho real em Sistema > Site > Portfólio." },
    { slug: "exemplo-letra-caixa-aurora", title: "Aurora · Letra caixa backlight", category: "LETRA_CAIXA", accent: "#ffb020", featured: true, position: 2, demo: true, year, location: "Valinhos - SP",
      summary: "Letras em PETG impresso em 3D com backlight âmbar, instaladas a 5 m de altura.", description: "Trabalho de exemplo. Troque por um trabalho real em Sistema > Site > Portfólio." },
    { slug: "exemplo-display-acrilico", title: "Display Lumen · Acrílico", category: "ACRILICO", accent: "#38d9ff", featured: true, position: 3, demo: true, year,
      summary: "Expositor em camadas de acrílico cristal e azul, cortado e gravado a laser.", description: "Trabalho de exemplo." },
    { slug: "exemplo-sinalizacao-clinica", title: "Clínica Vida · Sinalização", category: "SINALIZACAO", accent: "#7cff6b", featured: true, position: 4, demo: true, year,
      summary: "Placas de porta e direcionais em acrílico com impressão UV.", description: "Trabalho de exemplo." },
    { slug: "exemplo-casamento-neon", title: "Julia & Pedro · Casamento", category: "EVENTOS", accent: "#ffd9a0", featured: true, position: 5, demo: true, year,
      summary: "Neon com os nomes dos noivos, locado para a cerimônia e a festa.", description: "Trabalho de exemplo." },
    { slug: "exemplo-fachada-mercado", title: "Empório Norte · Fachada", category: "FACHADA", accent: "#9b6bff", featured: true, position: 6, demo: true, year,
      summary: "Fachada em ACM com letra caixa iluminada e adesivação das vitrines.", description: "Trabalho de exemplo." },
  ]);
  const [lead] = await db
    .insert(schema.siteLeads)
    .values([
      { service: "NEON", name: "Marina Souza", company: "Café Aurora", phone: "(19) 99888-1234", email: "marina@exemplo.com", city: "Campinas - SP", source: "neon",
        details: [{ label: "Frase ou desenho", value: "Bom dia, flor" }, { label: "Largura aproximada", value: "90 cm" }, { label: "Cor do neon", value: "Rosa" }, { label: "Onde vai ficar", value: "Parede interna" }],
        description: "Montei no simulador do site com a letra \"Cursiva\".", deadline: "Até 30 dias", budget: "R$ 500 a 2 mil" },
      { service: "LETRA_CAIXA", name: "Ricardo Lima", company: "Lima Odontologia", phone: "(19) 99777-4321", city: "Valinhos - SP", status: "EM_CONTATO",
        details: [{ label: "Texto ou nome da marca", value: "LIMA ODONTO" }, { label: "Altura das letras", value: "35 cm" }, { label: "Iluminação", value: "Backlight (luz por trás)" }, { label: "Instalação", value: "De 3 a 6 m" }],
        description: "Fachada nova, quero algo elegante.", deadline: "Até 15 dias", budget: "R$ 2 a 5 mil" },
    ])
    .returning({ id: schema.siteLeads.id });
  console.log(`✓ Simulação do site: 6 trabalhos de exemplo e 2 pedidos (#${lead.id}…)`);
}

async function main() {
  await ensureBase();
  await ensureCatalog();
  if (!process.argv.includes("--sem-demo")) {
    await seedDemo();
    await seedOperations();
    await seedStage3();
    await seedStage4();
    await seedSite();
  }
  process.exit(0);
}

if (process.argv[1]?.endsWith("seed.ts")) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
