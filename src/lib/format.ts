/** Default programme conversion rate: 1 Scoop = ₹1. */
export const SCOOPS_PER_RUPEE = 1;

export function scoopsToRupees(scoops: number, scoopsPerRupee = SCOOPS_PER_RUPEE): number {
  const rate = scoopsPerRupee > 0 ? scoopsPerRupee : SCOOPS_PER_RUPEE;
  return scoops / rate;
}

export function rupeesToScoops(rupees: number, scoopsPerRupee = SCOOPS_PER_RUPEE): number {
  const rate = scoopsPerRupee > 0 ? scoopsPerRupee : SCOOPS_PER_RUPEE;
  return rupees * rate;
}

export function formatScoopRate(scoopsPerRupee = SCOOPS_PER_RUPEE): string {
  const rate = scoopsPerRupee > 0 ? scoopsPerRupee : SCOOPS_PER_RUPEE;
  return `${rate} ${rate === 1 ? "Scoop" : "Scoops"} = ₹1`;
}

const indian = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function formatNumber(value: number): string {
  return indian.format(Math.round(value));
}

/** Indian short scale: 1.86 Cr, 36.5 L, 4,210. */
export function formatCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1e7) return `${(value / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${(value / 1e5).toFixed(1)} L`;
  return formatNumber(value);
}

export function formatINR(value: number): string {
  return `₹${formatCompact(value)}`;
}

export function percent(part: number, whole: number): number {
  if (whole === 0) return 0;
  return Math.round((part / whole) * 100);
}
