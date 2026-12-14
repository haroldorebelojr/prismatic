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
