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
import type { SiteConfig } from "../lib/site";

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
  /** Menu lateral do usuário: ordem e itens escondidos (hrefs). */
  navOrder: jsonb("nav_order").$type<string[]>(),
  navHidden: jsonb("nav_hidden").$type<string[]>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Parâmetros gerais de custo e preço (linha única, id = 1). */
export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  companyName: varchar("company_name", { length: 160 }).notNull().default("Minha Empresa"),
  companyDocument: varchar("company_document", { length: 30 }),
  companyPhone: varchar("company_phone", { length: 40 }),
  companyEmail: varchar("company_email", { length: 160 }),
  /** Chave PIX da empresa (vai nas mensagens de cobrança). */
  companyPixKey: varchar("company_pix_key", { length: 120 }),
  companyAddress: text("company_address"),
  companyZip: varchar("company_zip", { length: 9 }),
  companyStateRegistration: varchar("company_state_registration", { length: 20 }),
  companyMunicipalRegistration: varchar("company_municipal_registration", { length: 20 }),
  /** SIMPLES | PRESUMIDO | REAL | MEI */
  taxRegime: varchar("tax_regime", { length: 12 }).notNull().default("SIMPLES"),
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
  /** % recebido na aprovação do orçamento; o resto vence na entrega. */
  downPaymentPercent: qty("down_payment_percent").notNull().default("50"),
  /** Desconto máximo que o operador de orçamento pode dar (% do subtotal). */
  operatorMaxDiscountPercent: qty("operator_max_discount_percent").notNull().default("5"),
  /** IA: modelo usado pelos agentes e limite de gasto no mês (US$) */
  aiModel: varchar("ai_model", { length: 40 }).notNull().default("claude-opus-5-5"),
  aiMonthlyLimitUsd: money("ai_monthly_limit_usd").notNull().default("30"),
  /** modelo do e-mail de envio do orçamento ({cliente}, {numero}, {titulo}, {total}, {validade}, {link}, {empresa}) */
  quoteEmailSubject: varchar("quote_email_subject", { length: 200 }).notNull().default("Orçamento {numero} - {empresa}"),
  quoteEmailBody: text("quote_email_body").notNull().default("Olá, {cliente}!\n\nSegue o orçamento {numero} ({titulo}), no valor de {total}, válido até {validade}.\n\nVeja os detalhes e aprove por este link:\n{link}\n\nQualquer dúvida, estamos à disposição.\n\n{empresa}"),
  /** Como o custo do insumo muda ao receber uma compra: MEDIO (média ponderada), ULTIMO (último preço) ou NAO. */
  costUpdateMode: varchar("cost_update_mode", { length: 10 }).notNull().default("MEDIO"),
  /** Parâmetros da calculadora de letra caixa (ver src/lib/calc-config.ts). */
  letterConfig: jsonb("letter_config").$type<Partial<LetterConfig>>(),
  /** Parâmetros da calculadora de instalação. */
  installConfig: jsonb("install_config").$type<Partial<InstallConfig>>(),
  /** Textos e contatos do site institucional (ver src/lib/site.ts). */
  siteConfig: jsonb("site_config").$type<Partial<SiteConfig>>(),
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
  zipCode: varchar("zip_code", { length: 9 }),
  /** inscrição estadual (vazio = não contribuinte / isento) */
  stateRegistration: varchar("state_registration", { length: 20 }),
  municipalRegistration: varchar("municipal_registration", { length: 20 }),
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
  "LOCACAO",
  "TERCEIRIZADO",
  "CORTE_TERCEIROS",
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
  /** fiscal: NCM para mercadoria (NF-e), código de serviço LC 116 para serviço (NFS-e) */
  ncm: varchar("ncm", { length: 10 }),
  cfop: varchar("cfop", { length: 4 }),
  serviceCode: varchar("service_code", { length: 10 }),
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

/** Parceiros que indicam clientes (cerimonialistas, arquitetos, decoradores...) e recebem comissão. */
export const partners = pgTable("partners", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  kind: varchar("kind", { length: 60 }),
  document: varchar("document", { length: 30 }),
  phone: varchar("phone", { length: 40 }),
  email: varchar("email", { length: 160 }),
  pixKey: varchar("pix_key", { length: 120 }),
  commissionPercent: qty("commission_percent").notNull().default("10"),
  active: boolean("active").notNull().default(true),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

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
  /** parceiro que indicou e % de comissão dele neste orçamento (entra no preço) */
  partnerId: integer("partner_id").references(() => partners.id, { onDelete: "set null" }),
  partnerCommissionPercent: qty("partner_commission_percent").notNull().default("0"),
  /** anotações internas (não saem na impressão nem no e-mail) */
  internalNotes: text("internal_notes"),
  /** link público para o cliente ver o orçamento */
  publicToken: varchar("public_token", { length: 40 }).unique(),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Desenhos, plantas, fotos e PDFs do cliente, ligados ao orçamento (e à OP que nasce dele). */
export const quoteAttachments = pgTable("quote_attachments", {
  id: serial("id").primaryKey(),
  quoteId: integer("quote_id").notNull().references(() => quotes.id, { onDelete: "cascade" }),
  fileName: varchar("file_name", { length: 200 }).notNull(),
  storedName: varchar("stored_name", { length: 80 }).notNull(),
  mime: varchar("mime", { length: 100 }).notNull(),
  size: integer("size").notNull(),
  note: varchar("note", { length: 200 }),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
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

/* ------------------------------------------------------------------ Etapa 3 */

export const accountKind = pgEnum("account_kind", ["CAIXA", "BANCO", "CARTAO"]);

/** Onde o dinheiro está: caixa da loja, conta no banco, maquininha. */
export const financialAccounts = pgTable("financial_accounts", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  kind: accountKind("kind").notNull().default("BANCO"),
  openingBalance: money("opening_balance").notNull().default("0"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const entryType = pgEnum("entry_type", ["RECEBER", "PAGAR"]);
export const entryStatus = pgEnum("entry_status", ["ABERTO", "PARCIAL", "PAGO", "CANCELADO"]);

/** Conta a receber ou a pagar (um título, uma parcela). */
export const financialEntries = pgTable("financial_entries", {
  id: serial("id").primaryKey(),
  type: entryType("type").notNull(),
  status: entryStatus("status").notNull().default("ABERTO"),
  description: varchar("description", { length: 200 }).notNull(),
  category: varchar("category", { length: 60 }).notNull(),
  amount: money("amount").notNull(),
  paidAmount: money("paid_amount").notNull().default("0"),
  dueDate: date("due_date").notNull(),
  paidAt: date("paid_at"),
  installment: integer("installment").notNull().default(1),
  installments: integer("installments").notNull().default(1),
  customerId: integer("customer_id").references(() => customers.id, { onDelete: "set null" }),
  supplierId: integer("supplier_id").references(() => suppliers.id, { onDelete: "set null" }),
  employeeId: integer("employee_id").references(() => employees.id, { onDelete: "set null" }),
  quoteId: integer("quote_id").references(() => quotes.id, { onDelete: "set null" }),
  purchaseOrderId: integer("purchase_order_id").references(() => purchaseOrders.id, { onDelete: "set null" }),
  /** comissão de parceiro: de quem é e qual recebimento do cliente a gerou */
  partnerId: integer("partner_id").references(() => partners.id, { onDelete: "set null" }),
  sourcePaymentId: integer("source_payment_id"),
  notes: text("notes"),
  createdById: integer("created_by_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Cada pagamento ou recebimento (um título pode ser pago em partes). */
export const financialPayments = pgTable("financial_payments", {
  id: serial("id").primaryKey(),
  entryId: integer("entry_id").notNull().references(() => financialEntries.id, { onDelete: "cascade" }),
  accountId: integer("account_id").notNull().references(() => financialAccounts.id),
  date: date("date").notNull(),
  amount: money("amount").notNull(),
  method: varchar("method", { length: 20 }).notNull().default("PIX"),
  userId: integer("user_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const employees = pgTable("employees", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  role: varchar("role", { length: 80 }),
  document: varchar("document", { length: 20 }),
  phone: varchar("phone", { length: 40 }),
  hireDate: date("hire_date"),
  /** salário ou valor mensal combinado */
  monthlyPay: money("monthly_pay").notNull().default("0"),
  /** encargos e benefícios sobre o salário (INSS, FGTS, férias, 13º, VT, VR) */
  chargesPercent: qty("charges_percent").notNull().default("70"),
  hoursPerMonth: qty("hours_per_month").notNull().default("220"),
  /** dia do mês em que o pagamento vence */
  payDay: integer("pay_day").notNull().default(5),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  active: boolean("active").notNull().default(true),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const deliveryKind = pgEnum("delivery_kind", ["ENTREGA", "INSTALACAO", "RETIRADA", "VISITA"]);
export const deliveryStatus = pgEnum("delivery_status", ["AGENDADA", "EM_ROTA", "CONCLUIDA", "CANCELADA"]);

/** Agenda de entregas, instalações, retiradas e visitas técnicas. */
export const deliveries = pgTable("deliveries", {
  id: serial("id").primaryKey(),
  kind: deliveryKind("kind").notNull().default("ENTREGA"),
  status: deliveryStatus("status").notNull().default("AGENDADA"),
  productionOrderId: integer("production_order_id").references(() => productionOrders.id, { onDelete: "set null" }),
  customerId: integer("customer_id").notNull().references(() => customers.id),
  date: date("date").notNull(),
  time: varchar("time", { length: 5 }),
  address: text("address"),
  contact: varchar("contact", { length: 120 }),
  vehicle: varchar("vehicle", { length: 60 }),
  /** ids dos funcionários na equipe */
  team: jsonb("team").$type<number[]>().notNull().default([]),
  notes: text("notes"),
  receivedBy: varchar("received_by", { length: 120 }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Horas trabalhadas: por ordem de produção ou por serviço externo. */
export const timeEntries = pgTable("time_entries", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  productionOrderId: integer("production_order_id").references(() => productionOrders.id, { onDelete: "set null" }),
  deliveryId: integer("delivery_id").references(() => deliveries.id, { onDelete: "set null" }),
  date: date("date").notNull(),
  minutes: integer("minutes").notNull(),
  activity: varchar("activity", { length: 60 }).notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const agentKind = pgEnum("agent_kind", ["ASSISTENTE", "ORCAMENTO", "COMPRAS", "COBRANCA", "RESUMO"]);

/** Cada vez que um agente de IA roda: entrada, saída, ferramentas usadas e custo. */
export const agentRuns = pgTable("agent_runs", {
  id: serial("id").primaryKey(),
  agent: agentKind("agent").notNull(),
  status: varchar("status", { length: 12 }).notNull().default("OK"), // OK | ERRO | RECUSADO
  model: varchar("model", { length: 40 }).notNull(),
  input: text("input"),
  output: text("output"),
  /** resultado estruturado (rascunho de orçamento, mensagens, prioridades...) */
  result: jsonb("result").$type<unknown>(),
  toolCalls: jsonb("tool_calls").$type<{ name: string; input: unknown }[]>().notNull().default([]),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
  costUsd: numeric("cost_usd", { precision: 10, scale: 4 }).notNull().default("0"),
  conversationId: integer("conversation_id"),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Conversas com o assistente (histórico no formato da API). */
export const aiConversations = pgTable("ai_conversations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 160 }).notNull().default("Nova conversa"),
  messages: jsonb("messages").$type<unknown[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------------------------------------------------------------- site institucional */

/** Trabalhos do portfólio mostrados no site. */
export const portfolioItems = pgTable("portfolio_items", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  title: varchar("title", { length: 160 }).notNull(),
  /** NEON | LETRA_CAIXA | ACRILICO | SINALIZACAO | FACHADA | EVENTOS */
  category: varchar("category", { length: 20 }).notNull(),
  summary: varchar("summary", { length: 300 }),
  description: text("description"),
  client: varchar("client", { length: 120 }),
  location: varchar("location", { length: 120 }),
  year: integer("year"),
  /** cor de destaque (hex) usada na capa desenhada quando o trabalho ainda não tem foto */
  accent: varchar("accent", { length: 9 }).notNull().default("#ff3d9a"),
  featured: boolean("featured").notNull().default(false),
  published: boolean("published").notNull().default(true),
  position: integer("position").notNull().default(0),
  /** trabalho de exemplo (simulação): sai ao zerar os dados */
  demo: boolean("demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const portfolioImages = pgTable("portfolio_images", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").notNull().references(() => portfolioItems.id, { onDelete: "cascade" }),
  storedName: varchar("stored_name", { length: 80 }).notNull(),
  mime: varchar("mime", { length: 100 }).notNull(),
  size: integer("size").notNull(),
  alt: varchar("alt", { length: 200 }),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Pedidos de orçamento feitos pelo site. */
export const siteLeads = pgTable("site_leads", {
  id: serial("id").primaryKey(),
  /** NOVO | EM_CONTATO | ORCADO | ARQUIVADO */
  status: varchar("status", { length: 12 }).notNull().default("NOVO"),
  service: varchar("service", { length: 20 }).notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  company: varchar("company", { length: 160 }),
  email: varchar("email", { length: 160 }),
  phone: varchar("phone", { length: 40 }),
  city: varchar("city", { length: 120 }),
  /** respostas do passo a passo (rótulo → valor) */
  details: jsonb("details").$type<{ label: string; value: string }[]>().notNull().default([]),
  description: text("description"),
  deadline: varchar("deadline", { length: 40 }),
  budget: varchar("budget", { length: 40 }),
  /** de onde veio: site, neon (simulador), portfolio:slug */
  source: varchar("source", { length: 80 }),
  customerId: integer("customer_id").references(() => customers.id, { onDelete: "set null" }),
  quoteId: integer("quote_id").references(() => quotes.id, { onDelete: "set null" }),
  internalNotes: text("internal_notes"),
  ip: varchar("ip", { length: 64 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const siteLeadFiles = pgTable("site_lead_files", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").notNull().references(() => siteLeads.id, { onDelete: "cascade" }),
  fileName: varchar("file_name", { length: 200 }).notNull(),
  storedName: varchar("stored_name", { length: 80 }).notNull(),
  mime: varchar("mime", { length: 100 }).notNull(),
  size: integer("size").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
