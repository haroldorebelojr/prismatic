ALTER TABLE "materials" ADD COLUMN "letter_parts" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
UPDATE "materials" SET "letter_parts" = CASE
  WHEN "sku" LIKE 'PETG-%' THEN '["FRENTE","FUNDO","LATERAL"]'::jsonb
  WHEN "sku" LIKE 'ACR-%' THEN '["FRENTE","FUNDO"]'::jsonb
  WHEN "sku" LIKE 'ACM-%' OR "sku" LIKE 'PVC-%' OR "sku" IN ('GALV-05', 'INOX-ESC-06') THEN '["FRENTE","FUNDO"]'::jsonb
  WHEN "sku" LIKE 'MDF-%' OR "sku" IN ('PS-2', 'PC-ALV-6') THEN '["FUNDO"]'::jsonb
  WHEN "sku" IN ('FITA-AL-LAT', 'FITA-AL-PT', 'FITA-INOX-LAT') THEN '["LATERAL"]'::jsonb
  WHEN "sku" IN ('MOD-LED-3', 'FITA-2835-60', 'FITA-COB-12', 'FITA-5050-RGB') THEN '["LED"]'::jsonb
  WHEN "sku" LIKE 'FONTE-%' THEN '["FONTE"]'::jsonb
  WHEN "sku" IN ('CABO-2X05', 'PLUG-INT') THEN '["CABO"]'::jsonb
  WHEN "sku" IN ('COLA-PU', 'COLA-ACR', 'COLA-INST', 'SILICONE', 'VHB-19') THEN '["COLA"]'::jsonb
  WHEN "sku" IN ('TINTA-PU', 'PRIMER', 'SPRAY') THEN '["TINTA"]'::jsonb
  ELSE "letter_parts"
END
WHERE "letter_parts" = '[]'::jsonb;
