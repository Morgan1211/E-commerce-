"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { SeriesPoint } from "@/lib/services/analytics";

export function RevenueChart({ data, previous }: { data: SeriesPoint[]; previous: SeriesPoint[] }) {
  const [range, setRange] = useState<7 | 14 | 30>(14);
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");

  const slice = data.slice(-range);
  const compareSlice = previous.slice(-range);
  const merged = slice.map((point, index) => ({
    ...point,
    previous: compareSlice[index]?.[metric] ?? 0,
  }));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-lg bg-ink-50 p-0.5">
          {(["revenue", "orders"] as const).map((option) => (
            <button
              key={option}
              onClick={() => setMetric(option)}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-[11.5px] font-semibold capitalize transition-colors",
                metric === option ? "bg-white text-ink-900 shadow-sm" : "text-ink-500",
              )}
            >
              {option}
            </button>
          ))}
        </div>
        <div className="flex rounded-lg bg-ink-50 p-0.5">
          {([7, 14, 30] as const).map((option) => (
            <button
              key={option}
              onClick={() => setRange(option)}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors",
                range === option ? "bg-white text-ink-900 shadow-sm" : "text-ink-500",
              )}
            >
              {option}d
            </button>
          ))}
        </div>
      </div>

      <div className="h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={merged} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF5A00" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#FF5A00" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#F4F6F9" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "#A3AEBF" }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 10, fill: "#A3AEBF" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value) => (metric === "revenue" ? `${Math.round(value / 1000)}k` : String(value))}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                border: "1px solid #E7EAF0",
                fontSize: 12,
                boxShadow: "0 12px 30px -18px rgba(0,0,0,.4)",
              }}
              formatter={(value: number, name) => [
                metric === "revenue" ? formatMoney(value) : String(value),
                name === "previous" ? "Previous period" : metric === "revenue" ? "Revenue" : "Orders",
              ]}
            />
            <Area
              type="monotone"
              dataKey="previous"
              stroke="#CBD2DD"
              strokeDasharray="4 4"
              strokeWidth={1.5}
              fill="transparent"
            />
            <Area
              type="monotone"
              dataKey={metric}
              stroke="#FF5A00"
              strokeWidth={2.2}
              fill="url(#revenueFill)"
              activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
