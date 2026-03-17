"use client";

import { useState, useCallback } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { format, subDays, parseISO } from "date-fns";

type DataPoint = {
  startTime: string;
  actual: number | null;
  forecast: number | null;
};

const defaultEnd = new Date();
const defaultStart = subDays(defaultEnd, 3);

function formatTick(iso: string): string {
  try {
    return format(parseISO(iso), "dd/MM HH:mm");
  } catch {
    return iso;
  }
}

function formatTooltipLabel(iso: string): string {
  try {
    return format(parseISO(iso), "dd/MM/yyyy HH:mm");
  } catch {
    return iso;
  }
}

export default function Home() {
  const [startTime, setStartTime] = useState(format(defaultStart, "yyyy-MM-dd'T'HH:mm"));
  const [endTime, setEndTime] = useState(format(defaultEnd, "yyyy-MM-dd'T'HH:mm"));
  const [horizonHours, setHorizonHours] = useState(4);
  const [data, setData] = useState<DataPoint[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const start = startTime.includes("T") ? startTime : startTime + "T00:00";
      const end = endTime.includes("T") ? endTime : endTime + "T23:59";
      const res = await fetch(
        `/api/forecast-monitor?startTime=${encodeURIComponent(start)}&endTime=${encodeURIComponent(end)}&horizonHours=${horizonHours}`
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Request failed");
      setData(json.data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load data");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [startTime, endTime, horizonHours]);

  const chartData = (data ?? []).map((d) => ({
    ...d,
    name: d.startTime,
    actual: d.actual ?? undefined,
    forecast: d.forecast ?? undefined,
  }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <header className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold text-slate-800 sm:text-3xl">
          UK Wind Generation Forecast Monitor
        </h1>
        <p className="mt-1 text-slate-600 text-sm sm:text-base">
          Actual vs forecasted national wind power generation (BMRS data from Jan 2025)
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Start time
            </label>
            <input
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              End time
            </label>
            <input
              type="datetime-local"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Forecast horizon (hours before target): {horizonHours}h
            </label>
            <input
              type="range"
              min={0}
              max={48}
              step={1}
              value={horizonHours}
              onChange={(e) => setHorizonHours(Number(e.target.value))}
              className="mt-2 w-full min-h-[44px] touch-manipulation accent-blue-600"
              aria-label="Forecast horizon in hours"
            />
            <p className="mt-1 text-xs text-slate-500">
              Shows latest forecast published at least this many hours before each target time.
            </p>
          </div>
        </div>
        <div className="mt-4">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Loading…" : "Load data"}
          </button>
        </div>
      </section>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 text-sm">
          {error}
        </div>
      )}

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">Generation (MW)</h2>
        {chartData.length === 0 && !loading && (
          <p className="text-slate-500 text-sm">
            Choose a date range and click &quot;Load data&quot; to see actual (blue) and forecast (green) series.
          </p>
        )}
        {chartData.length > 0 && (
          <div className="h-[280px] w-full sm:h-[360px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 8, right: 8, left: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tickFormatter={formatTick}
                  tick={{ fontSize: 11 }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fontSize: 11 }}
                  label={{
                    value: "MW",
                    angle: -90,
                    position: "insideLeft",
                    style: { fontSize: 12 },
                  }}
                />
                <Tooltip
                  labelFormatter={formatTooltipLabel}
                  formatter={(value: number) => [value?.toFixed(0) ?? "—", ""]}
                  contentStyle={{ fontSize: 12 }}
                />
                <Legend
                  formatter={(entry) =>
                    entry === "actual" ? "Actual generation" : "Forecast"
                  }
                />
                <Line
                  type="monotone"
                  dataKey="actual"
                  name="actual"
                  stroke="#2563eb"
                  strokeWidth={2}
                  dot={false}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="forecast"
                  name="forecast"
                  stroke="#16a34a"
                  strokeWidth={2}
                  dot={false}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <footer className="mt-8 text-center text-slate-500 text-xs">
        Data: BMRS Elexon FUELHH (actual) & WINDFOR (forecast). Forecast horizon 0–48h.
      </footer>
    </main>
  );
}
