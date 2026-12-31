/** Default programme conversion rate: 1 Scoop = ₹1. */
export const SCOOPS_PER_RUPEE = 1;

export function scoopsToRupees(scoops: number, rupeePerScoop = SCOOPS_PER_RUPEE): number {
  const rate = rupeePerScoop > 0 ? rupeePerScoop : SCOOPS_PER_RUPEE;
  return scoops * rate;
}

export function rupeesToScoops(rupees: number, rupeePerScoop = SCOOPS_PER_RUPEE): number {
  const rate = rupeePerScoop > 0 ? rupeePerScoop : SCOOPS_PER_RUPEE;
  return rupees / rate;
}

export function formatScoopRate(rupeePerScoop = SCOOPS_PER_RUPEE): string {
  const rate = rupeePerScoop > 0 ? rupeePerScoop : SCOOPS_PER_RUPEE;
  return `1 Scoop = ₹${rate}`;
}

/**
 * Converts placements into whole Scoops using `placements / placementsPerScoop`.
 * Rounding is centralized here (floor) pending client confirmation.
 */
export function calculatePlacementScoops(placements: number, placementsPerScoop: number): number {
  if (placements <= 0 || placementsPerScoop <= 0) return 0;
  return Math.floor(placements / placementsPerScoop);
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

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** Formats ISO date ("2027-04-15") as "15 Apr 2027". */
export function formatDisplayDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = SHORT_MONTHS[Number(match[2]) - 1];
  const day = Number(match[3]);
  if (!month || !Number.isFinite(day) || !Number.isFinite(year)) return isoDate;
  return `${day} ${month} ${year}`;
}

/** Formats ISO date range as "1 Jan to 30 Apr 2027" (or includes both years if they differ). */
export function formatDateRange(startIso: string, endIso: string): string {
  const startMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(startIso.trim());
  const endMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(endIso.trim());
  if (!startMatch || !endMatch) {
    return `${formatDisplayDate(startIso)} to ${formatDisplayDate(endIso)}`;
  }
  const startYear = Number(startMatch[1]);
  const startMonth = SHORT_MONTHS[Number(startMatch[2]) - 1];
  const startDay = Number(startMatch[3]);
  const endYear = Number(endMatch[1]);
  const endMonth = SHORT_MONTHS[Number(endMatch[2]) - 1];
  const endDay = Number(endMatch[3]);
  if (!startMonth || !endMonth) return `${startIso} to ${endIso}`;
  if (startYear === endYear) {
    return `${startDay} ${startMonth} to ${endDay} ${endMonth} ${endYear}`;
  }
  return `${startDay} ${startMonth} ${startYear} to ${endDay} ${endMonth} ${endYear}`;
}

/** Masks a voucher code for display and exports (e.g. "SWG-ABCD-82K1" -> "SWG-****-82K1"). */
export function maskVoucherCode(code: string): string {
  const trimmed = code.trim();
  if (!trimmed) return "";
  const parts = trimmed.split("-").filter(Boolean);
  if (parts.length >= 2) {
    const prefix = parts[0]!;
    const last = parts[parts.length - 1]!;
    const tail = last.length > 4 ? last.slice(-4) : last;
    return `${prefix}-****-${tail}`;
  }
  if (trimmed.length <= 6) {
    return `****${trimmed.slice(-2)}`;
  }
  return `${trimmed.slice(0, 3)}-****-${trimmed.slice(-4)}`;
}
