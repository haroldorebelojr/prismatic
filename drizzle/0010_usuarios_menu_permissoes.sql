ALTER TABLE "settings" ADD COLUMN "operator_max_discount_percent" numeric(14, 4) DEFAULT '5' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "nav_order" jsonb;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "nav_hidden" jsonb;