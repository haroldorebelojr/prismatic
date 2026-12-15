"use client";

import type { ReactNode } from "react";
import type { InstallConfig, LetterConfig, Lighting, Risk } from "@/lib/calc-config";
import { LIGHTING_LABEL, RISK_LABEL, SCHEDULE_LABEL } from "@/lib/calc-config";
import type { InstallInput, InstallResult } from "@/lib/install";
import type { LetterInput, LetterResult } from "@/lib/letter";
import type { ItemResult, PricingSettings } from "@/lib/pricing";
import { money, number, UNIT_LABEL } from "@/lib/format";

const hours = (min: number) => `${(Math.round((min / 60) * 10) / 10).toLocaleString("pt-BR")} h`;
const pct = (n: number) => `${number(n)}%`;

/* ---------------------------------------------------------------- desenhos */

function Arrow({ x1, y1, x2, y2, label, lx, ly, anchor = "middle" }: {
  x1: number; y1: number; x2: number; y2: number; label: string; lx: number; ly: number; anchor?: "start" | "middle" | "end";
}) {
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#4f46e5" strokeWidth={1.2} markerStart="url(#arr)" markerEnd="url(#arr)" />
      <text x={lx} y={ly} textAnchor={anchor} fontSize={11} fill="#3730a3" fontWeight={600}>{label}</text>
    </g>
  );
}

function ArrowDefs() {
  return (
    <defs>
      <marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="#4f46e5" />
      </marker>
      <radialGradient id="halo">
        <stop offset="0%" stopColor="#fde68a" stopOpacity={0.9} />
        <stop offset="100%" stopColor="#fde68a" stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

function fontFamily(name: string) {
  const n = name.toLowerCase();
  if (n.includes("serif")) return "Georgia, 'Times New Roman', serif";
  if (n.includes("cursiv") || n.includes("manuscr")) return "'Brush Script MT', 'Segoe Script', cursive";
  if (n.includes("condens")) return "'Arial Narrow', 'Roboto Condensed', sans-serif";
  return "Arial, Helvetica, sans-serif";
}

/** Vista de frente (altura × largura) e corte lateral (frente, lateral, fundo, LED, parede). */
export function LetterDiagram({ input, result, cfg }: { input: LetterInput; result: LetterResult; cfg: LetterConfig }) {
  const font = cfg.fonts[input.fontIndex] ?? cfg.fonts[0];
  const glyph = ([...input.text.toUpperCase()].find((c) => /\S/.test(c)) ?? "A");
  const isLogo = font?.name.toLowerCase().includes("logo");
  const boxH = 130;
  const boxW = Math.min(170, Math.max(40, boxH * (font?.widthFactor ?? 0.75)));
  const x0 = 70, y0 = 30;
  const lit = input.lighting !== "SEM_LUZ";

  // corte lateral
  const cx = 290, depthPx = Math.min(90, Math.max(18, input.depthCm * 6)), cy0 = 30, cH = 130;
  const wallX = cx + depthPx + 12;
  const front = input.lighting;
  const printed = input.fabrication === "IMPRESSAO_3D";
  const sideFill = printed ? "#fb923c" : input.paintSide ? "#475569" : "#a8a29e";
  const leds = Array.from({ length: 4 }, (_, i) => cy0 + 18 + i * ((cH - 36) / 3));

  return (
    <svg viewBox="0 0 440 215" className="h-auto w-full" role="img" aria-label="Desenho da letra caixa com as medidas">
      <ArrowDefs />
      <text x={x0} y={16} fontSize={11} fill="#64748b">Vista de frente (1 letra)</text>
      <rect x={x0} y={y0} width={boxW} height={boxH} fill="none" stroke="#cbd5e1" strokeDasharray="4 3" />
      {lit && front !== "BACKLIGHT" && <rect x={x0 - 6} y={y0 - 6} width={boxW + 12} height={boxH + 12} fill="url(#halo)" />}
      {isLogo ? (
        <rect x={x0 + 6} y={y0 + 6} width={boxW - 12} height={boxH - 12} rx={14} fill={lit ? "#fef9c3" : "#e2e8f0"} stroke="#334155" strokeWidth={2} />
      ) : (
        <text x={x0 + boxW / 2} y={y0 + boxH} textAnchor="middle" fontSize={boxH / 0.72} fontWeight={700} textLength={boxW} lengthAdjust="spacingAndGlyphs"
          fontFamily={fontFamily(font?.name ?? "")} fill={lit && front !== "BACKLIGHT" ? "#fef9c3" : "#e2e8f0"} stroke="#334155" strokeWidth={2}>
          {glyph}
        </text>
      )}
      <Arrow x1={x0 - 14} y1={y0} x2={x0 - 14} y2={y0 + boxH} label={`${number(input.heightCm)} cm`} lx={x0 - 18} ly={y0 + boxH / 2 + 4} anchor="end" />
      <Arrow x1={x0} y1={y0 + boxH + 14} x2={x0 + boxW} y2={y0 + boxH + 14} label={`≈ ${number(result.widthCm)} cm`} lx={x0 + boxW / 2} ly={y0 + boxH + 30} />

      <text x={cx} y={16} fontSize={11} fill="#64748b">Corte lateral</text>
      {/* parede */}
      <rect x={wallX} y={cy0 - 10} width={10} height={cH + 20} fill="#e2e8f0" />
      <text x={wallX + 16} y={cy0 + cH / 2} fontSize={10} fill="#94a3b8" transform={`rotate(90 ${wallX + 16} ${cy0 + cH / 2})`} textAnchor="middle">parede</text>
      {front === "BACKLIGHT" && <ellipse cx={wallX} cy={cy0 + cH / 2} rx={22} ry={cH / 2 + 14} fill="url(#halo)" />}
      {/* frente */}
      <rect x={cx} y={cy0} width={6} height={cH} fill={front === "SEM_LUZ" ? "#94a3b8" : "#f8fafc"} stroke="#334155" />
      {/* lateral */}
      <rect x={cx + 6} y={cy0} width={depthPx} height={printed ? 6 : 4} fill={sideFill} />
      <rect x={cx + 6} y={cy0 + cH - (printed ? 6 : 4)} width={depthPx} height={printed ? 6 : 4} fill={sideFill} />
      <text x={cx + 6 + depthPx / 2} y={cy0 - 4} fontSize={9} fill={printed ? "#c2410c" : "#64748b"} textAnchor="middle">{printed ? "lateral PETG 3D" : "lateral"}</text>
      {/* fundo */}
      <rect x={cx + 6 + depthPx - 5} y={cy0} width={5} height={cH} fill="#64748b" />
      {/* LEDs */}
      {lit && leds.map((y) => <rect key={y} x={cx + depthPx - 6} y={y - 3} width={5} height={6} fill="#facc15" stroke="#a16207" strokeWidth={0.5} />)}
      {/* raios de luz */}
      {lit && (front === "FRONTAL" || front === "FRONTAL_LATERAL") && leds.map((y) => (
        <line key={`r${y}`} x1={cx - 4} y1={y} x2={cx - 20} y2={y} stroke="#f59e0b" strokeWidth={1.5} />
      ))}
      {lit && front === "FRONTAL_LATERAL" && (
        <>
          <line x1={cx + depthPx / 2} y1={cy0 - 4} x2={cx + depthPx / 2} y2={cy0 - 16} stroke="#f59e0b" strokeWidth={1.5} />
          <line x1={cx + depthPx / 2} y1={cy0 + cH + 4} x2={cx + depthPx / 2} y2={cy0 + cH + 16} stroke="#f59e0b" strokeWidth={1.5} />
        </>
      )}
      <Arrow x1={cx} y1={cy0 + cH + 26} x2={cx + depthPx + 6} y2={cy0 + cH + 26} label={`${number(input.depthCm)} cm`} lx={cx + (depthPx + 6) / 2} ly={cy0 + cH + 42} />
      <text x={cx - 24} y={cy0 + 10} fontSize={10} fill="#334155" textAnchor="end">frente</text>
      <text x={cx + 6 + depthPx / 2} y={cy0 + cH / 2} fontSize={9} fill="#334155" textAnchor="middle">{lit ? "LED" : "vazio"}</text>
      <text x={cx + 6 + depthPx / 2} y={cy0 + cH / 2 + 12} fontSize={9} fill="#64748b" textAnchor="middle">fundo →</text>
      <text x={436} y={210} fontSize={10} fill="#64748b" textAnchor="end">{LIGHTING_LABEL[input.lighting as Lighting]} · {result.letters} letras</text>
    </svg>
  );
}

const RISK_COLOR: Record<Risk, string> = { BAIXO: "#16a34a", MEDIO: "#ca8a04", ALTO: "#ea580c", CRITICO: "#dc2626" };

function equipmentKind(name: string) {
  const n = name.toLowerCase();
  if (n.includes("andaime")) return "andaime";
  if (n.includes("tesoura")) return "tesoura";
  if (n.includes("articulada") || n.includes("lança")) return "articulada";
  if (n.includes("munck") || n.includes("cesto") || n.includes("grua") || n.includes("guindaste") || n.includes("caminh")) return "munck";
  if (n.includes("escada")) return "escada";
  return "outro";
}

/** Prédio com a peça na altura informada, o equipamento escolhido e a viagem. */
export function InstallDiagram({ input, result, cfg }: { input: InstallInput; result: InstallResult; cfg: InstallConfig }) {
  const groundY = 180;
  const maxM = Math.max(6, input.heightM * 1.25);
  const px = (m: number) => (m / maxM) * 150;
  const signY = groundY - px(Math.max(0, input.heightM));
  const bx = 250, bw = 120;
  const eq = cfg.equipment[input.equipmentIndex];
  const kind = eq ? equipmentKind(eq.name) : "outro";
  const ex = bx - 40;
  const topY = Math.min(groundY - 10, signY + 10);
  const pos = cfg.positions[input.positionIndex]?.name ?? "";
  const riskColor = RISK_COLOR[input.risk];

  return (
    <svg viewBox="0 0 440 200" className="h-auto w-full" role="img" aria-label="Desenho da instalação">
      <ArrowDefs />
      <line x1={0} y1={groundY} x2={440} y2={groundY} stroke="#94a3b8" />
      {/* oficina e viagem */}
      <rect x={10} y={groundY - 30} width={44} height={30} fill="#e0e7ff" stroke="#6366f1" />
      <path d={`M6,${groundY - 30} L32,${groundY - 46} L58,${groundY - 30} z`} fill="#c7d2fe" stroke="#6366f1" />
      <text x={32} y={groundY - 12} fontSize={9} textAnchor="middle" fill="#3730a3">oficina</text>
      <rect x={70} y={groundY - 18} width={34} height={14} rx={3} fill="#f1f5f9" stroke="#475569" />
      <circle cx={78} cy={groundY - 3} r={3} fill="#475569" />
      <circle cx={97} cy={groundY - 3} r={3} fill="#475569" />
      <Arrow x1={60} y1={groundY - 60} x2={bx - 60} y2={groundY - 60} label={`${number(input.distanceKm)} km × 2 (ida e volta)`} lx={(60 + bx - 60) / 2} ly={groundY - 66} />
      <text x={(60 + bx - 60) / 2} y={groundY - 44} fontSize={10} textAnchor="middle" fill="#64748b">viagem {hours(result.travelMinutes)}{result.travelCost > 0 ? ` · ${money(result.travelCost)}` : ""}</text>

      {/* prédio */}
      <rect x={bx} y={groundY - 165} width={bw} height={165} fill="#f8fafc" stroke="#94a3b8" />
      {Array.from({ length: 5 }, (_, i) => (
        <rect key={i} x={bx + 14 + (i % 3) * 36} y={groundY - 150 + Math.floor(i / 3) * 40} width={20} height={22} fill="#e2e8f0" />
      ))}
      {/* peça */}
      <rect x={bx - 4} y={signY - 10} width={bw * 0.8} height={14} rx={2} fill="#fef3c7" stroke={riskColor} strokeWidth={2} />
      <text x={bx + bw * 0.4 - 4} y={signY + 1} fontSize={9} textAnchor="middle" fill="#78350f">{pos.toLowerCase()} · {number(input.pieces)} pç</text>
      {/* altura */}
      <Arrow x1={bx + bw + 14} y1={groundY} x2={bx + bw + 14} y2={signY} label={`${number(input.heightM)} m`} lx={bx + bw + 18} ly={(groundY + signY) / 2 + 4} anchor="start" />
      <text x={bx + bw + 18} y={(groundY + signY) / 2 + 17} fontSize={9} fill="#64748b">×{number(result.heightMultiplier)}</text>

      {/* equipamento */}
      {kind === "escada" && <g stroke="#78716c" strokeWidth={2}><line x1={ex} y1={groundY} x2={bx - 6} y2={topY} /><line x1={ex + 10} y1={groundY} x2={bx + 2} y2={topY} /></g>}
      {kind === "andaime" && (
        <g stroke="#78716c" fill="none">
          {Array.from({ length: Math.max(1, Math.ceil((groundY - topY) / 30)) }, (_, i) => (
            <rect key={i} x={ex - 6} y={groundY - (i + 1) * 30} width={40} height={30} />
          ))}
        </g>
      )}
      {kind === "tesoura" && (
        <g stroke="#ea580c" strokeWidth={2} fill="none">
          <rect x={ex - 10} y={groundY - 10} width={50} height={8} fill="#fdba74" />
          <polyline points={`${ex - 6},${groundY - 10} ${ex + 34},${(groundY + topY) / 2} ${ex - 6},${topY + 10}`} />
          <polyline points={`${ex + 34},${groundY - 10} ${ex - 6},${(groundY + topY) / 2} ${ex + 34},${topY + 10}`} />
          <rect x={ex - 10} y={topY} width={50} height={10} fill="#fdba74" />
        </g>
      )}
      {(kind === "articulada" || kind === "munck") && (
        <g stroke={kind === "munck" ? "#2563eb" : "#ea580c"} strokeWidth={3} fill="none">
          <rect x={ex - 60} y={groundY - 22} width={kind === "munck" ? 70 : 40} height={18} fill={kind === "munck" ? "#bfdbfe" : "#fdba74"} strokeWidth={1.5} />
          <polyline points={`${ex - 40},${groundY - 22} ${ex - 20},${(groundY + topY) / 2} ${bx - 24},${topY + 6}`} />
          <rect x={bx - 32} y={topY - 4} width={22} height={12} fill="#fde68a" strokeWidth={1.5} />
        </g>
      )}
      {/* risco */}
      <rect x={300} y={6} width={134} height={30} rx={4} fill="#fff" stroke={riskColor} />
      <text x={308} y={19} fontSize={10} fill={riskColor} fontWeight={700}>Risco {RISK_LABEL[input.risk].toLowerCase()}</text>
      <text x={308} y={31} fontSize={9} fill="#64748b">{SCHEDULE_LABEL[input.schedule]} · equipe {number(input.team)}</text>
      <text x={10} y={16} fontSize={10} fill="#64748b">{eq?.name ?? "Sem equipamento"}{eq?.dailyRate ? ` · ${number(input.equipmentDays || 1)} diária(s)` : ""}</text>
    </svg>
  );
}

/* ---------------------------------------------------------- passo a passo */

type Step = { title: string; calc: ReactNode; value: string; strong?: boolean };

function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="space-y-1.5 text-sm">
      {steps.map((s, i) => (
        <li key={i} className={`flex gap-3 rounded-md px-2 py-1.5 ${s.strong ? "bg-indigo-100/70" : "bg-white/70"}`}>
          <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${s.strong ? "bg-indigo-700 text-white" : "bg-slate-200 text-slate-700"}`}>{i + 1}</span>
          <div className="min-w-0 flex-1">
            <div className="font-medium text-slate-800">{s.title}</div>
            <div className="text-xs text-slate-500">{s.calc}</div>
          </div>
          <div className={`shrink-0 text-right tabular-nums ${s.strong ? "font-semibold text-indigo-900" : "text-slate-700"}`}>{s.value}</div>
        </li>
      ))}
    </ol>
  );
}

function priceSteps(price: ItemResult, settings: PricingSettings, marginPercent: number, passMarginPercent: number): Step[] {
  const own = price.unitCost - price.passThroughCost;
  const ownDiv = 1 - price.deductionsPercent / 100;
  const passDed = Math.min(passMarginPercent + settings.taxPercent + settings.commissionPercent, 95);
  const steps: Step[] = [
    {
      title: "Preço do trabalho próprio",
      calc: <>custo {money(own)} ÷ (1 − margem {pct(marginPercent)} − impostos {pct(settings.taxPercent)} − comissão {pct(settings.commissionPercent)}) = ÷ {number(ownDiv)}</>,
      value: money(price.passThroughCost > 0 ? own / ownDiv : price.unitPrice),
    },
  ];
  if (price.passThroughCost > 0)
    steps.push({
      title: "Preço do repasse",
      calc: <>repasse {money(price.passThroughCost)} ÷ (1 − margem de repasse {pct(passMarginPercent)} − impostos − comissão) = ÷ {number(1 - passDed / 100)}</>,
      value: money(price.passThroughCost / (1 - passDed / 100)),
    });
  steps.push({ title: "Preço de venda (unidade)", calc: <>margem, impostos e comissão saem de dentro do preço, não somam por cima do custo</>, value: money(price.unitPrice), strong: true });
  return steps;
}

export function LetterSteps({ input, result, cfg, price, settings, marginPercent }: {
  input: LetterInput; result: LetterResult; cfg: LetterConfig; price: ItemResult; settings: PricingSettings; marginPercent: number;
}) {
  const font = cfg.fonts[input.fontIndex] ?? cfg.fonts[0];
  const density = cfg.ledModulesPerM2[input.lighting] ?? 0;
  const ps = result.powerSupplies;
  const steps: Step[] = [
    { title: "Letras", calc: input.letterCount > 0 ? "informado à mão" : <>caracteres de “{input.text.trim() || "—"}” sem espaços</>, value: String(result.letters) },
    { title: "Largura de cada letra", calc: <>altura {number(input.heightCm)} cm × largura da fonte {number(font?.widthFactor ?? 0)}</>, value: `${number(result.widthCm)} cm` },
    { title: "Área de frente (acrílico)", calc: <>{number(input.heightCm)} × {number(result.widthCm)} cm × preenchimento {number(font?.fillFactor ?? 0)} × {result.letters} letras</>, value: `${number(result.frontAreaM2)} m²` },
    { title: "Contorno e lateral", calc: <>altura × contorno {number(font?.perimeterFactor ?? 0)} × {result.letters} = {number(result.perimeterM)} m; × profundidade {number(input.depthCm)} cm</>, value: `${number(result.sideAreaM2)} m²` },
  ];
  if (input.lighting !== "SEM_LUZ")
    steps.push({
      title: "LED e fonte",
      calc: <>{number(result.frontAreaM2)} m² × {number(density)} módulos/m² = {result.ledModules} módulos × {number(cfg.ledWattsPerModule)} W × folga {number(cfg.powerMargin)} = {Math.round(result.watts)} W{ps ? ` → ${ps.count}× fonte de ${ps.watts} W` : ""}</>,
      value: `${result.ledModules} mód.`,
    });
  steps.push(
    {
      title: "Insumos",
      calc: price.materials.map((m) => `${m.name}: ${number(m.consumption)} ${UNIT_LABEL[m.unit] ?? m.unit} × ${money(m.unitCost)}`).join(" · ") || "nenhum",
      value: money(price.materialCost),
    },
    { title: "Perda", calc: <>{pct(settings.wastePercent)} sobre os insumos</>, value: money(price.wasteCost) },
    ...(result.printKg > 0
      ? [{
          title: "Impressão 3D (horas de impressora)",
          calc: <>área impressa × parede {number(cfg.print.wallMm)} mm × {number(cfg.print.density)} g/cm³ + perda {pct(cfg.print.wastePercent)} = {number(result.printKg)} kg; ÷ {number(cfg.print.gramsPerHour)} g/h = {hours(result.printMinutes)} × {money(cfg.print.printerHourCost)}/h</>,
          value: money(result.printCost),
        }]
      : []),
    { title: "Máquina (corte a laser)", calc: <>{result.machineMinutes === 0 ? "nada cortado a laser · " : ""}{hours(result.machineMinutes)} × {money(settings.machineHourCost)}/h</>, value: money(price.machineCost) },
    { title: "Mão de obra (montagem, LED, pintura, teste)", calc: <>{hours(result.laborMinutes)} × {money(settings.laborHourCost)}/h</>, value: money(price.laborCost) },
    { title: "Custo de uma unidade", calc: "insumos + perda + máquina + mão de obra + extras", value: money(price.unitCost), strong: true },
    ...priceSteps(price, settings, marginPercent, 0),
  );
  if (result.letters > 0)
    steps.push({ title: "Conferência com o mercado", calc: <>÷ {result.letters} letras ÷ {number(input.heightCm)} cm</>, value: `${money(price.unitPrice / result.letters / (input.heightCm || 1))}/cm` });
  return <Steps steps={steps} />;
}

export function InstallSteps({ input, result, cfg, price, settings, marginPercent, passMarginPercent }: {
  input: InstallInput; result: InstallResult; cfg: InstallConfig; price: ItemResult; settings: PricingSettings; marginPercent: number; passMarginPercent: number;
}) {
  const position = cfg.positions[input.positionIndex] ?? cfg.positions[0];
  const surface = cfg.surfaces[input.surfaceIndex] ?? cfg.surfaces[0];
  const eq = cfg.equipment[input.equipmentIndex];
  const steps: Step[] = [
    {
      title: "Tempo base",
      calc: <>({number(input.pieces)} peças × {number(position?.minutesPerPiece ?? 0)} min + {number(input.areaM2)} m² × {number(position?.minutesPerM2 ?? 0)} min) × superfície {number(surface?.multiplier ?? 1)}</>,
      value: hours(result.baseMinutes),
    },
    {
      title: "Horas da equipe no local",
      calc: <>× altura {number(result.heightMultiplier)} × risco {number(cfg.riskMultipliers[input.risk])} × horário {number(cfg.scheduleMultipliers[input.schedule])} × {number(input.team)} pessoa(s)</>,
      value: hours(result.workMinutes),
    },
    { title: "Viagem", calc: <>{number(input.distanceKm)} km × 2 ÷ {number(cfg.avgSpeedKmh)} km/h × {number(input.team)} pessoa(s)</>, value: hours(result.travelMinutes) },
  ];
  if (input.electricalM > 0) steps.push({ title: "Elétrica", calc: <>{number(input.electricalM)} m × {number(cfg.electricalMinutesPerM)} min</>, value: hours(result.electricalMinutes) });
  steps.push(
    { title: "Mão de obra", calc: <>{hours(result.laborMinutes)} × {money(settings.laborHourCost)}/h</>, value: money(price.laborCost) },
    {
      title: "Extras",
      calc: <>veículo {money(result.travelCost)} + fixação {money(result.fixingCost)} + elétrica {money(result.electricalCost)} + EPI {pct(cfg.epiPercent)} {money(result.epiCost)}</>,
      value: money(price.extraCost),
    },
  );
  if (result.passThroughCost > 0)
    steps.push({
      title: "Repasse (equipamento e taxas)",
      calc: <>{eq?.name ?? "equipamento"}: {money(eq?.dailyRate ?? 0)} × {number(Math.max(1, input.equipmentDays))} + frete {money(eq?.freight ?? 0)}; taxas {money(input.fees)}</>,
      value: money(result.passThroughCost),
    });
  steps.push({ title: "Custo total", calc: "mão de obra + extras + repasse", value: money(price.unitCost), strong: true }, ...priceSteps(price, settings, marginPercent, passMarginPercent));
  return <Steps steps={steps} />;
}

/** Bloco recolhível com o desenho e o passo a passo. */
export function GuideBox({ diagram, steps }: { diagram: ReactNode; steps: ReactNode }) {
  return (
    <details open className="group rounded-lg border border-slate-200 bg-white/60">
      <summary className="cursor-pointer select-none px-3 py-2 text-sm font-semibold text-slate-700">
        Guia visual: desenho e como chegamos no preço
      </summary>
      <div className="grid gap-4 p-3 lg:grid-cols-2">
        <div className="self-start rounded-md border border-slate-100 bg-white p-2 lg:sticky lg:top-4">{diagram}</div>
        <div>{steps}</div>
      </div>
    </details>
  );
}
