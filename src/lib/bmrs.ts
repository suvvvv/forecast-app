const BMRS_BASE = "https://data.elexon.co.uk/bmrs/api/v1";

export type WindForRow = {
  dataset: string;
  publishTime: string;
  startTime: string;
  generation: number;
};

export type FuelHhRow = {
  dataset: string;
  publishTime: string;
  startTime: string;
  settlementDate: string;
  settlementPeriod: number;
  fuelType: string;
  generation: number;
};

export async function fetchWindFor(
  publishFrom: string,
  publishTo: string
): Promise<WindForRow[]> {
  const url = `${BMRS_BASE}/datasets/WINDFOR/stream?publishDateTimeFrom=${encodeURIComponent(publishFrom)}&publishDateTimeTo=${encodeURIComponent(publishTo)}`;
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`WINDFOR failed: ${res.status}`);
  return res.json();
}

export async function fetchFuelHh(
  publishFrom: string,
  publishTo: string
): Promise<FuelHhRow[]> {
  const url = `${BMRS_BASE}/datasets/FUELHH/stream?publishDateTimeFrom=${encodeURIComponent(publishFrom)}&publishDateTimeTo=${encodeURIComponent(publishTo)}`;
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`FUELHH failed: ${res.status}`);
  return res.json();
}
