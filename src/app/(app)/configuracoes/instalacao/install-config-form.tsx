"use client";

import { useState, useTransition } from "react";
import { cellNum, cellText, Num, RowsEditor } from "@/components/config-fields";
import { FormError } from "@/components/ui";
import { RISK_HINT, RISK_LABEL, SCHEDULE_LABEL, type InstallConfig, type Risk, type Schedule } from "@/lib/calc-config";
import { saveInstallConfig } from "../calc-actions";
import { Help } from "@/components/help";
import { INSTALL_CONFIG_HELP } from "@/lib/calc-help";

export function InstallConfigForm({ initial }: { initial: InstallConfig }) {
  const [c, setC] = useState(initial);
  const [msg, setMsg] = useState<{ ok?: boolean; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const set = (patch: Partial<InstallConfig>) => setC({ ...c, ...patch });

  return (
    <div className="space-y-6">
      <section className="card grid gap-4 p-6 md:grid-cols-4">
        <h2 className="font-semibold md:col-span-4">Deslocamento, materiais e repasse</h2>
        <Num label="Custo do veículo" help={INSTALL_CONFIG_HELP.costPerKm} suffix="R$/km" value={c.costPerKm} onChange={(costPerKm) => set({ costPerKm })} hint="Combustível, desgaste, pedágio médio" />
        <Num label="Velocidade média" help={INSTALL_CONFIG_HELP.avgSpeedKmh} suffix="km/h" value={c.avgSpeedKmh} onChange={(avgSpeedKmh) => set({ avgSpeedKmh })} hint="Para o tempo de viagem da equipe" />
        <Num label="Fixação por peça" help={INSTALL_CONFIG_HELP.fixing} suffix="R$" value={c.fixingCostPerPiece} onChange={(fixingCostPerPiece) => set({ fixingCostPerPiece })} hint="Chumbadores, parafusos, silicone" />
        <Num label="EPI e seguro" help={INSTALL_CONFIG_HELP.epiPercent} suffix="% da mão de obra" value={c.epiPercent} onChange={(epiPercent) => set({ epiPercent })} />
        <Num label="Elétrica: material" help={INSTALL_CONFIG_HELP.electrical} suffix="R$/m" value={c.electricalCostPerM} onChange={(electricalCostPerM) => set({ electricalCostPerM })} />
        <Num label="Elétrica: tempo" suffix="min/m" value={c.electricalMinutesPerM} onChange={(electricalMinutesPerM) => set({ electricalMinutesPerM })} />
        <Num label="Margem de repasse" help={INSTALL_CONFIG_HELP.passThroughMarginPercent} suffix="%" value={c.passThroughMarginPercent} onChange={(passThroughMarginPercent) => set({ passThroughMarginPercent })} hint="Sobre aluguel de equipamento e taxas" />
      </section>

      <section className="card grid gap-4 p-6 md:grid-cols-4">
        <h2 className="font-semibold md:col-span-4">Multiplicadores de tempo<Help title="Multiplicadores de tempo">{INSTALL_CONFIG_HELP.riskMultipliers} {INSTALL_CONFIG_HELP.scheduleMultipliers}</Help></h2>
        {(Object.keys(RISK_LABEL) as Risk[]).map((r) => (
          <Num key={r} label={`Risco ${RISK_LABEL[r].toLowerCase()}`} hint={RISK_HINT[r]} value={c.riskMultipliers[r]} onChange={(v) => set({ riskMultipliers: { ...c.riskMultipliers, [r]: v } })} />
        ))}
        {(Object.keys(SCHEDULE_LABEL) as Schedule[]).map((s) => (
          <Num key={s} label={`Horário ${SCHEDULE_LABEL[s].toLowerCase()}`} value={c.scheduleMultipliers[s]} onChange={(v) => set({ scheduleMultipliers: { ...c.scheduleMultipliers, [s]: v } })} />
        ))}
      </section>

      <section className="card p-6">
        <h2 className="mb-1 font-semibold">Faixas de altura<Help title="Faixas de altura">{INSTALL_CONFIG_HELP.heightBands}</Help></h2>
        <p className="mb-4 text-sm text-slate-500">A altura de trabalho cai na primeira faixa cujo limite ela não passa.</p>
        <RowsEditor
          rows={c.heightBands}
          onChange={(heightBands) => set({ heightBands })}
          newRow={() => ({ label: "Nova faixa", upToM: 10, multiplier: 1 })}
          addLabel="+ Faixa"
          columns={[
            { label: "Nome", render: (r, s) => cellText(r.label, (label) => s({ label })) },
            { label: "Até (m)", render: (r, s) => cellNum(r.upToM, (upToM) => s({ upToM })) },
            { label: "Multiplicador", render: (r, s) => cellNum(r.multiplier, (multiplier) => s({ multiplier })) },
          ]}
        />
      </section>

      <section className="card p-6">
        <h2 className="mb-1 font-semibold">Posições de instalação<Help title="Posições de instalação">{INSTALL_CONFIG_HELP.positions}</Help></h2>
        <p className="mb-4 text-sm text-slate-500">Tempo base de uma pessoa = peças × min/peça + área × min/m², antes dos multiplicadores.</p>
        <RowsEditor
          rows={c.positions}
          onChange={(positions) => set({ positions })}
          newRow={() => ({ name: "Nova posição", minutesPerPiece: 20, minutesPerM2: 30 })}
          addLabel="+ Posição"
          columns={[
            { label: "Posição", render: (r, s) => cellText(r.name, (name) => s({ name })) },
            { label: "Min por peça", render: (r, s) => cellNum(r.minutesPerPiece, (minutesPerPiece) => s({ minutesPerPiece })) },
            { label: "Min por m²", render: (r, s) => cellNum(r.minutesPerM2, (minutesPerM2) => s({ minutesPerM2 })) },
          ]}
        />
      </section>

      <section className="card p-6">
        <h2 className="mb-4 font-semibold">Superfícies<Help title="Superfícies">{INSTALL_CONFIG_HELP.surfaces}</Help></h2>
        <RowsEditor
          rows={c.surfaces}
          onChange={(surfaces) => set({ surfaces })}
          newRow={() => ({ name: "Nova superfície", multiplier: 1 })}
          addLabel="+ Superfície"
          columns={[
            { label: "Superfície", render: (r, s) => cellText(r.name, (name) => s({ name })) },
            { label: "Multiplicador", render: (r, s) => cellNum(r.multiplier, (multiplier) => s({ multiplier })) },
          ]}
        />
      </section>

      <section className="card p-6">
        <h2 className="mb-1 font-semibold">Equipamentos<Help title="Equipamentos">{INSTALL_CONFIG_HELP.equipment}</Help></h2>
        <p className="mb-4 text-sm text-slate-500">Valores iniciais são estimativas. Troque pelos preços dos seus fornecedores.</p>
        <RowsEditor
          rows={c.equipment}
          onChange={(equipment) => set({ equipment })}
          newRow={() => ({ name: "Novo equipamento", dailyRate: 0, freight: 0 })}
          addLabel="+ Equipamento"
          columns={[
            { label: "Equipamento", render: (r, s) => cellText(r.name, (name) => s({ name })) },
            { label: "Diária (R$)", render: (r, s) => cellNum(r.dailyRate, (dailyRate) => s({ dailyRate })) },
            { label: "Frete (R$)", render: (r, s) => cellNum(r.freight, (freight) => s({ freight })) },
          ]}
        />
      </section>

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending} onClick={() => start(async () => setMsg(await saveInstallConfig(c)))}>
          {pending ? "Salvando..." : "Salvar instalação"}
        </button>
        {msg?.ok && <span className="text-sm text-emerald-700">Configurações salvas.</span>}
        <FormError message={msg?.error} />
      </div>
    </div>
  );
}
