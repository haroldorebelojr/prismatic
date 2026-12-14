import {
  pgTable,
  pgEnum,
  serial,
  integer,
  text,
  varchar,
  numeric,
  boolean,
  timestamp,
  jsonb,
  date,
} from "drizzle-orm/pg-core";
import type { InstallConfig, LetterConfig } from "../lib/calc-config";
import type { ItemCalc } from "../lib/item-calc";

/** Valores monetários e quantidades usam numeric; o driver devolve string. */
const money = (name: string) => numeric(name, { precision: 14, scale: 2 });
const qty = (name: string) => numeric(name, { precision: 14, scale: 4 });

export const userRole = pgEnum("user_role", ["ADMIN", "VENDAS", "PRODUCAO"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRole("role").notNull().default("VENDAS"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Parâmetros gerais de custo e preço (linha única, id = 1). */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  companyName: varchar("company_name", { length: 160 }).notNull().default("Minha Empresa"),
  companyDocument: varchar("company_document", { length: 30 }),
  companyPhone: varchar("company_phone", { length: 40 }),
  companyEmail: varchar("company_email", { length: 160 }),
  companyAddress: text("company_address"),
  machineHourCost: money("machine_hour_cost").notNull().default("60"),
  laborHourCost: money("labor_hour_cost").notNull().default("35"),
  wastePercent: qty("waste_percent").notNull().default("10"),
  marginPercent: qty("margin_percent").notNull().default("35"),
  taxPercent: qty("tax_percent").notNull().default("6"),
  commissionPercent: qty("commission_percent").notNull().default("0"),
  quoteValidityDays: integer("quote_validity_days").notNull().default(15),
  quoteTerms: text("quote_terms"),
  /** true depois de "zerar dados": impede recriar a simulação. */
  demoCleared: boolean("demo_cleared").notNull().default(false),
  /** versão do catálogo inicial já aplicada (novos insumos entram uma vez só) */
  catalogVersion: integer("catalog_version").notNull().default(1),
  /** Como o custo do insumo muda ao receber uma compra: MEDIO (média ponderada), ULTIMO (último preço) ou NAO. */
  costUpdateMode: varchar("cost_update_mode", { length: 10 }).notNull().default("MEDIO"),
  /** Parâmetros da calculadora de letra caixa (ver src/lib/calc-config.ts). */
  letterConfig: jsonb("letter_config").$type<Partial<LetterConfig>>(),
  /** Parâmetros da calculadora de instalação. */
  installConfig: jsonb("install_config").$type<Partial<InstallConfig>>(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  document: varchar("document", { length: 30 }),
  contactName: varchar("contact_name", { length: 120 }),
  email: varchar("email", { length: 160 }),
  phone: varchar("phone", { length: 40 }),
  address: text("address"),
  city: varchar("city", { length: 80 }),
  state: varchar("state", { length: 2 }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const materialUnit = pgEnum("material_unit", ["M2", "M", "UN", "KG", "L"]);

/** Insumos: chapas, mangueiras de neon, fontes, adesivos, ferragens... */
export const materials = pgTable("materials", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  category: varchar("category", { length: 60 }).notNull(),
  unit: materialUnit("unit").notNull(),
  unitCost: money("unit_cost").notNull(),
  sku: varchar("sku", { length: 60 }),
  // Usados a partir da etapa 2 (estoque)
  stockQty: qty("stock_qty").notNull().default("0"),
  minStockQty: qty("min_stock_qty").notNull().default("0"),
  active: boolean("active").notNull().default(true),
  notes: text("notes"),
  /** Em que partes da letra caixa o insumo pode entrar (frente, fundo, lateral, LED...). */
  letterParts: jsonb("letter_parts").$type<string[]>().notNull().default([]),
  /** Fornecedor preferido, usado na sugestão de compra. */
  supplierId: integer("supplier_id").references(() => suppliers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const productType = pgEnum("product_type", [
  "CORTE_LASER",
  "NEON_LED",
  "LETRA_CAIXA",
  "PLACA",
  "ADESIVO",
  "INSTALACAO",
  "OUTRO",
]);

/**
 * Modelo de produto: guarda como calcular o consumo de insumos e o tempo.
 * materials: [{ materialId, basis: "AREA"|"LINEAR"|"UNIT", factor }]
 */
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  type: productType("type").notNull(),
  description: text("description"),
  materials: jsonb("materials").$type<ProductMaterial[]>().notNull().default([]),
  machineMinutesFixed: qty("machine_minutes_fixed").notNull().default("0"),
  machineMinutesPerM2: qty("machine_minutes_per_m2").notNull().default("0"),
  machineMinutesPerM: qty("machine_minutes_per_m").notNull().default("0"),
  laborMinutesFixed: qty("labor_minutes_fixed").notNull().default("0"),
  laborMinutesPerM2: qty("labor_minutes_per_m2").notNull().default("0"),
  laborMinutesPerM: qty("labor_minutes_per_m").notNull().default("0"),
  marginPercent: qty("margin_percent"), // vazio = usa o padrão das configurações
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ProductMaterial = {
  materialId: number;
  basis: "AREA" | "LINEAR" | "UNIT";
  factor: number;
};

export const quoteStatus = pgEnum("quote_status", [
  "RASCUNHO",
  "ENVIADO",
  "APROVADO",
  "RECUSADO",
  "CANCELADO",
]);

export const quotes = pgTable("quotes", {
  id: serial("id").primaryKey(),
  number: integer("number").notNull().unique(),
  customerId: integer("customer_id")
    .notNull()
    .references(() => customers.id),
  status: quoteStatus("status").notNull().default("RASCUNHO"),
  title: varchar("title", { length: 200 }),
  validUntil: date("valid_until"),
  deliveryDays: integer("delivery_days"),
  notes: text("notes"),
  discount: money("discount").notNull().default("0"),
  subtotal: money("subtotal").notNull().default("0"),
  total: money("total").notNull().default("0"),
  totalCost: money("total_cost").notNull().default("0"),
  createdById: integer("created_by_id").references(() => users.id),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const quoteItems = pgTable("quote_items", {
  id: serial("id").primaryKey(),
  quoteId: integer("quote_id")
    .notNull()
    .references(() => quotes.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
  productId: integer("product_id").references(() => products.id),
  type: productType("type").notNull(),
  description: text("description").notNull(),
  quantity: qty("quantity").notNull(),
  widthCm: qty("width_cm").notNull().default("0"),
  heightCm: qty("height_cm").notNull().default("0"),
  linearM: qty("linear_m").notNull().default("0"),
  machineMinutes: qty("machine_minutes").notNull().default("0"),
  laborMinutes: qty("labor_minutes").notNull().default("0"),
  extraCost: money("extra_cost").notNull().default("0"),
  passThroughCost: money("pass_through_cost").notNull().default("0"),
  passThroughMarginPercent: qty("pass_through_margin_percent").notNull().default("0"),
  marginPercent: qty("margin_percent").notNull(),
  /** Entradas da calculadora (letra caixa ou instalação), para reabrir e editar. */
  calc: jsonb("calc").$type<ItemCalc | null>(),
  /** Retrato dos insumos e custos no momento do orçamento. */
  materials: jsonb("materials").$type<QuoteItemMaterialSnapshot[]>().notNull().default([]),
  unitCost: money("unit_cost").notNull(),
  unitPrice: money("unit_price").notNull(),
  totalPrice: money("total_price").notNull(),
});

export type QuoteItemMaterialSnapshot = {
  materialId: number;
  name: string;
  unit: string;
  basis: "AREA" | "LINEAR" | "UNIT";
  factor: number;
  unitCost: number;
  consumption: number;
  cost: number;
};

/* ------------------------------------------------------------------ Etapa 2 */

export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  document: varchar("document", { length: 30 }),
  contactName: varchar("contact_name", { length: 120 }),
  phone: varchar("phone", { length: 40 }),
  email: varchar("email", { length: 160 }),
  city: varchar("city", { length: 80 }),
  /** o que costuma vender (texto livre: "acrílico, ACM") */
  supplies: varchar("supplies", { length: 200 }),
  leadTimeDays: integer("lead_time_days").notNull().default(3),
  notes: text("notes"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const purchaseStatus = pgEnum("purchase_status", ["RASCUNHO", "ENVIADO", "PARCIAL", "RECEBIDO", "CANCELADO"]);

export const purchaseOrders = pgTable("purchase_orders", {
  id: serial("id").primaryKey(),
  number: integer("number").notNull().unique(),
  supplierId: integer("supplier_id").notNull().references(() => suppliers.id),
  status: purchaseStatus("status").notNull().default("RASCUNHO"),
  expectedDate: date("expected_date"),
  freight: money("freight").notNull().default("0"),
  total: money("total").notNull().default("0"),
  notes: text("notes"),
  createdById: integer("created_by_id").references(() => users.id),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  receivedAt: timestamp("received_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const purchaseOrderItems = pgTable("purchase_order_items", {
  id: serial("id").primaryKey(),
  purchaseOrderId: integer("purchase_order_id").notNull().references(() => purchaseOrders.id, { onDelete: "cascade" }),
  materialId: integer("material_id").notNull().references(() => materials.id),
  quantity: qty("quantity").notNull(),
  unitCost: money("unit_cost").notNull(),
  receivedQty: qty("received_qty").notNull().default("0"),
});

export const productionStatus = pgEnum("production_status", [
  "AGUARDANDO",
  "PRODUCAO",
  "ACABAMENTO",
  "PRONTO",
  "INSTALACAO",
  "ENTREGUE",
  "CANCELADO",
]);

export const productionOrders = pgTable("production_orders", {
  id: serial("id").primaryKey(),
  number: integer("number").notNull().unique(),
  quoteId: integer("quote_id").references(() => quotes.id, { onDelete: "set null" }).unique(),
  customerId: integer("customer_id").notNull().references(() => customers.id),
  title: varchar("title", { length: 200 }),
  status: productionStatus("status").notNull().default("AGUARDANDO"),
  priority: integer("priority").notNull().default(0),
  dueDate: date("due_date"),
  /** true depois de dar baixa dos insumos no estoque */
  materialsIssued: boolean("materials_issued").notNull().default(false),
  notes: text("notes"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const productionOrderItems = pgTable("production_order_items", {
  id: serial("id").primaryKey(),
  productionOrderId: integer("production_order_id").notNull().references(() => productionOrders.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
  type: productType("type").notNull(),
  description: text("description").notNull(),
  quantity: qty("quantity").notNull(),
  /** medidas e dados para a oficina (largura, altura, letras, fabricação...) */
  specs: jsonb("specs").$type<{ label: string; value: string }[]>().notNull().default([]),
  machineMinutes: qty("machine_minutes").notNull().default("0"),
  laborMinutes: qty("labor_minutes").notNull().default("0"),
  /** insumos necessários para a quantidade toda */
  requirements: jsonb("requirements").$type<MaterialRequirement[]>().notNull().default([]),
  done: boolean("done").notNull().default(false),
});

export type MaterialRequirement = { materialId: number; name: string; unit: string; quantity: number };

export const movementKind = pgEnum("movement_kind", ["COMPRA", "PRODUCAO", "ESTORNO", "AJUSTE", "ENTRADA", "SAIDA", "SALDO_INICIAL"]);

/** Toda mudança de saldo passa por aqui: o histórico explica o saldo atual. */
export const stockMovements = pgTable("stock_movements", {
  id: serial("id").primaryKey(),
  materialId: integer("material_id").notNull().references(() => materials.id, { onDelete: "cascade" }),
  kind: movementKind("kind").notNull(),
  /** positivo = entrou, negativo = saiu */
  quantity: qty("quantity").notNull(),
  unitCost: money("unit_cost"),
  balanceAfter: qty("balance_after").notNull(),
  note: text("note"),
  purchaseOrderId: integer("purchase_order_id").references(() => purchaseOrders.id, { onDelete: "set null" }),
  productionOrderId: integer("production_order_id").references(() => productionOrders.id, { onDelete: "set null" }),
  userId: integer("user_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
