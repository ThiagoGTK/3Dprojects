"use client";
/**
 * Gráficos do dashboard (Recharts).
 * Boas práticas aplicadas: uma série por gráfico (o título identifica a série, sem legenda),
 * um único eixo Y, grade discreta, marcas finas e tooltip ao passar o mouse.
 * Cores validadas para contraste e daltonismo no fundo escuro: roxo #8b5cf6 e ciano #0ea5c6.
 */
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { day: string; revenue: number; orders: number };
const REVENUE = "#8b5cf6";
const ORDERS = "#0ea5c6";
const AXIS = { stroke: "#6b6b85", fontSize: 11, tickLine: false, axisLine: false } as const;
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const shortDay = (d: string) => { const [, m, dd] = d.split("-"); return `${dd}/${m}`; };

function TooltipBox({ active, payload, label, kind }: { active?: boolean; payload?: { value: number }[]; label?: string; kind: "revenue" | "orders" }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line-strong bg-surface-2 px-3 py-2 text-xs shadow-xl">
      <p className="text-subtle">{label && shortDay(label)}</p>
      <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-fg">
        <span className="size-2 rounded-full" style={{ background: kind === "revenue" ? REVENUE : ORDERS }} />
        {kind === "revenue" ? brl(payload[0].value) : `${payload[0].value} pedido(s)`}
      </p>
    </div>
  );
}

export function RevenueChart({ data }: { data: Point[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={REVENUE} stopOpacity={0.35} />
            <stop offset="100%" stopColor={REVENUE} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#24243a" strokeDasharray="0" vertical={false} />
        <XAxis dataKey="day" tickFormatter={shortDay} {...AXIS} minTickGap={24} />
        <YAxis {...AXIS} width={64} tickFormatter={(v) => `R$ ${v}`} />
        <Tooltip content={<TooltipBox kind="revenue" />} cursor={{ stroke: "#34345a" }} />
        <Area type="monotone" dataKey="revenue" stroke={REVENUE} strokeWidth={2} fill="url(#rev)" activeDot={{ r: 5, stroke: "#0e0e19", strokeWidth: 2 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function OrdersChart({ data }: { data: Point[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap={2}>
        <CartesianGrid stroke="#24243a" vertical={false} />
        <XAxis dataKey="day" tickFormatter={shortDay} {...AXIS} minTickGap={24} />
        <YAxis {...AXIS} width={32} allowDecimals={false} />
        <Tooltip content={<TooltipBox kind="orders" />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
        <Bar dataKey="orders" fill={ORDERS} radius={[4, 4, 0, 0]} maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}
