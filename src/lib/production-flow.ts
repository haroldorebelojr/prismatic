import { PRODUCTION_FLOW } from "./format";

export type Stage = (typeof PRODUCTION_FLOW)[number];

/** Etapas vizinhas de uma ordem; "Instalação" só entra quando a ordem tem instalação. */
export function neighborStages(status: string, hasInstall: boolean): { prev?: Stage; next?: Stage } {
  // uma ordem que já está em Instalação continua com a etapa, mesmo sem item de instalação
  const flow = PRODUCTION_FLOW.filter((s) => s !== "INSTALACAO" || hasInstall || status === "INSTALACAO");
  const i = (flow as string[]).indexOf(status);
  return i < 0 ? {} : { prev: flow[i - 1], next: flow[i + 1] };
}
