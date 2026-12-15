/** Ferramentas de consulta (só leitura) que os agentes usam para ver os dados reais do sistema. */
import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, lt, lte, ne, notInArray, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { accountBalances } from "@/lib/finance-server";
import { addDays, addMonths, hourlyCost } from "@/lib/finance";
import { todayISO } from "@/lib/format";
import { suggestedPurchase } from "@/lib/operations";
import { stockRows } from "@/lib/operations-server";
import { tool, type AgentTool } from "./run";

const n = (v: unknown) => Math.round(Number(v) * 100) / 100;
const str = { type: "string" };
const nstr = { type: ["string", "null"] };
const like = (t: unknown) => `%${String(t ?? "").trim()}%`;

export const buscarInsumos = tool(
  "buscar_insumos",
  "Procura insumos (chapas, LED, fontes, filamentos...) por nome, SKU ou categoria e devolve estoque, mínimo, reservado para ordens, a caminho e custo. Texto vazio lista os que estão abaixo do mínimo.",
  { texto: { ...str, description: "parte do nome, SKU ou categoria; vazio = abaixo do mínimo" } },
  async ({ texto }) => {
    const m = schema.materials;
    const t = String(texto ?? "").trim();
    const rows = await db
      .select()
      .from(m)
      .where(and(eq(m.active, true), t ? or(ilike(m.name, like(t)), ilike(m.sku, like(t)), ilike(m.category, like(t))) : sql`${m.stockQty} < ${m.minStockQty}`))
      .orderBy(asc(m.name))
      .limit(40);
    const st = await stockRows(rows.map((r) => r.id));
    return rows.map((r) => {
      const s = st.get(r.id)!;
      return { id: r.id, link: `/estoque/${r.id}`, nome: r.name, sku: r.sku, categoria: r.category, unidade: r.unit, estoque: n(s.stock), minimo: n(s.min), reservado: n(s.reserved), a_caminho: n(s.onOrder), comprar_sugerido: n(suggestedPurchase(s)), custo_unitario: n(r.unitCost) };
    });
  },
);

export const listarOrdens = tool(
  "listar_ordens_producao",
  "Lista ordens de produção (OP). situacao: ABERTAS (todas não entregues), ATRASADAS, ou um status (AGUARDANDO, PRODUCAO, ACABAMENTO, PRONTO, INSTALACAO, ENTREGUE).",
  { situacao: { type: "string", enum: ["ABERTAS", "ATRASADAS", "AGUARDANDO", "PRODUCAO", "ACABAMENTO", "PRONTO", "INSTALACAO", "ENTREGUE"] } },
  async ({ situacao }) => {
    const o = schema.productionOrders;
    const today = todayISO();
    const where: SQL[] = [];
    if (situacao === "ABERTAS" || situacao === "ATRASADAS") where.push(notInArray(o.status, ["ENTREGUE", "CANCELADO"]));
    else where.push(eq(o.status, situacao as (typeof schema.productionStatus.enumValues)[number]));
    if (situacao === "ATRASADAS") where.push(lt(o.dueDate, today));
    const rows = await db
      .select({ o, cliente: schema.customers.name })
      .from(o)
      .innerJoin(schema.customers, eq(schema.customers.id, o.customerId))
      .where(and(...where))
      .orderBy(asc(o.dueDate))
      .limit(50);
    return rows.map(({ o: x, cliente }) => ({ op: x.number, link: `/producao/${x.id}`, titulo: x.title, cliente, status: x.status, prazo: x.dueDate, atrasada: Boolean(x.dueDate && x.dueDate < today && !["ENTREGUE", "CANCELADO"].includes(x.status)), urgente: x.priority > 0, insumos_baixados: x.materialsIssued }));
  },
);

export const buscarOrcamentos = tool(
  "buscar_orcamentos",
  "Procura orçamentos por texto (título ou cliente) e/ou status (RASCUNHO, ENVIADO, APROVADO, RECUSADO, CANCELADO). Use null para não filtrar.",
  { texto: nstr, status: { anyOf: [{ type: "string", enum: ["RASCUNHO", "ENVIADO", "APROVADO", "RECUSADO", "CANCELADO"] }, { type: "null" }] } },
  async ({ texto, status }) => {
    const q = schema.quotes;
    const where: SQL[] = [];
    if (texto) where.push(or(ilike(q.title, like(texto)), ilike(schema.customers.name, like(texto)))!);
    if (status) where.push(eq(q.status, status as (typeof schema.quoteStatus.enumValues)[number]));
    const rows = await db
      .select({ q, cliente: schema.customers.name })
      .from(q)
      .innerJoin(schema.customers, eq(schema.customers.id, q.customerId))
      .where(and(...where))
      .orderBy(desc(q.number))
      .limit(30);
    return rows.map(({ q: x, cliente }) => ({ numero: x.number, link: `/orcamentos/${x.id}`, titulo: x.title, cliente, status: x.status, total: n(x.total), custo: n(x.totalCost), criado: x.createdAt.toISOString().slice(0, 10), validade: x.validUntil }));
  },
);

export const buscarClientes = tool(
  "buscar_clientes",
  "Procura clientes por nome, documento, telefone ou cidade. Devolve contato e quanto o cliente tem em aberto a pagar para a empresa.",
  { texto: str },
  async ({ texto }) => {
    const c = schema.customers;
    const rows = await db
      .select()
      .from(c)
      .where(or(ilike(c.name, like(texto)), ilike(c.document, like(texto)), ilike(c.phone, like(texto)), ilike(c.city, like(texto))))
      .orderBy(asc(c.name))
      .limit(20);
    if (!rows.length) return [];
    const fe = schema.financialEntries;
    const open = await db
      .select({ id: fe.customerId, v: sql<string>`sum(${fe.amount} - ${fe.paidAmount})` })
      .from(fe)
      .where(and(eq(fe.type, "RECEBER"), inArray(fe.status, ["ABERTO", "PARCIAL"]), inArray(fe.customerId, rows.map((r) => r.id))))
      .groupBy(fe.customerId);
    const map = new Map(open.map((o) => [o.id, n(o.v)]));
    return rows.map((r) => ({ id: r.id, link: `/clientes/${r.id}`, nome: r.name, documento: r.document, contato: r.contactName, telefone: r.phone, email: r.email, cidade: r.city, uf: r.state, em_aberto: map.get(r.id) ?? 0 }));
  },
);

export const resumoFinanceiro = tool(
  "resumo_financeiro",
  "Saldo das contas, total vencido a receber e a pagar, e o que vence nos próximos 7 e 30 dias.",
  {},
  async () => {
    const today = todayISO();
    const fe = schema.financialEntries;
    const open = sql`${fe.amount} - ${fe.paidAmount}`;
    const [r] = await db
      .select({
        receber_vencido: sql<string>`coalesce(sum(${open}) filter (where ${fe.type}='RECEBER' and ${fe.dueDate} < ${today}),0)`,
        pagar_vencido: sql<string>`coalesce(sum(${open}) filter (where ${fe.type}='PAGAR' and ${fe.dueDate} < ${today}),0)`,
        receber_7d: sql<string>`coalesce(sum(${open}) filter (where ${fe.type}='RECEBER' and ${fe.dueDate} between ${today} and ${addDays(today, 7)}),0)`,
        pagar_7d: sql<string>`coalesce(sum(${open}) filter (where ${fe.type}='PAGAR' and ${fe.dueDate} between ${today} and ${addDays(today, 7)}),0)`,
        receber_30d: sql<string>`coalesce(sum(${open}) filter (where ${fe.type}='RECEBER' and ${fe.dueDate} between ${today} and ${addDays(today, 30)}),0)`,
        pagar_30d: sql<string>`coalesce(sum(${open}) filter (where ${fe.type}='PAGAR' and ${fe.dueDate} between ${today} and ${addDays(today, 30)}),0)`,
      })
      .from(fe)
      .where(inArray(fe.status, ["ABERTO", "PARCIAL"]));
    const accounts = (await accountBalances()).filter((a) => a.active).map((a) => ({ conta: a.name, saldo: a.balance }));
    return { hoje: today, contas: accounts, saldo_total: n(accounts.reduce((s, a) => s + a.saldo, 0)), ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, n(v)])), link: "/financeiro" };
  },
);

export const listarTitulos = tool(
  "listar_titulos",
  "Lista contas a receber ou a pagar em aberto. situacao: VENCIDOS ou A_VENCER. ate: data limite AAAA-MM-DD (null = sem limite).",
  { tipo: { type: "string", enum: ["RECEBER", "PAGAR"] }, situacao: { type: "string", enum: ["VENCIDOS", "A_VENCER"] }, ate: nstr },
  async ({ tipo, situacao, ate }) => {
    const fe = schema.financialEntries;
    const today = todayISO();
    const where: SQL[] = [eq(fe.type, tipo as "RECEBER" | "PAGAR"), inArray(fe.status, ["ABERTO", "PARCIAL"])];
    where.push(situacao === "VENCIDOS" ? lt(fe.dueDate, today) : gte(fe.dueDate, today));
    if (typeof ate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(ate)) where.push(lte(fe.dueDate, ate));
    const rows = await db
      .select({ e: fe, cliente: schema.customers.name, fornecedor: schema.suppliers.name, cliente_tel: schema.customers.phone })
      .from(fe)
      .leftJoin(schema.customers, eq(schema.customers.id, fe.customerId))
      .leftJoin(schema.suppliers, eq(schema.suppliers.id, fe.supplierId))
      .where(and(...where))
      .orderBy(asc(fe.dueDate))
      .limit(60);
    return rows.map(({ e, cliente, fornecedor, cliente_tel }) => ({ id: e.id, link: `/financeiro/${e.id}`, descricao: e.description, categoria: e.category, cliente, cliente_tel, fornecedor, vencimento: e.dueDate, em_aberto: n(Number(e.amount) - Number(e.paidAmount)), dias_atraso: e.dueDate < today ? Math.round((Date.parse(today) - Date.parse(e.dueDate)) / 86400000) : 0 }));
  },
);

export const agenda = tool(
  "agenda_entregas",
  "Entregas, instalações, retiradas e visitas agendadas entre duas datas (AAAA-MM-DD), com equipe e endereço. Inclui as atrasadas não concluídas.",
  { de: str, ate: str },
  async ({ de, ate }) => {
    const d = schema.deliveries;
    const rows = await db
      .select({ d, cliente: schema.customers.name, op: schema.productionOrders.number })
      .from(d)
      .innerJoin(schema.customers, eq(schema.customers.id, d.customerId))
      .leftJoin(schema.productionOrders, eq(schema.productionOrders.id, d.productionOrderId))
      .where(and(ne(d.status, "CANCELADA"), or(and(gte(d.date, String(de)), lte(d.date, String(ate))), and(lt(d.date, todayISO()), inArray(d.status, ["AGENDADA", "EM_ROTA"])))))
      .orderBy(asc(d.date), asc(d.time))
      .limit(60);
    const emps = await db.select({ id: schema.employees.id, name: schema.employees.name }).from(schema.employees);
    const names = new Map(emps.map((e) => [e.id, e.name]));
    return rows.map(({ d: x, cliente, op }) => ({ id: x.id, link: `/entregas/${x.id}`, tipo: x.kind, status: x.status, data: x.date, hora: x.time, cliente, op, endereco: x.address, equipe: x.team.map((t) => names.get(t)).filter(Boolean), veiculo: x.vehicle }));
  },
);

export const equipeHoras = tool(
  "equipe_horas",
  "Equipe: custo real da hora de cada pessoa e horas apontadas no mês (AAAA-MM; null = mês atual). Também compara horas apontadas × orçadas nas ordens abertas.",
  { mes: nstr },
  async ({ mes }) => {
    const month = typeof mes === "string" && /^\d{4}-\d{2}$/.test(mes) ? mes : todayISO().slice(0, 7);
    const from = `${month}-01`;
    const t = schema.timeEntries;
    const emps = await db.select().from(schema.employees).where(eq(schema.employees.active, true));
    const mins = await db.select({ id: t.employeeId, m: sql<number>`sum(${t.minutes})::int` }).from(t).where(and(gte(t.date, from), lt(t.date, addMonths(from, 1)))).groupBy(t.employeeId);
    const mm = new Map(mins.map((x) => [x.id, x.m]));
    const ops = await db.execute<{ id: number; number: number; title: string; real: number; orcado: string }>(sql`
      select o.id, o.number, o.title,
        coalesce((select sum(minutes) from time_entries te where te.production_order_id = o.id), 0)::int as real,
        coalesce((select sum(labor_minutes) from production_order_items i where i.production_order_id = o.id), 0) as orcado
      from production_orders o where o.status not in ('CANCELADO') order by o.number desc limit 30`);
    return {
      mes: month,
      pessoas: emps.map((e) => ({ nome: e.name, funcao: e.role, custo_hora: hourlyCost({ monthlyPay: Number(e.monthlyPay), chargesPercent: Number(e.chargesPercent), hoursPerMonth: Number(e.hoursPerMonth) }), horas_no_mes: n((mm.get(e.id) ?? 0) / 60) })),
      ordens: ops.rows.map((o) => ({ op: o.number, link: `/producao/${o.id}`, titulo: o.title, horas_apontadas: n(o.real / 60), horas_orcadas: n(Number(o.orcado) / 60) })),
    };
  },
);

export const sugestaoCompra = tool(
  "sugestao_compra",
  "O que precisa comprar: insumos abaixo do mínimo ou faltando para ordens abertas, já descontando o que está a caminho, com fornecedor preferido e prazo de entrega dele.",
  {},
  async () => {
    const [mats, rows, sups] = await Promise.all([
      db.select().from(schema.materials).where(eq(schema.materials.active, true)),
      stockRows(),
      db.select().from(schema.suppliers),
    ]);
    const sm = new Map(sups.map((s) => [s.id, s]));
    return mats
      .map((m) => ({ m, r: rows.get(m.id)!, buy: suggestedPurchase(rows.get(m.id)!) }))
      .filter((x) => x.buy > 0)
      .map(({ m, r, buy }) => {
        const s = m.supplierId ? sm.get(m.supplierId) : undefined;
        return { insumo_id: m.id, nome: m.name, unidade: m.unit, estoque: n(r.stock), reservado: n(r.reserved), a_caminho: n(r.onOrder), minimo: n(r.min), comprar: n(buy), custo_unitario: n(m.unitCost), fornecedor_id: s?.id ?? null, fornecedor: s?.name ?? null, prazo_dias: s?.leadTimeDays ?? null };
      });
  },
);

export const READ_TOOLS: AgentTool[] = [buscarInsumos, listarOrdens, buscarOrcamentos, buscarClientes, resumoFinanceiro, listarTitulos, agenda, equipeHoras, sugestaoCompra];
