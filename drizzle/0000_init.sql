CREATE TYPE "public"."material_unit" AS ENUM('M2', 'M', 'UN', 'KG', 'L');--> statement-breakpoint
CREATE TYPE "public"."product_type" AS ENUM('CORTE_LASER', 'NEON_LED', 'LETRA_CAIXA', 'PLACA', 'ADESIVO', 'OUTRO');--> statement-breakpoint
CREATE TYPE "public"."quote_status" AS ENUM('RASCUNHO', 'ENVIADO', 'APROVADO', 'RECUSADO', 'CANCELADO');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('ADMIN', 'VENDAS', 'PRODUCAO');--> statement-breakpoint
CREATE TABLE "customers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(160) NOT NULL,
	"document" varchar(30),
	"contact_name" varchar(120),
	"email" varchar(160),
	"phone" varchar(40),
	"address" text,
	"city" varchar(80),
	"state" varchar(2),
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "materials" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(160) NOT NULL,
	"category" varchar(60) NOT NULL,
	"unit" "material_unit" NOT NULL,
	"unit_cost" numeric(14, 2) NOT NULL,
	"sku" varchar(60),
	"stock_qty" numeric(14, 4) DEFAULT '0' NOT NULL,
	"min_stock_qty" numeric(14, 4) DEFAULT '0' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(160) NOT NULL,
	"type" "product_type" NOT NULL,
	"description" text,
	"materials" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"machine_minutes_fixed" numeric(14, 4) DEFAULT '0' NOT NULL,
	"machine_minutes_per_m2" numeric(14, 4) DEFAULT '0' NOT NULL,
	"machine_minutes_per_m" numeric(14, 4) DEFAULT '0' NOT NULL,
	"labor_minutes_fixed" numeric(14, 4) DEFAULT '0' NOT NULL,
	"labor_minutes_per_m2" numeric(14, 4) DEFAULT '0' NOT NULL,
	"labor_minutes_per_m" numeric(14, 4) DEFAULT '0' NOT NULL,
	"margin_percent" numeric(14, 4),
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quote_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"quote_id" integer NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"product_id" integer,
	"type" "product_type" NOT NULL,
	"description" text NOT NULL,
	"quantity" numeric(14, 4) NOT NULL,
	"width_cm" numeric(14, 4) DEFAULT '0' NOT NULL,
	"height_cm" numeric(14, 4) DEFAULT '0' NOT NULL,
	"linear_m" numeric(14, 4) DEFAULT '0' NOT NULL,
	"machine_minutes" numeric(14, 4) DEFAULT '0' NOT NULL,
	"labor_minutes" numeric(14, 4) DEFAULT '0' NOT NULL,
	"extra_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"margin_percent" numeric(14, 4) NOT NULL,
	"materials" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"unit_cost" numeric(14, 2) NOT NULL,
	"unit_price" numeric(14, 2) NOT NULL,
	"total_price" numeric(14, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quotes" (
	"id" serial PRIMARY KEY NOT NULL,
	"number" integer NOT NULL,
	"customer_id" integer NOT NULL,
	"status" "quote_status" DEFAULT 'RASCUNHO' NOT NULL,
	"title" varchar(200),
	"valid_until" date,
	"delivery_days" integer,
	"notes" text,
	"discount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"subtotal" numeric(14, 2) DEFAULT '0' NOT NULL,
	"total" numeric(14, 2) DEFAULT '0' NOT NULL,
	"total_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"created_by_id" integer,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quotes_number_unique" UNIQUE("number")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"company_name" varchar(160) DEFAULT 'Minha Empresa' NOT NULL,
	"company_document" varchar(30),
	"company_phone" varchar(40),
	"company_email" varchar(160),
	"company_address" text,
	"machine_hour_cost" numeric(14, 2) DEFAULT '60' NOT NULL,
	"labor_hour_cost" numeric(14, 2) DEFAULT '35' NOT NULL,
	"waste_percent" numeric(14, 4) DEFAULT '10' NOT NULL,
	"margin_percent" numeric(14, 4) DEFAULT '35' NOT NULL,
	"tax_percent" numeric(14, 4) DEFAULT '6' NOT NULL,
	"commission_percent" numeric(14, 4) DEFAULT '0' NOT NULL,
	"quote_validity_days" integer DEFAULT 15 NOT NULL,
	"quote_terms" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(120) NOT NULL,
	"email" varchar(160) NOT NULL,
	"password_hash" text NOT NULL,
	"role" "user_role" DEFAULT 'VENDAS' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "quote_items" ADD CONSTRAINT "quote_items_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_items" ADD CONSTRAINT "quote_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;