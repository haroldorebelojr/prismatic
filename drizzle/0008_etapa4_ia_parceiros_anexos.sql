CREATE TYPE "public"."agent_kind" AS ENUM('ASSISTENTE', 'ORCAMENTO', 'COMPRAS', 'COBRANCA', 'RESUMO');--> statement-breakpoint
ALTER TYPE "public"."product_type" ADD VALUE 'LOCACAO';--> statement-breakpoint
ALTER TYPE "public"."product_type" ADD VALUE 'TERCEIRIZADO';--> statement-breakpoint
ALTER TYPE "public"."product_type" ADD VALUE 'CORTE_TERCEIROS';--> statement-breakpoint
CREATE TABLE "agent_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"agent" "agent_kind" NOT NULL,
	"status" varchar(12) DEFAULT 'OK' NOT NULL,
	"model" varchar(40) NOT NULL,
	"input" text,
	"output" text,
	"result" jsonb,
	"tool_calls" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"cost_usd" numeric(10, 4) DEFAULT '0' NOT NULL,
	"conversation_id" integer,
	"user_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_conversations" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer,
	"title" varchar(160) DEFAULT 'Nova conversa' NOT NULL,
	"messages" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "partners" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(160) NOT NULL,
	"kind" varchar(60),
	"document" varchar(30),
	"phone" varchar(40),
	"email" varchar(160),
	"pix_key" varchar(120),
	"commission_percent" numeric(14, 4) DEFAULT '10' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quote_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"quote_id" integer NOT NULL,
	"file_name" varchar(200) NOT NULL,
	"stored_name" varchar(80) NOT NULL,
	"mime" varchar(100) NOT NULL,
	"size" integer NOT NULL,
	"note" varchar(200),
	"user_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "financial_entries" ADD COLUMN "partner_id" integer;--> statement-breakpoint
ALTER TABLE "financial_entries" ADD COLUMN "source_payment_id" integer;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "partner_id" integer;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "partner_commission_percent" numeric(14, 4) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "internal_notes" text;--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "public_token" varchar(40);--> statement-breakpoint
ALTER TABLE "quotes" ADD COLUMN "sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "ai_model" varchar(40) DEFAULT 'claude-opus-5-5' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "ai_monthly_limit_usd" numeric(14, 2) DEFAULT '30' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "quote_email_subject" varchar(200) DEFAULT 'Orçamento {numero} - {empresa}' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "quote_email_body" text DEFAULT 'Olá, {cliente}!

Segue o orçamento {numero} ({titulo}), no valor de {total}, válido até {validade}.

Veja os detalhes e aprove por este link:
{link}

Qualquer dúvida, estamos à disposição.

{empresa}' NOT NULL;--> statement-breakpoint
ALTER TABLE "agent_runs" ADD CONSTRAINT "agent_runs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_attachments" ADD CONSTRAINT "quote_attachments_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_attachments" ADD CONSTRAINT "quote_attachments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_entries" ADD CONSTRAINT "financial_entries_partner_id_partners_id_fk" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_partner_id_partners_id_fk" FOREIGN KEY ("partner_id") REFERENCES "public"."partners"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_public_token_unique" UNIQUE("public_token");