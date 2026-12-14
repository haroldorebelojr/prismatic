/**
 * Catálogo inicial de insumos e modelos de produto.
 * PREÇOS SÃO ESTIMATIVAS DE MERCADO (dez/2026) PARA SIMULAÇÃO.
 * Troque pelos seus custos reais na tela Insumos.
 */
type Unit = "M2" | "M" | "UN" | "KG" | "L";
type M = { sku: string; name: string; category: string; unit: Unit; unitCost: number; stock?: number; min?: number };

const acrilico = (sku: string, name: string, cost: number): M => ({
  sku, name: `Chapa de acrílico ${name}`, category: "Acrílico", unit: "M2", unitCost: cost, stock: 6, min: 2,
});
const neon = (sku: string, name: string, cost: number): M => ({
  sku, name: `Neon flex ${name}`, category: "Neon LED", unit: "M", unitCost: cost, stock: 50, min: 20,
});

const petg = (sku: string, cor: string, cost: number): M => ({
  sku, name: `Filamento PETG ${cor} 1,75 mm`, category: "Impressão 3D", unit: "KG", unitCost: cost, stock: 2, min: 1,
});

/** Insumos incluídos depois da primeira versão: entram também em bancos que já existem. */
export const CATALOG_V2: M[] = [
  petg("PETG-BR", "branco", 110),
  petg("PETG-PT", "preto", 110),
  petg("PETG-NAT", "natural translúcido (difusor de luz)", 120),
  petg("PETG-CR", "cristal transparente", 120),
  petg("PETG-CZ", "cinza", 110),
  petg("PETG-VM", "vermelho", 115),
  petg("PETG-AZ", "azul", 115),
  petg("PETG-AM", "amarelo", 115),
  { sku: "FITA-AL-PT", name: "Fita de alumínio pintada preta para lateral", category: "Letra caixa", unit: "M", unitCost: 7.5, stock: 30, min: 10 },
  { sku: "FITA-INOX-LAT", name: "Fita de aço inox escovado para lateral", category: "Letra caixa", unit: "M", unitCost: 18, stock: 10, min: 5 },
  { sku: "BICO-06", name: "Bico de impressora 3D 0,6 mm", category: "Impressão 3D", unit: "UN", unitCost: 15, stock: 4, min: 2 },
];

export const MATERIALS: M[] = [
  // Acrílico (preço por m²)
  acrilico("ACR-CR-2", "cristal 2 mm", 150),
  acrilico("ACR-CR-3", "cristal 3 mm", 200),
  acrilico("ACR-CR-4", "cristal 4 mm", 260),
  acrilico("ACR-CR-5", "cristal 5 mm", 320),
  acrilico("ACR-CR-6", "cristal 6 mm", 390),
  acrilico("ACR-CR-8", "cristal 8 mm", 520),
  acrilico("ACR-CR-10", "cristal 10 mm", 650),
  acrilico("ACR-BL-3", "branco leitoso 3 mm", 210),
  acrilico("ACR-BL-5", "branco leitoso 5 mm", 330),
  acrilico("ACR-PT-3", "preto 3 mm", 220),
  acrilico("ACR-PT-5", "preto 5 mm", 340),
  acrilico("ACR-COR-3", "colorido 3 mm", 240),
  acrilico("ACR-JT-3", "jateado 3 mm", 270),
  acrilico("ACR-ESP-DO-2", "espelhado dourado 2 mm", 330),
  acrilico("ACR-ESP-PR-2", "espelhado prata 2 mm", 300),
  acrilico("ACR-ESP-RS-2", "espelhado rosé 2 mm", 340),

  // Outras chapas
  { sku: "MDF-CRU-3", name: "Chapa de MDF cru 3 mm", category: "Chapas", unit: "M2", unitCost: 35, stock: 10, min: 3 },
  { sku: "MDF-CRU-6", name: "Chapa de MDF cru 6 mm", category: "Chapas", unit: "M2", unitCost: 55, stock: 6, min: 2 },
  { sku: "MDF-BR-6", name: "Chapa de MDF branco 6 mm", category: "Chapas", unit: "M2", unitCost: 75, stock: 4, min: 2 },
  { sku: "ACM-BR-3", name: "Chapa de ACM 3 mm branco", category: "Chapas", unit: "M2", unitCost: 120, stock: 8, min: 3 },
  { sku: "ACM-PT-3", name: "Chapa de ACM 3 mm preto", category: "Chapas", unit: "M2", unitCost: 130, stock: 4, min: 2 },
  { sku: "ACM-ESC-3", name: "Chapa de ACM 3 mm escovado", category: "Chapas", unit: "M2", unitCost: 160, stock: 3, min: 1 },
  { sku: "PVC-3", name: "Chapa de PVC expandido 3 mm", category: "Chapas", unit: "M2", unitCost: 70, stock: 8, min: 3 },
  { sku: "PVC-5", name: "Chapa de PVC expandido 5 mm", category: "Chapas", unit: "M2", unitCost: 100, stock: 5, min: 2 },
  { sku: "PVC-10", name: "Chapa de PVC expandido 10 mm", category: "Chapas", unit: "M2", unitCost: 180, stock: 3, min: 1 },
  { sku: "PS-2", name: "Chapa de PS 2 mm branco", category: "Chapas", unit: "M2", unitCost: 60, stock: 6, min: 2 },
  { sku: "PC-ALV-6", name: "Policarbonato alveolar 6 mm", category: "Chapas", unit: "M2", unitCost: 90, stock: 4, min: 1 },
  { sku: "GALV-05", name: "Chapa galvanizada 0,5 mm", category: "Chapas", unit: "M2", unitCost: 70, stock: 4, min: 1 },
  { sku: "INOX-ESC-06", name: "Chapa de inox escovado 0,6 mm", category: "Chapas", unit: "M2", unitCost: 450, stock: 1, min: 1 },

  // Neon LED (preço por metro)
  neon("NEON-612-BF", "12V 6x12 mm branco frio", 25),
  neon("NEON-612-BQ", "12V 6x12 mm branco quente", 25),
  neon("NEON-612-AZ", "12V 6x12 mm azul", 25),
  neon("NEON-612-VM", "12V 6x12 mm vermelho", 25),
  neon("NEON-612-VD", "12V 6x12 mm verde", 25),
  neon("NEON-612-RS", "12V 6x12 mm rosa", 25),
  neon("NEON-612-AM", "12V 6x12 mm amarelo", 25),
  neon("NEON-612-LJ", "12V 6x12 mm laranja", 25),
  neon("NEON-612-RX", "12V 6x12 mm roxo", 25),
  neon("NEON-816-BF", "12V 8x16 mm branco frio", 35),
  neon("NEON-816-BQ", "12V 8x16 mm branco quente", 35),
  neon("NEON-612-RGB", "12V 6x12 mm RGB", 45),
  neon("NEON-24-612-BF", "24V 6x12 mm branco frio", 30),
  neon("NEON-220-BF", "220V 8x16 mm branco frio (rolo)", 40),
  { sku: "FITA-2835-60", name: "Fita LED 12V 2835 60 LEDs/m", category: "LED", unit: "M", unitCost: 8, stock: 50, min: 20 },
  { sku: "FITA-COB-12", name: "Fita LED COB 12V", category: "LED", unit: "M", unitCost: 15, stock: 30, min: 10 },
  { sku: "FITA-5050-RGB", name: "Fita LED 12V 5050 RGB", category: "LED", unit: "M", unitCost: 14, stock: 20, min: 10 },
  { sku: "MOD-LED-3", name: "Módulo LED 12V 3 LEDs (letra caixa)", category: "LED", unit: "UN", unitCost: 2.5, stock: 300, min: 100 },

  // Fontes e elétrica
  { sku: "FONTE-12-2", name: "Fonte 12V 2A (24W)", category: "Fontes", unit: "UN", unitCost: 30, stock: 10, min: 5 },
  { sku: "FONTE-12-5", name: "Fonte 12V 5A (60W)", category: "Fontes", unit: "UN", unitCost: 45, stock: 10, min: 5 },
  { sku: "FONTE-12-10", name: "Fonte 12V 10A (120W) colmeia", category: "Fontes", unit: "UN", unitCost: 75, stock: 6, min: 3 },
  { sku: "FONTE-12-20", name: "Fonte 12V 20A (240W) colmeia", category: "Fontes", unit: "UN", unitCost: 120, stock: 4, min: 2 },
  { sku: "FONTE-12-30", name: "Fonte 12V 30A (360W) colmeia", category: "Fontes", unit: "UN", unitCost: 160, stock: 2, min: 1 },
  { sku: "FONTE-12-5-IP67", name: "Fonte 12V 5A à prova d'água IP67", category: "Fontes", unit: "UN", unitCost: 90, stock: 4, min: 2 },
  { sku: "FONTE-24-5", name: "Fonte 24V 5A (120W)", category: "Fontes", unit: "UN", unitCost: 85, stock: 3, min: 1 },
  { sku: "CTRL-RGB", name: "Controlador RGB 12V com controle remoto", category: "Fontes", unit: "UN", unitCost: 35, stock: 5, min: 2 },
  { sku: "DIMMER-12", name: "Dimmer 12V com controle", category: "Fontes", unit: "UN", unitCost: 30, stock: 5, min: 2 },
  { sku: "PLUG-INT", name: "Cabo com plugue e interruptor", category: "Elétrica", unit: "UN", unitCost: 15, stock: 20, min: 10 },
  { sku: "CABO-2X05", name: "Cabo paralelo 2 x 0,5 mm (cristal)", category: "Elétrica", unit: "M", unitCost: 2.5, stock: 100, min: 30 },
  { sku: "CON-NEON", name: "Conector/emenda para neon flex", category: "Elétrica", unit: "UN", unitCost: 3, stock: 100, min: 30 },
  { sku: "TAMPA-NEON", name: "Ponteira (tampa final) para neon", category: "Elétrica", unit: "UN", unitCost: 1.5, stock: 100, min: 30 },
  { sku: "TERMO", name: "Tubo termorretrátil", category: "Elétrica", unit: "M", unitCost: 2, stock: 30, min: 10 },
  { sku: "CLIP-NEON", name: "Clipe de fixação para neon", category: "Elétrica", unit: "UN", unitCost: 0.6, stock: 300, min: 100 },

  // Colas e químicos
  { sku: "COLA-ACR", name: "Cola para acrílico (100 ml)", category: "Colas e químicos", unit: "UN", unitCost: 30, stock: 6, min: 3 },
  { sku: "COLA-INST", name: "Cola instantânea (20 g)", category: "Colas e químicos", unit: "UN", unitCost: 15, stock: 10, min: 4 },
  { sku: "SILICONE", name: "Silicone transparente (280 g)", category: "Colas e químicos", unit: "UN", unitCost: 30, stock: 6, min: 3 },
  { sku: "COLA-PU", name: "Adesivo PU / cola de contato", category: "Colas e químicos", unit: "L", unitCost: 60, stock: 3, min: 1 },
  { sku: "VHB-19", name: "Fita dupla face VHB 19 mm", category: "Colas e químicos", unit: "M", unitCost: 3.5, stock: 66, min: 20 },
  { sku: "DF-ESP-19", name: "Fita dupla face espuma 19 mm", category: "Colas e químicos", unit: "M", unitCost: 1.2, stock: 100, min: 30 },
  { sku: "ALCOOL-ISO", name: "Álcool isopropílico", category: "Colas e químicos", unit: "L", unitCost: 35, stock: 3, min: 1 },
  { sku: "POLIDOR", name: "Massa de polir para acrílico", category: "Colas e químicos", unit: "KG", unitCost: 70, stock: 1, min: 1 },

  // Vinil e adesivos (por m²)
  { sku: "VINIL-BR", name: "Vinil adesivo branco", category: "Vinil e adesivos", unit: "M2", unitCost: 30, stock: 30, min: 10 },
  { sku: "VINIL-COR", name: "Vinil adesivo colorido (recorte)", category: "Vinil e adesivos", unit: "M2", unitCost: 40, stock: 20, min: 10 },
  { sku: "VINIL-IMP", name: "Vinil adesivo com impressão digital", category: "Vinil e adesivos", unit: "M2", unitCost: 60, stock: 0, min: 0 },
  { sku: "VINIL-PERF", name: "Vinil perfurado (one way)", category: "Vinil e adesivos", unit: "M2", unitCost: 55, stock: 10, min: 5 },
  { sku: "VINIL-JAT", name: "Vinil jateado", category: "Vinil e adesivos", unit: "M2", unitCost: 45, stock: 10, min: 5 },
  { sku: "TRANSFER", name: "Fita/máscara de transferência", category: "Vinil e adesivos", unit: "M2", unitCost: 15, stock: 30, min: 10 },

  // Tintas
  { sku: "TINTA-PU", name: "Tinta PU automotiva", category: "Tintas", unit: "L", unitCost: 120, stock: 2, min: 1 },
  { sku: "PRIMER", name: "Primer", category: "Tintas", unit: "L", unitCost: 70, stock: 2, min: 1 },
  { sku: "SPRAY", name: "Tinta spray", category: "Tintas", unit: "UN", unitCost: 30, stock: 6, min: 3 },

  // Ferragens e fixação
  { sku: "ESPACADOR", name: "Espaçador/prolongador inox", category: "Ferragens", unit: "UN", unitCost: 8, stock: 80, min: 20 },
  { sku: "PARAF-BUCHA", name: "Parafuso com bucha", category: "Ferragens", unit: "UN", unitCost: 0.5, stock: 300, min: 100 },
  { sku: "IMA-NEOD", name: "Ímã de neodímio", category: "Ferragens", unit: "UN", unitCost: 3, stock: 50, min: 20 },
  { sku: "CABO-ACO", name: "Cabo de aço com kit de suspensão", category: "Ferragens", unit: "M", unitCost: 4, stock: 30, min: 10 },
  { sku: "PERFIL-AL", name: "Perfil de alumínio", category: "Ferragens", unit: "M", unitCost: 25, stock: 12, min: 6 },
  { sku: "FITA-AL-LAT", name: "Fita de alumínio para lateral de letra caixa", category: "Letra caixa", unit: "M", unitCost: 6, stock: 50, min: 20 },
  { sku: "METALON", name: "Metalon 20x20 (estrutura)", category: "Ferragens", unit: "M", unitCost: 12, stock: 24, min: 12 },

  // Impressão 3D (filamento 1,75 mm, por kg) e laterais de letra caixa
  ...CATALOG_V2,

  // Embalagem
  { sku: "BOLHA", name: "Plástico bolha", category: "Embalagem", unit: "M", unitCost: 2.5, stock: 50, min: 20 },
  { sku: "CAIXA-M", name: "Caixa de papelão média", category: "Embalagem", unit: "UN", unitCost: 12, stock: 10, min: 5 },
];

type Line = { sku: string; basis: "AREA" | "LINEAR" | "UNIT"; factor: number };
type P = {
  name: string;
  type: "CORTE_LASER" | "NEON_LED" | "LETRA_CAIXA" | "PLACA" | "ADESIVO" | "OUTRO";
  description: string;
  lines: Line[];
  machine: [number, number, number]; // fixo, por m², por metro
  labor: [number, number, number];
};

export const PRODUCTS: P[] = [
  {
    name: "Placa de acrílico cristal 3 mm cortada a laser",
    type: "CORTE_LASER",
    description: "Placa ou peça recortada em acrílico 3 mm, com fita dupla face.",
    lines: [
      { sku: "ACR-CR-3", basis: "AREA", factor: 1 },
      { sku: "DF-ESP-19", basis: "UNIT", factor: 0.5 },
    ],
    machine: [5, 40, 0],
    labor: [10, 15, 0],
  },
  {
    name: "Peças em MDF 3 mm cortadas a laser",
    type: "CORTE_LASER",
    description: "Brindes, topos de bolo, caixas e peças decorativas em MDF.",
    lines: [{ sku: "MDF-CRU-3", basis: "AREA", factor: 1 }],
    machine: [3, 60, 0],
    labor: [5, 10, 0],
  },
  {
    name: "Neon LED 12V em base de acrílico cristal 5 mm",
    type: "NEON_LED",
    description: "Letreiro em neon flex 6x12 mm fixado em acrílico 5 mm, com fonte e plugue.",
    lines: [
      { sku: "NEON-612-BF", basis: "LINEAR", factor: 1.1 },
      { sku: "ACR-CR-5", basis: "AREA", factor: 1 },
      { sku: "FONTE-12-5", basis: "UNIT", factor: 1 },
      { sku: "PLUG-INT", basis: "UNIT", factor: 1 },
      { sku: "CABO-2X05", basis: "UNIT", factor: 2 },
      { sku: "CON-NEON", basis: "UNIT", factor: 4 },
      { sku: "TAMPA-NEON", basis: "UNIT", factor: 4 },
      { sku: "CLIP-NEON", basis: "LINEAR", factor: 4 },
      { sku: "SILICONE", basis: "UNIT", factor: 0.2 },
      { sku: "ESPACADOR", basis: "UNIT", factor: 4 },
    ],
    machine: [10, 30, 0],
    labor: [60, 0, 30],
  },
  {
    name: "Letra caixa em ACM com iluminação LED",
    type: "LETRA_CAIXA",
    description: "Letra caixa com frente em acrílico leitoso, fundo em ACM e lateral em alumínio.",
    lines: [
      { sku: "ACR-BL-3", basis: "AREA", factor: 1 },
      { sku: "ACM-BR-3", basis: "AREA", factor: 1 },
      { sku: "FITA-AL-LAT", basis: "LINEAR", factor: 1.05 },
      { sku: "MOD-LED-3", basis: "AREA", factor: 60 },
      { sku: "FONTE-12-10", basis: "UNIT", factor: 1 },
      { sku: "COLA-PU", basis: "AREA", factor: 0.3 },
      { sku: "PARAF-BUCHA", basis: "UNIT", factor: 8 },
    ],
    machine: [15, 40, 0],
    labor: [60, 60, 40],
  },
  {
    name: "Letras recortadas em acrílico 10 mm (sem luz)",
    type: "LETRA_CAIXA",
    description: "Letras e logotipos em acrílico 10 mm para fachada ou parede, com espaçadores.",
    lines: [
      { sku: "ACR-CR-10", basis: "AREA", factor: 1 },
      { sku: "ESPACADOR", basis: "UNIT", factor: 6 },
      { sku: "VHB-19", basis: "UNIT", factor: 1 },
    ],
    machine: [10, 90, 0],
    labor: [20, 30, 0],
  },
  {
    name: "Placa em PVC 3 mm com adesivo impresso",
    type: "PLACA",
    description: "Placa de sinalização em PVC expandido com vinil impresso.",
    lines: [
      { sku: "PVC-3", basis: "AREA", factor: 1 },
      { sku: "VINIL-IMP", basis: "AREA", factor: 1.05 },
    ],
    machine: [0, 0, 0],
    labor: [10, 20, 0],
  },
  {
    name: "Fachada em ACM com estrutura de metalon",
    type: "PLACA",
    description: "Revestimento de fachada em ACM sobre estrutura de metalon.",
    lines: [
      { sku: "ACM-BR-3", basis: "AREA", factor: 1.1 },
      { sku: "METALON", basis: "AREA", factor: 4 },
      { sku: "PARAF-BUCHA", basis: "AREA", factor: 10 },
      { sku: "SILICONE", basis: "AREA", factor: 0.5 },
    ],
    machine: [0, 0, 0],
    labor: [120, 90, 0],
  },
  {
    name: "Adesivo em vinil recortado",
    type: "ADESIVO",
    description: "Letras e logotipos em vinil de recorte com máscara de transferência.",
    lines: [
      { sku: "VINIL-COR", basis: "AREA", factor: 1.1 },
      { sku: "TRANSFER", basis: "AREA", factor: 1 },
    ],
    machine: [2, 20, 0],
    labor: [10, 30, 0],
  },
];

/** Em que partes da letra caixa cada insumo do catálogo inicial entra (igual à migração 0005). */
export function letterPartsFor(sku: string): string[] {
  if (sku.startsWith("PETG-")) return ["FRENTE", "FUNDO", "LATERAL"];
  if (sku.startsWith("ACR-")) return ["FRENTE", "FUNDO"];
  if (sku.startsWith("ACM-") || sku.startsWith("PVC-") || ["GALV-05", "INOX-ESC-06"].includes(sku)) return ["FRENTE", "FUNDO"];
  if (sku.startsWith("MDF-") || ["PS-2", "PC-ALV-6"].includes(sku)) return ["FUNDO"];
  if (["FITA-AL-LAT", "FITA-AL-PT", "FITA-INOX-LAT"].includes(sku)) return ["LATERAL"];
  if (["MOD-LED-3", "FITA-2835-60", "FITA-COB-12", "FITA-5050-RGB"].includes(sku)) return ["LED"];
  if (sku.startsWith("FONTE-")) return ["FONTE"];
  if (["CABO-2X05", "PLUG-INT"].includes(sku)) return ["CABO"];
  if (["COLA-PU", "COLA-ACR", "COLA-INST", "SILICONE", "VHB-19"].includes(sku)) return ["COLA"];
  if (["TINTA-PU", "PRIMER", "SPRAY"].includes(sku)) return ["TINTA"];
  return [];
}
