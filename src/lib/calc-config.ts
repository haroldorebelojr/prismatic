/**
 * Parâmetros editáveis (em Configurações) das calculadoras de letra caixa e instalação.
 * Os valores padrão são pontos de partida: cada empresa ajusta à sua realidade.
 */

export type LetterFont = {
  name: string;
  /** largura média da letra ÷ altura */
  widthFactor: number;
  /** perímetro da letra ÷ altura */
  perimeterFactor: number;
  /** parte da caixa (altura × largura) que é material, 0 a 1 */
  fillFactor: number;
};

export type Lighting = "FRONTAL" | "BACKLIGHT" | "FRONTAL_LATERAL" | "SEM_LUZ";

export const LIGHTING_LABEL: Record<Lighting, string> = {
  FRONTAL: "Frontal",
  BACKLIGHT: "Backlight (halo)",
  FRONTAL_LATERAL: "Frontal + lateral",
  SEM_LUZ: "Sem iluminação",
};

export type PowerSupply = { materialId: number | null; watts: number };

export type Fabrication = "LASER" | "IMPRESSAO_3D";
export const FABRICATION_LABEL: Record<Fabrication, string> = {
  LASER: "Corte a laser (chapa e fita)",
  IMPRESSAO_3D: "Impressão 3D (PETG)",
};

/** Impressão 3D da letra: o peso do filamento sai da área impressa × espessura da parede × densidade. */
export type PrintConfig = {
  /** g/cm³ (PETG ≈ 1,27) */
  density: number;
  /** espessura da parede impressa, em mm */
  wallMm: number;
  /** velocidade média da impressora, em gramas por hora */
  gramsPerHour: number;
  /** custo da hora de impressora: energia, desgaste, bico, manutenção */
  printerHourCost: number;
  /** % de filamento perdido: purga, suporte, peças com falha */
  wastePercent: number;
  /** montagem por metro de contorno quando a lateral é impressa (sem dobrar fita) */
  assemblyMinutesPerM: number;
};

/** Categorias de insumo que aparecem em cada campo da calculadora (o resto fica fora da lista). */
export type CategoryFilters = { face: string[]; side: string[] };

export type LetterConfig = {
  fonts: LetterFont[];
  /** aproveitamento da chapa ao recortar letras, 0 a 1 */
  sheetYield: number;
  ledModulesPerM2: Record<Lighting, number>;
  ledWattsPerModule: number;
  /** folga sobre a potência dos LEDs para escolher a fonte (1,25 = 25%) */
  powerMargin: number;
  cutMinutesPerM: number;
  assemblyMinutesPerM: number;
  ledMinutesPerLetter: number;
  paintMinutesPerM2: number;
  testMinutesPerJob: number;
  paintLitersPerM2: number;
  glueLitersPerM2: number;
  cableMetersPerLetter: number;
  /** faixa de preço por cm de altura por letra praticada na região (0 = não avisar) */
  refPricePerCmMin: number;
  refPricePerCmMax: number;
  materials: {
    front: number | null;
    back: number | null;
    side: number | null;
    led: number | null;
    cable: number | null;
    glue: number | null;
    paint: number | null;
    petg: number | null;
  };
  powerSupplies: PowerSupply[];
  print: PrintConfig;
  categories: CategoryFilters;
};

export type Equipment = { name: string; dailyRate: number; freight: number };
export type Position = { name: string; minutesPerPiece: number; minutesPerM2: number };
export type Surface = { name: string; multiplier: number };
export type HeightBand = { label: string; upToM: number; multiplier: number };
export type Risk = "BAIXO" | "MEDIO" | "ALTO" | "CRITICO";
export type Schedule = "COMERCIAL" | "NOTURNO" | "DOMINGO";

export const RISK_LABEL: Record<Risk, string> = { BAIXO: "Baixo", MEDIO: "Médio", ALTO: "Alto", CRITICO: "Crítico" };
export const RISK_HINT: Record<Risk, string> = {
  BAIXO: "até 2 m, área interna ou isolada",
  MEDIO: "acima de 2 m (NR-35)",
  ALTO: "sobre calçada com pedestres ou perto de rede elétrica",
  CRITICO: "sobre via pública ou acima de 8 m",
};
export const SCHEDULE_LABEL: Record<Schedule, string> = { COMERCIAL: "Comercial", NOTURNO: "Noturno", DOMINGO: "Domingo/feriado" };

export type InstallConfig = {
  costPerKm: number;
  avgSpeedKmh: number;
  heightBands: HeightBand[];
  riskMultipliers: Record<Risk, number>;
  scheduleMultipliers: Record<Schedule, number>;
  positions: Position[];
  surfaces: Surface[];
  equipment: Equipment[];
  /** EPI, seguro e treinamento, em % do custo de mão de obra */
  epiPercent: number;
  fixingCostPerPiece: number;
  electricalCostPerM: number;
  electricalMinutesPerM: number;
  /** margem sobre aluguel de equipamento e taxas repassadas */
  passThroughMarginPercent: number;
};

export const DEFAULT_LETTER_CONFIG: LetterConfig = {
  fonts: [
    { name: "Bastonada (Arial, Helvetica)", widthFactor: 0.75, perimeterFactor: 3.2, fillFactor: 0.55 },
    { name: "Condensada", widthFactor: 0.5, perimeterFactor: 2.9, fillFactor: 0.6 },
    { name: "Serifada", widthFactor: 0.8, perimeterFactor: 3.8, fillFactor: 0.5 },
    { name: "Cursiva / manuscrita", widthFactor: 0.85, perimeterFactor: 4.2, fillFactor: 0.4 },
    { name: "Logotipo (caixa cheia)", widthFactor: 1, perimeterFactor: 4.5, fillFactor: 0.6 },
  ],
  sheetYield: 0.7,
  ledModulesPerM2: { FRONTAL: 70, BACKLIGHT: 40, FRONTAL_LATERAL: 90, SEM_LUZ: 0 },
  ledWattsPerModule: 0.72,
  powerMargin: 1.25,
  cutMinutesPerM: 1.5,
  assemblyMinutesPerM: 15,
  ledMinutesPerLetter: 10,
  paintMinutesPerM2: 30,
  testMinutesPerJob: 60,
  paintLitersPerM2: 0.15,
  glueLitersPerM2: 0.3,
  cableMetersPerLetter: 1,
  refPricePerCmMin: 0,
  refPricePerCmMax: 0,
  materials: { front: null, back: null, side: null, led: null, cable: null, glue: null, paint: null, petg: null },
  powerSupplies: [],
  print: { density: 1.27, wallMm: 2, gramsPerHour: 30, printerHourCost: 4, wastePercent: 10, assemblyMinutesPerM: 6 },
  categories: {
    face: ["Acrílico", "Chapas", "Impressão 3D"],
    side: ["Letra caixa", "Impressão 3D"],
  },
};

export const DEFAULT_INSTALL_CONFIG: InstallConfig = {
  costPerKm: 1.8,
  avgSpeedKmh: 30,
  heightBands: [
    { label: "até 2 m", upToM: 2, multiplier: 1 },
    { label: "2 a 4 m", upToM: 4, multiplier: 1.2 },
    { label: "4 a 8 m", upToM: 8, multiplier: 1.4 },
    { label: "acima de 8 m", upToM: 999, multiplier: 1.7 },
  ],
  riskMultipliers: { BAIXO: 1, MEDIO: 1.15, ALTO: 1.3, CRITICO: 1.5 },
  scheduleMultipliers: { COMERCIAL: 1, NOTURNO: 1.5, DOMINGO: 2 },
  positions: [
    { name: "Parede interna", minutesPerPiece: 15, minutesPerM2: 20 },
    { name: "Fachada", minutesPerPiece: 30, minutesPerM2: 40 },
    { name: "Marquise / testeira", minutesPerPiece: 40, minutesPerM2: 50 },
    { name: "Totem", minutesPerPiece: 120, minutesPerM2: 40 },
    { name: "Suspensa no teto", minutesPerPiece: 35, minutesPerM2: 30 },
  ],
  surfaces: [
    { name: "Alvenaria", multiplier: 1 },
    { name: "ACM / metal", multiplier: 0.9 },
    { name: "Vidro", multiplier: 1.2 },
    { name: "Drywall", multiplier: 1.1 },
  ],
  equipment: [
    { name: "Escada (própria)", dailyRate: 0, freight: 0 },
    { name: "Andaime (4 módulos)", dailyRate: 120, freight: 100 },
    { name: "Plataforma tesoura 8 m", dailyRate: 450, freight: 200 },
    { name: "Plataforma articulada 12 a 16 m", dailyRate: 900, freight: 300 },
    { name: "Caminhão munck / cesto aéreo", dailyRate: 1800, freight: 0 },
  ],
  epiPercent: 5,
  fixingCostPerPiece: 8,
  electricalCostPerM: 6,
  electricalMinutesPerM: 6,
  passThroughMarginPercent: 15,
};

/** Junta o que está salvo com os padrões (campos novos ganham o valor padrão). */
export function mergeLetterConfig(saved: Partial<LetterConfig> | null | undefined): LetterConfig {
  const s = saved ?? {};
  return {
    ...DEFAULT_LETTER_CONFIG,
    ...s,
    ledModulesPerM2: { ...DEFAULT_LETTER_CONFIG.ledModulesPerM2, ...(s.ledModulesPerM2 ?? {}) },
    materials: { ...DEFAULT_LETTER_CONFIG.materials, ...(s.materials ?? {}) },
    fonts: s.fonts?.length ? s.fonts : DEFAULT_LETTER_CONFIG.fonts,
    powerSupplies: s.powerSupplies ?? DEFAULT_LETTER_CONFIG.powerSupplies,
    print: { ...DEFAULT_LETTER_CONFIG.print, ...(s.print ?? {}) },
    categories: { ...DEFAULT_LETTER_CONFIG.categories, ...(s.categories ?? {}) },
  };
}

export function mergeInstallConfig(saved: Partial<InstallConfig> | null | undefined): InstallConfig {
  const s = saved ?? {};
  return {
    ...DEFAULT_INSTALL_CONFIG,
    ...s,
    riskMultipliers: { ...DEFAULT_INSTALL_CONFIG.riskMultipliers, ...(s.riskMultipliers ?? {}) },
    scheduleMultipliers: { ...DEFAULT_INSTALL_CONFIG.scheduleMultipliers, ...(s.scheduleMultipliers ?? {}) },
    heightBands: s.heightBands?.length ? s.heightBands : DEFAULT_INSTALL_CONFIG.heightBands,
    positions: s.positions?.length ? s.positions : DEFAULT_INSTALL_CONFIG.positions,
    surfaces: s.surfaces?.length ? s.surfaces : DEFAULT_INSTALL_CONFIG.surfaces,
    equipment: s.equipment?.length ? s.equipment : DEFAULT_INSTALL_CONFIG.equipment,
  };
}

/** Categorias fixas dos insumos auxiliares da letra caixa (nas Configurações). */
export const AUX_CATEGORIES = {
  led: ["LED"],
  cable: ["Elétrica"],
  glue: ["Colas e químicos"],
  paint: ["Tintas"],
  supply: ["Fontes"],
  petg: ["Impressão 3D"],
} as const;

/** Filtra por categoria, mantendo o já escolhido; se a categoria não existir, mostra tudo. */
export function filterByCategory<T extends { id: number; category: string }>(list: T[], categories: readonly string[], keepId?: number | null): T[] {
  const set = new Set(categories.map((c) => c.trim().toLowerCase()));
  const hit = list.filter((m) => set.has(m.category.trim().toLowerCase()) || m.id === keepId);
  return hit.some((m) => m.id !== keepId) ? hit : list;
}
