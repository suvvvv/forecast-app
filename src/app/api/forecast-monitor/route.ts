import { NextRequest, NextResponse } from "next/server";
import { fetchWindFor, fetchFuelHh } from "@/lib/bmrs";
import { addHours, subHours, parseISO, isBefore } from "date-fns";

const JAN_2025 = new Date("2025-01-01T00:00:00Z");
const MAX_HORIZON_HOURS = 48;

export type DataPoint = {
  startTime: string;
  actual: number | null;
  forecast: number | null;
};

function toISO(date: Date): string {
  return date.toISOString().slice(0, 19) + "Z";
}

function normalizeTime(s: string): string {
  return toISO(parseISO(s));
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const startParam = searchParams.get("startTime");
  const endParam = searchParams.get("endTime");
  const horizonParam = searchParams.get("horizonHours");

  if (!startParam || !endParam || !horizonParam) {
    return NextResponse.json(
      { error: "startTime, endTime and horizonHours are required" },
      { status: 400 }
    );
  }

  const startTime = parseISO(startParam);
  const endTime = parseISO(endParam);
  const horizonHours = Math.min(
    MAX_HORIZON_HOURS,
    Math.max(0, parseInt(horizonParam, 10) || 0)
  );

  if (isBefore(startTime, JAN_2025)) {
    return NextResponse.json(
      { error: "Data is only available from January 2025 onwards" },
      { status: 400 }
    );
  }

  try {
    // Actuals: FUELHH WIND. We need startTime in [start, end]. Request publish window that will include those outturns.
    const fuelFrom = toISO(subHours(startTime, 24));
    const fuelTo = toISO(addHours(endTime, 48));
    const fuelRaw = await fetchFuelHh(fuelFrom, fuelTo);
    const windActuals = fuelRaw.filter((r) => r.fuelType === "WIND");

    // Latest outturn per startTime (in case of revisions). Normalize keys for lookups.
    const byStart = new Map<string, { pub: string; gen: number }>();
    for (const r of windActuals) {
      const key = normalizeTime(r.startTime);
      const cur = byStart.get(key);
      if (!cur || r.publishTime > cur.pub) byStart.set(key, { pub: r.publishTime, gen: r.generation });
    }
    const actualsMap = new Map<string, number>();
    byStart.forEach((v, k) => actualsMap.set(k, v.gen));

    // Forecasts: WINDFOR. Need forecasts with startTime in [start, end] and publishTime <= startTime - horizonHours (0–48h horizon).
    const windForFrom = toISO(subHours(startTime, MAX_HORIZON_HOURS));
    const windForTo = toISO(addHours(endTime, 1));
    const windForRaw = await fetchWindFor(windForFrom, windForTo);

    // Filter: forecast horizon between 0 and 48h: startTime - publishTime in [0, 48] hours
    const forecastRows = windForRaw.filter((r) => {
      const start = parseISO(r.startTime);
      const pub = parseISO(r.publishTime);
      const hours = (start.getTime() - pub.getTime()) / (60 * 60 * 1000);
      return hours >= 0 && hours <= MAX_HORIZON_HOURS;
    });

    // For each target startTime, take latest forecast with publishTime <= startTime - horizonHours
    const forecastByStart = new Map<string, number>();
    const startTimes = Array.from(new Set(forecastRows.map((r) => normalizeTime(r.startTime))));
    for (const target of startTimes) {
      const targetDate = parseISO(target);
      const cutoff = subHours(targetDate, horizonHours);
      const candidates = forecastRows.filter(
        (r) => normalizeTime(r.startTime) === target && parseISO(r.publishTime) <= cutoff
      );
      if (candidates.length === 0) continue;
      const latest = candidates.reduce((a, b) =>
        a.publishTime > b.publishTime ? a : b
      );
      forecastByStart.set(target, latest.generation);
    }

    // Build series: hourly slots from start to end (WINDFOR is hourly)
    const points: DataPoint[] = [];
    const cursor = new Date(startTime);
    cursor.setUTCMinutes(0, 0, 0);
    const end = endTime.getTime();

    while (cursor.getTime() <= end) {
      const iso = toISO(cursor);
      // Actual: FUELHH is 30-min. Use average of :00 and :30 for the hour if both present.
      const half1 = toISO(cursor);
      const half2 = toISO(addHours(cursor, 0.5));
      const a1 = actualsMap.get(half1);
      const a2 = actualsMap.get(half2);
      const actual =
        a1 != null && a2 != null ? (a1 + a2) / 2 : a1 != null ? a1 : a2 ?? null;
      const forecast = forecastByStart.get(iso) ?? null;
      points.push({ startTime: iso, actual, forecast });
      cursor.setTime(cursor.getTime() + 60 * 60 * 1000);
    }

    return NextResponse.json({ data: points });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to fetch data" },
      { status: 500 }
    );
  }
}
