"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CATEGORY_COLORS } from "@/lib/factors";
import { useTheme } from "@/lib/theme";

function useChartColors() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  return {
    tick: { fontSize: 10, fill: dark ? "#8fa894" : "#647067" },
    grid: dark ? "#22331f" : "#e3eee1",
    tooltip: {
      borderRadius: 12,
      border: dark ? "1px solid #223025" : "1px solid #e3eee1",
      fontSize: 12,
      background: dark ? "#16211a" : "#ffffff",
      color: dark ? "#e9f3ea" : "#17251b",
    } as const,
    cursor: dark ? "rgba(52,211,153,0.12)" : "rgba(34,197,94,0.08)",
    barMuted: dark ? "#2f6b4a" : "#86dfA9",
  };
}

export function TrendArea({
  data,
  formatDate,
}: {
  data: { date: string; kg: number }[];
  formatDate: (d: string) => string;
}) {
  const c = useChartColors();
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22C55E" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#22C55E" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={formatDate}
          tick={c.tick}
          axisLine={false}
          tickLine={false}
          minTickGap={28}
        />
        <YAxis tick={c.tick} axisLine={false} tickLine={false} />
        <Tooltip
          formatter={(v) => [`${Number(v).toFixed(2)} kg CO₂e`, ""]}
          labelFormatter={(l) => formatDate(String(l))}
          contentStyle={c.tooltip}
        />
        <Area
          type="monotone"
          dataKey="kg"
          stroke="#1f9d55"
          strokeWidth={2.5}
          fill="url(#gArea)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function WeeklyBars({ data }: { data: { label: string; kg: number }[] }) {
  const c = useChartColors();
  const { theme } = useTheme();
  const dark = theme === "dark";
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
        <XAxis dataKey="label" tick={c.tick} axisLine={false} tickLine={false} />
        <YAxis tick={c.tick} axisLine={false} tickLine={false} />
        <Tooltip
          formatter={(v) => [`${Number(v).toFixed(1)} kg CO₂e`, ""]}
          cursor={{ fill: c.cursor }}
          contentStyle={c.tooltip}
        />
        <Bar dataKey="kg" radius={[6, 6, 0, 0]} maxBarSize={34}>
          {data.map((d, i) => (
            <Cell
              key={i}
              fill={i === data.length - 1 ? (dark ? "#34d399" : "#166534") : c.barMuted}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CategoryDoughnut({
  data,
  labelFor,
}: {
  data: { category: string; kg: number }[];
  labelFor: (c: string) => string;
}) {
  const c = useChartColors();
  const colored = data.filter((d) => d.kg > 0);
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={colored}
          dataKey="kg"
          nameKey="category"
          innerRadius={58}
          outerRadius={86}
          paddingAngle={3}
          strokeWidth={0}
        >
          {colored.map((d) => (
            <Cell
              key={d.category}
              fill={
                CATEGORY_COLORS[d.category as keyof typeof CATEGORY_COLORS] ??
                "#94a3b8"
              }
            />
          ))}
        </Pie>
        <Tooltip
          formatter={(v, name) => [
            `${Number(v).toFixed(1)} kg CO₂e`,
            labelFor(String(name)),
          ]}
          contentStyle={c.tooltip}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
