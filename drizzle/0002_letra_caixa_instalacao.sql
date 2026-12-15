ALTER TYPE "public"."product_type" ADD VALUE 'INSTALACAO' BEFORE 'OUTRO';--> statement-breakpoint
ALTER TABLE "quote_items" ADD COLUMN "pass_through_cost" numeric(14, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "quote_items" ADD COLUMN "pass_through_margin_percent" numeric(14, 4) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "quote_items" ADD COLUMN "calc" jsonb;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "letter_config" jsonb;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "install_config" jsonb;