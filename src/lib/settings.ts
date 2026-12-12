import type { PricingSettings } from "./pricing";

type SettingsRow = {
  machineHourCost: string;
  laborHourCost: string;
  wastePercent: string;
  taxPercent: string;
  commissionPercent: string;
  marginPercent: string;
};

export function toPricingSettings(s: SettingsRow): PricingSettings & { marginPercent: number } {
  return {
    machineHourCost: Number(s.machineHourCost),
    laborHourCost: Number(s.laborHourCost),
    wastePercent: Number(s.wastePercent),
    taxPercent: Number(s.taxPercent),
    commissionPercent: Number(s.commissionPercent),
    marginPercent: Number(s.marginPercent),
  };
}
