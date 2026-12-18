CREATE TABLE "portfolio_images" (
	"id" serial PRIMARY KEY NOT NULL,
	"item_id" integer NOT NULL,
	"stored_name" varchar(80) NOT NULL,
	"mime" varchar(100) NOT NULL,
	"size" integer NOT NULL,
	"alt" varchar(200),
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolio_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(120) NOT NULL,
	"title" varchar(160) NOT NULL,
	"category" varchar(20) NOT NULL,
	"summary" varchar(300),
	"description" text,
	"client" varchar(120),
	"location" varchar(120),
	"year" integer,
	"accent" varchar(9) DEFAULT '#ff3d9a' NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"published" boolean DEFAULT true NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "portfolio_items_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "site_lead_files" (
	"id" serial PRIMARY KEY NOT NULL,
	"lead_id" integer NOT NULL,
	"file_name" varchar(200) NOT NULL,
	"stored_name" varchar(80) NOT NULL,
	"mime" varchar(100) NOT NULL,
	"size" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"status" varchar(12) DEFAULT 'NOVO' NOT NULL,
	"service" varchar(20) NOT NULL,
	"name" varchar(160) NOT NULL,
	"company" varchar(160),
	"email" varchar(160),
	"phone" varchar(40),
	"city" varchar(120),
	"details" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"description" text,
	"deadline" varchar(40),
	"budget" varchar(40),
	"source" varchar(80),
	"customer_id" integer,
	"quote_id" integer,
	"internal_notes" text,
	"ip" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "site_config" jsonb;--> statement-breakpoint
ALTER TABLE "portfolio_images" ADD CONSTRAINT "portfolio_images_item_id_portfolio_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."portfolio_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_lead_files" ADD CONSTRAINT "site_lead_files_lead_id_site_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."site_leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_leads" ADD CONSTRAINT "site_leads_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_leads" ADD CONSTRAINT "site_leads_quote_id_quotes_id_fk" FOREIGN KEY ("quote_id") REFERENCES "public"."quotes"("id") ON DELETE set null ON UPDATE no action;