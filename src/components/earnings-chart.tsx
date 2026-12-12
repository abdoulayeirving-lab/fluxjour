"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChartPoint } from "@/lib/portfolio";
import { cn } from "@/lib/format";

interface EarningsChartProps {
  series14d: ChartPoint[];
  series30d: ChartPoint[];
}

function formatFcfaTick(val: number) {
  if (val >= 1_000_000) {
    return `${(val / 1_000_000).toFixed(1).replace(".0", "")}M`;
  }
  if (val >= 1_000) {
    return `${Math.round(val / 1_000)}k`;
  }
  return `${val}`;
}

function formatFcfaTooltip(val: number) {
  return `${Math.round(val)
    .toLocaleString("fr-FR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
    .replace(/[\u202f\u00a0]/g, " ")} FCFA`;
}

export function EarningsChart({ series14d, series30d }: EarningsChartProps) {
  const [range, setRange] = useState<"14d" | "30d">("14d");
  const [metric, setMetric] = useState<"cumulative" | "daily">("cumulative");

  const data = range === "14d" ? series14d : series30d;
  const totalInRange = data.reduce((sum, p) => sum + p.dailyYieldFcfa, 0);

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            Évolution des gains quotidiens
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Total encaissé sur la période :{" "}
            <span className="font-num font-semibold text-emerald-700">
              +{formatFcfaTooltip(totalInRange)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMetric("cumulative")}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                metric === "cumulative"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              Cumulé
            </button>
            <button
              type="button"
              onClick={() => setMetric("daily")}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                metric === "daily"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              Par jour
            </button>
          </div>

          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setRange("14d")}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                range === "14d"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              14j
            </button>
            <button
              type="button"
              onClick={() => setRange("30d")}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors",
                range === "30d"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              30j
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 h-[205px] w-full min-w-0 sm:mt-6 sm:h-[250px]">
        {totalInRange === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 text-center">
            <p className="text-sm font-semibold text-slate-700">
              Aucun gain quotidien encaissé sur cette période
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500">
              Vos versements journaliers apparaîtront ici dès que vous réclamerez
              votre premier cycle de 24h.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {metric === "cumulative" ? (
              <AreaChart
                data={data}
                margin={{ top: 6, right: 6, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="emeraldAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#059669" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#059669" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  minTickGap={22}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  tickFormatter={formatFcfaTick}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E2E8F0",
                    borderRadius: "12px",
                    boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [
                    `+${formatFcfaTooltip(Number(value ?? 0))}`,
                    "Gains cumulés",
                  ]}
                  labelStyle={{ color: "#0F172A", fontWeight: 600, marginBottom: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="cumulativeYieldFcfa"
                  stroke="#059669"
                  strokeWidth={2.25}
                  fill="url(#emeraldAreaFill)"
                  activeDot={{ r: 5, fill: "#059669", stroke: "#FFFFFF", strokeWidth: 2 }}
                />
              </AreaChart>
            ) : (
              <BarChart
                data={data}
                margin={{ top: 6, right: 6, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  minTickGap={22}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  tickFormatter={formatFcfaTick}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    borderColor: "#E2E8F0",
                    borderRadius: "12px",
                    boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.08)",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [
                    `+${formatFcfaTooltip(Number(value ?? 0))}`,
                    "Gain du jour",
                  ]}
                  labelStyle={{ color: "#0F172A", fontWeight: 600, marginBottom: 4 }}
                />
                <Bar
                  dataKey="dailyYieldFcfa"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
