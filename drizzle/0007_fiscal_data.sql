ALTER TABLE "customers" ADD COLUMN "zip_code" varchar(9);--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "state_registration" varchar(20);--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "municipal_registration" varchar(20);--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "ncm" varchar(10);--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "cfop" varchar(4);--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "service_code" varchar(10);--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "company_zip" varchar(9);--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "company_state_registration" varchar(20);--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "company_municipal_registration" varchar(20);--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "tax_regime" varchar(12) DEFAULT 'SIMPLES' NOT NULL;--> statement-breakpoint
UPDATE "products" SET "ncm" = '9405.61.00', "cfop" = '5101' WHERE "ncm" IS NULL AND "service_code" IS NULL AND "type"::text IN ('NEON_LED','LETRA_CAIXA');--> statement-breakpoint
UPDATE "products" SET "ncm" = '3926.90.90', "cfop" = '5101' WHERE "ncm" IS NULL AND "service_code" IS NULL AND "type"::text IN ('CORTE_LASER','PLACA');--> statement-breakpoint
UPDATE "products" SET "service_code" = '24.01' WHERE "ncm" IS NULL AND "service_code" IS NULL AND "type"::text IN ('ADESIVO','INSTALACAO');
