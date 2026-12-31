import * as XLSX from "xlsx";

import { calculatePlacementScoops, maskVoucherCode } from "@/lib/format";
import {
  initialAchievementRatios,
  initialRegions,
  TRACKED_MONTH_KEYS,
  type AchievementRatio,
  type LedgerEntry,
  type MonthlyDataSummary,
  type Reward,
  type RewardCategory,
  type RewardStatus,
  type Role,
  type TeamUser,
  type UploadRecord,
  type UploadStatus,
  type UploadType,
  type UploadValidationError,
  type VoucherCode,
} from "@/lib/mock-data";

export type ParticipantRole = "RSSM" | "BDA" | "CSO / SE / CSE" | "ASM" | "HO";

export interface ParsedParticipantRow {
  rowNumber: number;
  empCode: string;
  name: string;
  mobile: string;
  email?: string | undefined;
  role: ParticipantRole;
  region: string;
  area: string;
  reportsTo: string;
}

export interface ParsedTargetRow {
  rowNumber: number;
  empCode: string;
  month: string;
  target: number;
}

export interface ParsedAchievementRow {
  rowNumber: number;
  empCode: string;
  month: string;
  placements: number;
}

export type ParsedUploadRow = ParsedParticipantRow | ParsedTargetRow | ParsedAchievementRow;

export interface PreviewRowItem {
  rowNumber: number;
  summary: string;
  valid: boolean;
  error?: string;
}

export interface UploadParseResult {
  type: UploadType;
  totalRows: number;
  validRows: ParsedUploadRow[];
  errors: UploadValidationError[];
  previewRows: PreviewRowItem[];
  targetMonthKeys: string[];
  monthCounts: Record<string, number>;
  missingColumns: string[];
  newUsersCount: number;
  updatedUsersCount: number;
}

export interface AutoDetectedUploadResult {
  detectedType: UploadType | null;
  error: string | null;
  parseResult: UploadParseResult | null;
}

export const REWARDS_TEMPLATE_HEADERS = [
  "reward ID",
  "name",
  "description",
  "type",
  "Scoops price",
  "stock",
  "status",
] as const;

export interface ParsedRewardRow {
  rowNumber: number;
  id: string | null;
  name: string;
  description: string | null;
  type: RewardCategory;
  scoops: number;
  stock: number;
  status: RewardStatus | null;
}

export interface RewardsUploadParseResult {
  totalRows: number;
  validRows: ParsedRewardRow[];
  errors: UploadValidationError[];
  previewRows: PreviewRowItem[];
  missingColumns: string[];
  newRewardsCount: number;
  updatedRewardsCount: number;
}

const REWARD_HEADER_ALIASES: Record<string, string[]> = {
  "reward id": ["reward id", "rewardid", "id"],
  name: ["name", "reward name", "title"],
  description: ["description", "desc", "details"],
  type: ["type", "reward type", "category"],
  "scoops price": ["scoops price", "scoops", "price", "points"],
  stock: ["stock", "quantity", "qty", "available", "codes / units"],
  status: ["status", "state"],
};

export const UPLOAD_TEMPLATE_HEADERS: Record<UploadType, readonly string[]> = {
  Participants: ["employee code", "name", "mobile", "role", "region", "area", "reportsTo"],
  "Monthly Targets": ["employee code", "month", "target"],
  "Monthly Achievements": ["employee code", "month", "placements"],
};

const HEADER_ALIASES: Record<string, string[]> = {
  "employee code": ["employee code", "empcode", "emp code", "rssm employee code", "code"],
  name: ["name", "employee name", "full name"],
  mobile: ["mobile", "phone", "mobile number"],
  email: ["email", "email address", "e-mail"],
  role: ["role", "level"],
  region: ["region", "zone"],
  area: ["area", "territory", "region / area"],
  reportsTo: ["reportsto", "reports to", "reporting manager", "manager code"],
  month: ["month", "month key", "period"],
  target: ["target", "monthly target"],
  placements: ["placements", "placement count", "actual", "achieved"],
  ...REWARD_HEADER_ALIASES,
};

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, " ");
}

function resolveColumnMap(
  rawHeaders: string[],
  requiredKeys: readonly string[],
  optionalKeys: readonly string[] = [],
): { map: Record<string, string>; missing: string[] } {
  const normalizedToRaw = new Map<string, string>();
  for (const raw of rawHeaders) {
    normalizedToRaw.set(normalizeHeader(raw), raw);
  }

  const map: Record<string, string> = {};
  const missing: string[] = [];

  for (const key of requiredKeys) {
    const aliases = HEADER_ALIASES[key] ?? [key];
    const foundAlias = aliases.find((a) => normalizedToRaw.has(a));
    if (foundAlias) {
      map[key] = normalizedToRaw.get(foundAlias)!;
    } else {
      missing.push(key);
    }
  }

  for (const key of optionalKeys) {
    const aliases = HEADER_ALIASES[key] ?? [key];
    const foundAlias = aliases.find((a) => normalizedToRaw.has(a));
    if (foundAlias) {
      map[key] = normalizedToRaw.get(foundAlias)!;
    }
  }

  return { map, missing };
}

const MONTH_TOKEN_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

/** Parses "YYYY-MM" or "Dec 2026" / "December 2026" into "YYYY-MM". */
export function normalizeMonthValue(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(trimmed)) {
    return trimmed;
  }
  const named = /^([a-zA-Z]+)\s+(\d{4})$/.exec(trimmed);
  if (!named) return null;
  const m = MONTH_TOKEN_MAP[named[1]!.toLowerCase()];
  if (!m) return null;
  return `${named[2]}-${String(m).padStart(2, "0")}`;
}

export function detectUploadTypeFromHeaders(rawHeaders: string[]): UploadType | null {
  if (
    resolveColumnMap(rawHeaders, UPLOAD_TEMPLATE_HEADERS.Participants, ["email"]).missing.length ===
    0
  ) {
    return "Participants";
  }
  if (
    resolveColumnMap(rawHeaders, UPLOAD_TEMPLATE_HEADERS["Monthly Targets"]).missing.length === 0
  ) {
    return "Monthly Targets";
  }
  if (
    resolveColumnMap(rawHeaders, UPLOAD_TEMPLATE_HEADERS["Monthly Achievements"]).missing.length ===
    0
  ) {
    return "Monthly Achievements";
  }
  return null;
}

export function parseAutoDetectedUploadBuffer(
  buffer: ArrayBuffer | Uint8Array,
  existingUsers: TeamUser[],
  now: Date = new Date(),
): AutoDetectedUploadResult {
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      detectedType: null,
      error: "We couldn't tell what this file is. Use one of the templates.",
      parseResult: null,
    };
  }
  const sheet = workbook.Sheets[firstSheetName]!;
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  const rawHeaders =
    rawObjects.length > 0
      ? Object.keys(rawObjects[0] ?? {})
      : (() => {
          const headerRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
          return Array.isArray(headerRows[0]) ? headerRows[0].map((v) => String(v ?? "")) : [];
        })();

  const detectedType = detectUploadTypeFromHeaders(rawHeaders);
  if (!detectedType) {
    return {
      detectedType: null,
      error: "We couldn't tell what this file is. Use one of the templates.",
      parseResult: null,
    };
  }

  return {
    detectedType,
    error: null,
    parseResult: parseUploadBuffer(buffer, detectedType, existingUsers, now),
  };
}

export function isMonthUnlocked(monthKey: string, now: Date = new Date()): boolean {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey)) return false;
  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;
  const prevYear = curMonth === 1 ? curYear - 1 : curYear;
  const prevMonth = curMonth === 1 ? 12 : curMonth - 1;

  const curKey = `${curYear}-${String(curMonth).padStart(2, "0")}`;
  const prevKey = `${prevYear}-${String(prevMonth).padStart(2, "0")}`;
  return monthKey === curKey || monthKey === prevKey;
}

function normalizeRole(raw: string): ParticipantRole | null {
  const upper = raw.trim().toUpperCase().replace(/\s+/g, " ");
  if (upper === "RSSM") return "RSSM";
  if (upper === "BDA") return "BDA";
  if (
    upper === "CSO / SE / CSE" ||
    upper === "CSO/SE/CSE" ||
    upper === "CSO" ||
    upper === "SE" ||
    upper === "CSE"
  ) {
    return "CSO / SE / CSE";
  }
  if (upper === "ASM") return "ASM";
  if (upper === "HO") return "HO";
  return null;
}

const ALLOWED_MANAGER_ROLES: Record<ParticipantRole, readonly Role[]> = {
  RSSM: ["BDA", "CSO / SE / CSE"],
  BDA: ["CSO / SE / CSE"],
  "CSO / SE / CSE": ["ASM"],
  ASM: ["HO"],
  HO: [],
};

export function parseUploadBuffer(
  buffer: ArrayBuffer | Uint8Array,
  type: UploadType,
  existingUsers: TeamUser[],
  now: Date = new Date(),
): UploadParseResult {
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      type,
      totalRows: 0,
      validRows: [],
      errors: [
        {
          row: 1,
          field: "File",
          description: "Workbook contains no sheets.",
          suggestion: "Download a template and upload a non-empty .xlsx or .csv file.",
        },
      ],
      previewRows: [],
      targetMonthKeys: [],
      monthCounts: {},
      missingColumns: [...UPLOAD_TEMPLATE_HEADERS[type]],
      newUsersCount: 0,
      updatedUsersCount: 0,
    };
  }

  const sheet = workbook.Sheets[firstSheetName]!;
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

  if (rawObjects.length === 0) {
    const headerRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
    const firstHeaderRow = Array.isArray(headerRows[0])
      ? headerRows[0].map((v) => String(v ?? ""))
      : [];
    const required = UPLOAD_TEMPLATE_HEADERS[type];
    const { missing } = resolveColumnMap(
      firstHeaderRow,
      required,
      type === "Participants" ? ["email"] : [],
    );
    return {
      type,
      totalRows: 0,
      validRows: [],
      errors:
        missing.length > 0
          ? missing.map((col) => ({
              row: 1,
              field: col,
              description: `Missing required column: ${col}`,
              suggestion: `Include "${col}" in the header row (download the template).`,
            }))
          : [
              {
                row: 1,
                field: "File",
                description: "No data rows found in the uploaded file.",
                suggestion: "Add at least one data row below the header row.",
              },
            ],
      previewRows: [],
      targetMonthKeys: [],
      monthCounts: {},
      missingColumns: missing,
      newUsersCount: 0,
      updatedUsersCount: 0,
    };
  }

  const rawHeaders = Object.keys(rawObjects[0] ?? {});
  const required = UPLOAD_TEMPLATE_HEADERS[type];
  const { map, missing } = resolveColumnMap(
    rawHeaders,
    required,
    type === "Participants" ? ["email"] : [],
  );

  if (missing.length > 0) {
    return {
      type,
      totalRows: rawObjects.length,
      validRows: [],
      errors: missing.map((col) => ({
        row: 1,
        field: col,
        description: `Missing required column: ${col}`,
        suggestion: `Include "${col}" in the header row (download the template).`,
      })),
      previewRows: [],
      targetMonthKeys: [],
      monthCounts: {},
      missingColumns: missing,
      newUsersCount: 0,
      updatedUsersCount: 0,
    };
  }

  const userByCode = new Map(existingUsers.map((u) => [u.empCode.toUpperCase(), u]));
  const userByMobile = new Map(
    existingUsers.filter((u) => /^\d{10}$/.test(u.mobile.trim())).map((u) => [u.mobile.trim(), u]),
  );
  const validRegionSet = new Set(initialRegions.map((r) => r.name));
  const seenKeys = new Set<string>();
  const seenMobiles = new Set<string>();

  // Pre-collect roles for codes in the file so intra-file reportsTo references resolve
  const roleByCode = new Map<string, Role>(
    existingUsers.map((u) => [u.empCode.toUpperCase(), u.role]),
  );
  if (type === "Participants") {
    for (const raw of rawObjects) {
      const code = String(raw[map["employee code"]!] ?? "")
        .trim()
        .toUpperCase();
      const parsedRole = normalizeRole(String(raw[map["role"]!] ?? ""));
      if (code && parsedRole && !roleByCode.has(code)) {
        roleByCode.set(code, parsedRole);
      }
    }
  }

  const validRows: ParsedUploadRow[] = [];
  const errors: UploadValidationError[] = [];
  const previewRows: PreviewRowItem[] = [];
  const monthKeySet = new Set<string>();
  const monthCounts: Record<string, number> = {};
  let newUsersCount = 0;
  let updatedUsersCount = 0;

  rawObjects.forEach((raw, idx) => {
    const rowNumber = idx + 2; // 1-indexed header + 1-based data row
    const get = (key: string) => (map[key] ? String(raw[map[key]!] ?? "").trim() : "");

    if (type === "Participants") {
      const empCode = get("employee code").toUpperCase();
      const name = get("name");
      const mobile = get("mobile");
      const email = get("email");
      const rawRole = get("role");
      const region = get("region");
      const area = get("area");
      const rawReportsTo = get("reportsTo").toUpperCase();
      const reportsTo = rawReportsTo === "—" ? "" : rawReportsTo;
      const role = normalizeRole(rawRole);

      const rowErrs: UploadValidationError[] = [];
      if (!empCode) {
        rowErrs.push({
          row: rowNumber,
          field: "employee code",
          description: "Employee code is required.",
          suggestion: "Provide a unique employee code such as KW10400.",
        });
      } else if (seenKeys.has(empCode)) {
        rowErrs.push({
          row: rowNumber,
          field: "employee code",
          description: `Duplicate employee code "${empCode}" in file.`,
          suggestion: "Remove duplicate rows so each employee code appears once.",
        });
      }
      if (!name) {
        rowErrs.push({
          row: rowNumber,
          field: "name",
          description: "Employee name is required.",
          suggestion: "Enter the participant's full name.",
        });
      }
      if (!mobile) {
        rowErrs.push({
          row: rowNumber,
          field: "mobile",
          description: "Mobile number is required.",
          suggestion: "Enter a 10-digit mobile number.",
        });
      } else if (!/^\d{10}$/.test(mobile)) {
        rowErrs.push({
          row: rowNumber,
          field: "mobile",
          description: `Invalid mobile "${mobile}". Must be 10 digits.`,
          suggestion: "Enter exactly 10 digits without spaces or country code.",
        });
      } else if (seenMobiles.has(mobile)) {
        rowErrs.push({
          row: rowNumber,
          field: "mobile",
          description: `Duplicate mobile "${mobile}" in file.`,
          suggestion: "Each user must have a unique 10-digit mobile number.",
        });
      } else {
        const existingMobileOwner = userByMobile.get(mobile);
        if (existingMobileOwner && existingMobileOwner.empCode.toUpperCase() !== empCode) {
          rowErrs.push({
            row: rowNumber,
            field: "mobile",
            description: `Duplicate mobile "${mobile}" already belongs to ${existingMobileOwner.empCode}.`,
            suggestion: "Use a unique mobile number or match the existing employee code.",
          });
        }
      }
      if (!role) {
        rowErrs.push({
          row: rowNumber,
          field: "role",
          description: `Unknown role "${rawRole}".`,
          suggestion: "Use RSSM, BDA, CSO/SE/CSE, ASM, or HO.",
        });
      }
      if (!validRegionSet.has(region)) {
        rowErrs.push({
          row: rowNumber,
          field: "region",
          description: `Unknown region "${region}".`,
          suggestion: `Use one of: ${initialRegions.map((r) => r.name).join(", ")}.`,
        });
      }

      if (role) {
        if (role === "HO") {
          if (reportsTo) {
            rowErrs.push({
              row: rowNumber,
              field: "reportsTo",
              description: `HO user must not have a reportsTo value ("${reportsTo}").`,
              suggestion: "Leave reportsTo blank for HO users.",
            });
          }
        } else if (role === "ASM") {
          if (reportsTo) {
            const mgrRole = roleByCode.get(reportsTo);
            if (!mgrRole) {
              rowErrs.push({
                row: rowNumber,
                field: "reportsTo",
                description: `Unknown reportsTo employee code "${reportsTo}".`,
                suggestion: "Leave blank for ASM or provide a valid HO employee code.",
              });
            } else if (!ALLOWED_MANAGER_ROLES.ASM.includes(mgrRole)) {
              rowErrs.push({
                row: rowNumber,
                field: "reportsTo",
                description: `Invalid reportsTo level: ASM cannot report to ${mgrRole} (${reportsTo}).`,
                suggestion: "ASM can only report to HO or be left blank.",
              });
            }
          }
        } else {
          if (!reportsTo) {
            rowErrs.push({
              row: rowNumber,
              field: "reportsTo",
              description: `reportsTo is required for ${role}.`,
              suggestion: `Provide a ${ALLOWED_MANAGER_ROLES[role].join(" or ")} employee code.`,
            });
          } else {
            const mgrRole = roleByCode.get(reportsTo);
            if (!mgrRole) {
              rowErrs.push({
                row: rowNumber,
                field: "reportsTo",
                description: `Unknown reportsTo employee code "${reportsTo}".`,
                suggestion: `Provide a valid ${ALLOWED_MANAGER_ROLES[role].join(" or ")} employee code.`,
              });
            } else if (!ALLOWED_MANAGER_ROLES[role].includes(mgrRole)) {
              rowErrs.push({
                row: rowNumber,
                field: "reportsTo",
                description: `Invalid reportsTo level: ${role} cannot report to ${mgrRole} (${reportsTo}).`,
                suggestion: `${role} must report to ${ALLOWED_MANAGER_ROLES[role].join(" or ")}.`,
              });
            }
          }
        }
      }

      if (empCode) seenKeys.add(empCode);
      if (/^\d{10}$/.test(mobile)) seenMobiles.add(mobile);

      if (rowErrs.length > 0) {
        errors.push(...rowErrs);
        previewRows.push({
          rowNumber,
          summary: `${empCode || "—"} · ${name || "—"} (${rawRole || "—"})`,
          valid: false,
          error: rowErrs[0]!.description,
        });
      } else if (role) {
        const isExisting = empCode ? userByCode.has(empCode) : false;
        if (isExisting) updatedUsersCount += 1;
        else newUsersCount += 1;

        validRows.push({
          rowNumber,
          empCode,
          name,
          mobile,
          email: email || undefined,
          role,
          region,
          area: area || region,
          reportsTo: reportsTo || "—",
        });
        previewRows.push({
          rowNumber,
          summary: `${empCode} · ${name} · ${role} · ${region}${isExisting ? " (Update)" : " (New)"}`,
          valid: true,
        });
      }
      return;
    }

    // Monthly Targets or Monthly Achievements (RSSM only)
    const empCode = get("employee code").toUpperCase();
    const rawMonth = get("month");
    const month = normalizeMonthValue(rawMonth);
    const metricKey = type === "Monthly Targets" ? "target" : "placements";
    const rawValue = get(metricKey);
    const numValue = Number(rawValue);

    const rowErrs: UploadValidationError[] = [];
    const matchedUser = empCode ? userByCode.get(empCode) : undefined;
    const dedupeKey = `${empCode}|${month ?? rawMonth}`;

    if (!empCode) {
      rowErrs.push({
        row: rowNumber,
        field: "employee code",
        description: "Employee code is required.",
        suggestion: "Provide a valid RSSM employee code.",
      });
    } else if (!matchedUser) {
      rowErrs.push({
        row: rowNumber,
        field: "employee code",
        description: `Unknown employee code "${empCode}".`,
        suggestion: "Use an existing RSSM employee code from Team & Users.",
      });
    } else if (matchedUser.role !== "RSSM") {
      rowErrs.push({
        row: rowNumber,
        field: "employee code",
        description: `Wrong role "${matchedUser.role}" for ${empCode}. Only RSSM rows allowed.`,
        suggestion: "Upload RSSM rows only; BDA and CSO / SE / CSE roll up automatically.",
      });
    }

    if (empCode && (month || rawMonth) && seenKeys.has(dedupeKey)) {
      rowErrs.push({
        row: rowNumber,
        field: "employee code",
        description: `Duplicate entry for ${empCode} in ${month ?? rawMonth}.`,
        suggestion: "Keep only one row per RSSM per month.",
      });
    }

    if (!month) {
      rowErrs.push({
        row: rowNumber,
        field: "month",
        description: `Invalid month "${rawMonth}". Expected YYYY-MM or "Dec 2026".`,
        suggestion: "Use YYYY-MM (for example, 2026-12) or Dec 2026.",
      });
    } else if (!isMonthUnlocked(month, now)) {
      rowErrs.push({
        row: rowNumber,
        field: "month",
        description: `Month ${month} is locked. Only current and previous month are editable.`,
        suggestion: "Choose the current or previous month.",
      });
    }

    if (
      rawValue === "" ||
      !Number.isFinite(numValue) ||
      !Number.isInteger(numValue) ||
      numValue < 0
    ) {
      rowErrs.push({
        row: rowNumber,
        field: metricKey,
        description: `Non-numeric or invalid ${metricKey} "${rawValue}".`,
        suggestion: "Enter a whole number greater than or equal to 0.",
      });
    }

    if (empCode && (month || rawMonth)) seenKeys.add(dedupeKey);

    if (rowErrs.length > 0) {
      errors.push(...rowErrs);
      previewRows.push({
        rowNumber,
        summary: `${empCode || "—"} · ${month ?? (rawMonth || "—")} · ${rawValue || "—"}`,
        valid: false,
        error: rowErrs[0]!.description,
      });
    } else if (month) {
      monthKeySet.add(month);
      monthCounts[month] = (monthCounts[month] ?? 0) + 1;
      if (type === "Monthly Targets") {
        validRows.push({
          rowNumber,
          empCode,
          month,
          target: numValue,
        });
      } else {
        validRows.push({
          rowNumber,
          empCode,
          month,
          placements: numValue,
        });
      }
      previewRows.push({
        rowNumber,
        summary: `${empCode} (${matchedUser?.name ?? ""}) · ${month} · ${numValue}`,
        valid: true,
      });
    }
  });

  return {
    type,
    totalRows: rawObjects.length,
    validRows,
    errors,
    previewRows,
    targetMonthKeys: Array.from(monthKeySet),
    monthCounts,
    missingColumns: [],
    newUsersCount,
    updatedUsersCount,
  };
}

function sumMonth(
  subs: TeamUser[],
  monthKey: string,
  field: "monthlyTargets" | "monthlyPlacements",
): number {
  return subs.reduce((sum, u) => sum + (u[field][monthKey] ?? 0), 0);
}

function recalculateManagerRollups(users: TeamUser[]): TeamUser[] {
  const next = users.map((u) => ({
    ...u,
    monthlyTargets: { ...u.monthlyTargets },
    monthlyPlacements: { ...u.monthlyPlacements },
  }));

  const rssmList = next.filter((u) => u.role === "RSSM");
  const bdaList = next.filter((u) => u.role === "BDA");
  const csoList = next.filter((u) => u.role === "CSO / SE / CSE");

  const monthKeys = new Set<string>(TRACKED_MONTH_KEYS);
  for (const u of next) {
    Object.keys(u.monthlyTargets).forEach((k) => monthKeys.add(k));
    Object.keys(u.monthlyPlacements).forEach((k) => monthKeys.add(k));
  }

  for (const bda of bdaList) {
    const subs = rssmList.filter((r) => r.reportsTo === bda.empCode);
    if (subs.length === 0) continue;
    for (const k of monthKeys) {
      bda.monthlyTargets[k] = sumMonth(subs, k, "monthlyTargets");
      bda.monthlyPlacements[k] = sumMonth(subs, k, "monthlyPlacements");
    }
    bda.target = bda.monthlyTargets["2026-12"] ?? bda.target;
    bda.placed = bda.monthlyPlacements["2026-12"] ?? bda.placed;
    bda.seasonTarget = TRACKED_MONTH_KEYS.reduce((s, k) => s + (bda.monthlyTargets[k] ?? 0), 0);
    bda.seasonPlaced = TRACKED_MONTH_KEYS.reduce((s, k) => s + (bda.monthlyPlacements[k] ?? 0), 0);
    bda.stonesUnlocked =
      bda.seasonPlaced >= 150 ? 3 : bda.seasonPlaced >= 125 ? 2 : bda.seasonPlaced >= 100 ? 1 : 0;
  }

  for (const cso of csoList) {
    const subs = [...bdaList, ...rssmList].filter((u) => u.reportsTo === cso.empCode);
    if (subs.length === 0) continue;
    for (const k of monthKeys) {
      cso.monthlyTargets[k] = sumMonth(subs, k, "monthlyTargets");
      cso.monthlyPlacements[k] = sumMonth(subs, k, "monthlyPlacements");
    }
    cso.target = cso.monthlyTargets["2026-12"] ?? cso.target;
    cso.placed = cso.monthlyPlacements["2026-12"] ?? cso.placed;
    cso.seasonTarget = TRACKED_MONTH_KEYS.reduce((s, k) => s + (cso.monthlyTargets[k] ?? 0), 0);
    cso.seasonPlaced = TRACKED_MONTH_KEYS.reduce((s, k) => s + (cso.monthlyPlacements[k] ?? 0), 0);
    cso.stonesUnlocked =
      cso.seasonPlaced >= 300 ? 3 : cso.seasonPlaced >= 200 ? 2 : cso.seasonPlaced >= 150 ? 1 : 0;
  }

  return next;
}

export function applyParsedUpload(params: {
  parseResult: UploadParseResult;
  fileName: string;
  fileSizeLabel: string;
  uploadedBy: string;
  dateLabel: string;
  users: TeamUser[];
  ledger: LedgerEntry[];
  monthlyData: Record<string, MonthlyDataSummary>;
  activeSeasonMonths?: string[] | undefined;
  achievementRatios?: AchievementRatio[] | undefined;
}): {
  nextUsers: TeamUser[];
  nextLedger: LedgerEntry[];
  nextMonthlyData: Record<string, MonthlyDataSummary>;
  uploadRecord: UploadRecord;
  addedCount: number;
  updatedCount: number;
} {
  const {
    parseResult,
    fileName,
    fileSizeLabel,
    uploadedBy,
    dateLabel,
    users,
    ledger,
    monthlyData,
    activeSeasonMonths,
    achievementRatios,
  } = params;
  const { type, totalRows, validRows, errors } = parseResult;
  const ratioByLevel = new Map<string, number>(
    (achievementRatios ?? initialAchievementRatios).map((r) => [r.level, r.placementsPerScoop]),
  );
  const seasonMonths =
    activeSeasonMonths && activeSeasonMonths.length > 0
      ? activeSeasonMonths
      : [...TRACKED_MONTH_KEYS];

  let workingUsers = users.map((u) => ({
    ...u,
    monthlyTargets: { ...u.monthlyTargets },
    monthlyPlacements: { ...u.monthlyPlacements },
  }));
  let workingLedger = [...ledger];
  const newLedgerEntries: LedgerEntry[] = [];
  let addedCount = 0;
  let updatedCount = 0;

  if (validRows.length > 0) {
    const prevStonesByCode = new Map(workingUsers.map((u) => [u.empCode, u.stonesUnlocked ?? 0]));
    const prevPlacedByCodeMonth = new Map<string, number>();
    for (const u of workingUsers) {
      for (const [mk, val] of Object.entries(u.monthlyPlacements)) {
        prevPlacedByCodeMonth.set(`${u.empCode}|${mk}`, val);
      }
    }

    if (type === "Participants") {
      const asmByRegion = new Map(
        workingUsers.filter((u) => u.role === "ASM").map((a) => [a.region, a]),
      );
      const userByCode = new Map(workingUsers.map((u) => [u.empCode.toUpperCase(), u]));
      for (const row of validRows as ParsedParticipantRow[]) {
        const existingIdx = workingUsers.findIndex((u) => u.empCode === row.empCode);
        const regionAsm = asmByRegion.get(row.region);
        const mgr = row.reportsTo !== "—" ? userByCode.get(row.reportsTo) : undefined;
        const resolvedAsm =
          row.role === "HO" || row.role === "ASM"
            ? "—"
            : mgr?.role === "ASM"
              ? mgr.name
              : mgr?.asm && mgr.asm !== "—"
                ? mgr.asm
                : (regionAsm?.name ?? "—");

        if (existingIdx >= 0) {
          const existing = workingUsers[existingIdx]!;
          const updated: TeamUser = {
            ...existing,
            name: row.name,
            mobile: row.mobile,
            email: row.email ?? existing.email,
            role: row.role as Role,
            region: row.region,
            territory: row.area,
            asm: resolvedAsm,
            reportsTo: row.reportsTo,
          };
          workingUsers[existingIdx] = updated;
          userByCode.set(row.empCode, updated);
          updatedCount += 1;
        } else {
          const emptySeasonMap = Object.fromEntries(seasonMonths.map((mk) => [mk, 0]));
          const created: TeamUser = {
            id: `u-imp-${Date.now()}-${row.rowNumber}`,
            name: row.name,
            empCode: row.empCode,
            role: row.role as Role,
            region: row.region,
            territory: row.area,
            asm: resolvedAsm,
            reportsTo: row.reportsTo,
            mobile: row.mobile,
            email: row.email,
            status: "Pending",
            placed: 0,
            target: 0,
            seasonPlaced: 0,
            seasonTarget: 0,
            monthlyTargets: { ...emptySeasonMap },
            monthlyPlacements: { ...emptySeasonMap },
            stonesUnlocked: 0,
            scoops: 0,
          };
          workingUsers.unshift(created);
          userByCode.set(row.empCode, created);
          addedCount += 1;
        }
      }
      workingUsers = recalculateManagerRollups(workingUsers);
    } else if (type === "Monthly Targets") {
      for (const row of validRows as ParsedTargetRow[]) {
        const user = workingUsers.find((u) => u.empCode === row.empCode);
        if (!user) continue;
        user.monthlyTargets[row.month] = row.target;
        if (row.month === "2026-12") {
          user.target = row.target;
        }
        user.seasonTarget = TRACKED_MONTH_KEYS.reduce(
          (s, k) => s + (user.monthlyTargets[k] ?? 0),
          0,
        );
      }
      workingUsers = recalculateManagerRollups(workingUsers);
    } else {
      // Monthly Achievements
      const affectedMonths = new Set<string>();
      for (const row of validRows as ParsedAchievementRow[]) {
        const user = workingUsers.find((u) => u.empCode === row.empCode);
        if (!user) continue;
        affectedMonths.add(row.month);
        user.monthlyPlacements[row.month] = row.placements;
        if (row.month === "2026-12") {
          user.placed = row.placements;
        }
        user.seasonPlaced = TRACKED_MONTH_KEYS.reduce(
          (s, k) => s + (user.monthlyPlacements[k] ?? 0),
          0,
        );
        user.stonesUnlocked =
          user.seasonPlaced >= 100
            ? 3
            : user.seasonPlaced >= 75
              ? 2
              : user.seasonPlaced >= 50
                ? 1
                : 0;
      }

      workingUsers = recalculateManagerRollups(workingUsers);

      // One "Placement credit" row per person per month; re-uploads replace that month's credit.
      const stamp = new Date().toISOString().slice(0, 10);
      const changedUserMonthPairs = new Set<string>();
      for (const u of workingUsers) {
        if (u.role !== "RSSM" && u.role !== "BDA" && u.role !== "CSO / SE / CSE") continue;
        for (const mk of affectedMonths) {
          const prevP = prevPlacedByCodeMonth.get(`${u.empCode}|${mk}`) ?? 0;
          const nextP = u.monthlyPlacements[mk] ?? 0;
          if (nextP !== prevP) {
            changedUserMonthPairs.add(`${u.id}|${mk}`);
          }
        }
      }

      if (changedUserMonthPairs.size > 0) {
        workingLedger = workingLedger.filter(
          (entry) =>
            !(
              entry.type === "Placement credit" &&
              changedUserMonthPairs.has(`${entry.userId}|${entry.date.slice(0, 7)}`)
            ),
        );
      }

      for (const u of workingUsers) {
        if (u.role !== "RSSM" && u.role !== "BDA" && u.role !== "CSO / SE / CSE") continue;
        const placementsPerScoop = ratioByLevel.get(u.role) ?? 1;
        const stoneBonus = u.role === "RSSM" ? 500 : u.role === "BDA" ? 1000 : 1500;

        for (const mk of affectedMonths) {
          if (!changedUserMonthPairs.has(`${u.id}|${mk}`)) continue;
          const nextP = u.monthlyPlacements[mk] ?? 0;
          const creditScoops = calculatePlacementScoops(nextP, placementsPerScoop);
          if (creditScoops > 0) {
            newLedgerEntries.push({
              id: `TXN-PLC-${mk.replace("-", "")}-${u.empCode}`,
              date: `${mk}-28`,
              userId: u.id,
              user: u.name,
              empCode: u.empCode,
              role: u.role,
              region: u.region,
              type: "Placement credit",
              description: `${nextP} verified placements (${placementsPerScoop}:1)`,
              reference: `PLC-${mk}-${nextP}`,
              scoops: creditScoops,
              status: "Completed",
            });
          }
        }

        const prevStones = prevStonesByCode.get(u.empCode) ?? 0;
        const nextStones = u.stonesUnlocked ?? 0;
        if (nextStones > prevStones) {
          const addedStones = nextStones - prevStones;
          newLedgerEntries.push({
            id: `TXN-STN-${Date.now()}-${u.empCode}`,
            date: stamp,
            userId: u.id,
            user: u.name,
            empCode: u.empCode,
            role: u.role,
            region: u.region,
            type: "Scoop Stone",
            description: `${addedStones} new Scoop Stone${addedStones > 1 ? "s" : ""} unlocked via import`,
            reference: `STN-IMP-${u.empCode}`,
            scoops: addedStones * stoneBonus,
            status: "Completed",
          });
        }
      }
    }
  }

  const nextLedger =
    newLedgerEntries.length > 0 ? [...newLedgerEntries, ...workingLedger] : workingLedger;
  if (newLedgerEntries.length > 0 || workingLedger.length !== ledger.length) {
    const netByUser = new Map<string, number>();
    for (const entry of nextLedger) {
      if (entry.status !== "Completed") continue;
      netByUser.set(entry.userId, (netByUser.get(entry.userId) ?? 0) + entry.scoops);
    }
    workingUsers = workingUsers.map((u) => ({
      ...u,
      scoops: Math.max(0, netByUser.get(u.id) ?? 0),
    }));
  }

  const status: UploadStatus =
    validRows.length === 0 ? "Failed" : errors.length > 0 ? "Completed with errors" : "Completed";

  const uploadRecord: UploadRecord = {
    id: `up-${Date.now()}`,
    file: fileName,
    type,
    monthKey: parseResult.targetMonthKeys[0] ?? "2026-12",
    uploadedBy,
    date: dateLabel,
    fileSize: fileSizeLabel,
    records: totalRows,
    successfulRecords: validRows.length,
    users: validRows.length,
    errors: errors.length,
    status,
    validationErrors: errors,
  };

  const nextMonthlyData = { ...monthlyData };
  if (status !== "Failed" && (type === "Monthly Targets" || type === "Monthly Achievements")) {
    for (const mk of parseResult.targetMonthKeys) {
      const existing = nextMonthlyData[mk] ?? {
        monthKey: mk,
        target: 0,
        placements: 0,
        lastUpdated: null,
      };
      nextMonthlyData[mk] = {
        ...existing,
        lastUpdated: dateLabel,
      };
    }
  }

  return {
    nextUsers: workingUsers,
    nextLedger,
    nextMonthlyData,
    uploadRecord,
    addedCount,
    updatedCount,
  };
}

export function buildTemplateRows(
  type: UploadType,
  users: TeamUser[],
): Record<string, string | number>[] {
  const sampleRssms = users.filter((u) => u.role === "RSSM").slice(0, 3);
  const sampleBda = users.find((u) => u.role === "BDA");
  const sampleCso = users.find((u) => u.role === "CSO / SE / CSE");
  const sampleAsm = users.find((u) => u.role === "ASM");

  if (type === "Participants") {
    const r = sampleRssms[0];
    return [
      {
        "employee code": "KW99001",
        name: "Aarav Sharma",
        mobile: "9876543210",
        email: "aarav.sharma@example.com",
        role: "RSSM",
        region: r?.region ?? "West",
        area: r?.territory ?? "Mumbai",
        reportsTo: sampleBda?.empCode ?? "KW10434",
      },
      {
        "employee code": "KW99002",
        name: "Neha Deshmukh",
        mobile: "9876543211",
        email: "neha.deshmukh@example.com",
        role: "BDA",
        region: sampleBda?.region ?? "West",
        area: sampleBda?.territory ?? "Mumbai",
        reportsTo: sampleCso?.empCode ?? "KW10400",
      },
      {
        "employee code": "KW99003",
        name: "Vikram Nair",
        mobile: "9876543212",
        email: "vikram.nair@example.com",
        role: "CSO/SE/CSE",
        region: sampleCso?.region ?? "West",
        area: sampleCso?.territory ?? "Mumbai",
        reportsTo: sampleAsm?.empCode ?? "KW10140",
      },
    ];
  }

  const now = new Date();
  const curMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  if (type === "Monthly Targets") {
    return sampleRssms.map((u) => ({
      "employee code": u.empCode,
      month: curMonth,
      target: u.monthlyTargets[curMonth] ?? 30,
    }));
  }

  return sampleRssms.map((u) => ({
    "employee code": u.empCode,
    month: curMonth,
    placements: (u.monthlyPlacements[curMonth] ?? 25) + 3,
  }));
}

export function downloadUploadTemplate(type: UploadType, users: TeamUser[]): void {
  const rows = buildTemplateRows(type, users);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Template");
  const slug = type.toLowerCase().replace(/\s+/g, "-");
  XLSX.writeFile(workbook, `scoop-club-${slug}-template.xlsx`);
}

function normalizeRewardType(raw: string): RewardCategory | null {
  const normalized = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (normalized === "voucher") return "Voucher";
  if (normalized === "physical gift") return "Physical gift";
  return null;
}

function normalizeRewardStatus(raw: string): RewardStatus | null {
  const normalized = raw.trim().toLowerCase();
  if (normalized === "active") return "Active";
  if (normalized === "inactive") return "Inactive";
  return null;
}

function parseWholeNumberCell(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (!/^-?\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) ? num : null;
}

function generateNextRewardId(existing: Reward[]): string {
  const maxNum = existing.reduce((max, item) => {
    const match = /^RW-(\d+)$/i.exec(item.id.trim());
    const num = match ? Number(match[1]) : 0;
    return num > max ? num : max;
  }, 100);
  return `RW-${maxNum + 1}`;
}

export function parseRewardsUploadBuffer(
  buffer: ArrayBuffer | Uint8Array,
  existingRewards: Reward[],
): RewardsUploadParseResult {
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      totalRows: 0,
      validRows: [],
      errors: [
        {
          row: 1,
          field: "File",
          description: "Workbook contains no sheets.",
          suggestion: "Download and use the Rewards template.",
        },
      ],
      previewRows: [],
      missingColumns: ["name", "type", "scoops price", "stock"],
      newRewardsCount: 0,
      updatedRewardsCount: 0,
    };
  }

  const sheet = workbook.Sheets[firstSheetName]!;
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  const headerMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
  const rawHeaders = ((headerMatrix[0] as unknown[] | undefined) ?? []).map((cell) =>
    String(cell ?? "").trim(),
  );

  const { map, missing } = resolveColumnMap(
    rawHeaders,
    ["name", "type", "scoops price", "stock"],
    ["reward id", "description", "status"],
  );

  if (missing.length > 0) {
    return {
      totalRows: rawObjects.length,
      validRows: [],
      errors: [
        {
          row: 1,
          field: "Header",
          description: `Missing required column(s): ${missing.join(", ")}`,
          suggestion: "Use the Rewards template headers.",
        },
      ],
      previewRows: [],
      missingColumns: missing,
      newRewardsCount: 0,
      updatedRewardsCount: 0,
    };
  }

  const existingById = new Map(existingRewards.map((r) => [r.id.trim().toUpperCase(), r]));
  const seenNames = new Set<string>();
  const seenIds = new Set<string>();

  const validRows: ParsedRewardRow[] = [];
  const errors: UploadValidationError[] = [];
  const previewRows: PreviewRowItem[] = [];
  let newRewardsCount = 0;
  let updatedRewardsCount = 0;

  rawObjects.forEach((rawRow, idx) => {
    const rowNumber = idx + 2;
    const cell = (key: string) => {
      const col = map[key];
      return col ? String(rawRow[col] ?? "").trim() : "";
    };

    const rawId = cell("reward id");
    const name = cell("name");
    const rawDesc = cell("description");
    const rawType = cell("type");
    const rawPrice = cell("scoops price");
    const rawStock = cell("stock");
    const rawStatus = cell("status");

    const rowErrors: UploadValidationError[] = [];
    const pushErr = (field: string, description: string, suggestion: string) => {
      rowErrors.push({ row: rowNumber, field, description, suggestion });
    };

    let matchedId: string | null = null;
    if (rawId) {
      const upperId = rawId.toUpperCase();
      const existing = existingById.get(upperId);
      if (!existing) {
        pushErr(
          "Reward ID",
          `Unknown reward ID "${rawId}".`,
          "Leave blank for a new reward or use an existing ID.",
        );
      } else if (seenIds.has(upperId)) {
        pushErr(
          "Reward ID",
          `Duplicate reward ID "${rawId}" in file.`,
          "Keep each reward ID unique.",
        );
      } else {
        seenIds.add(upperId);
        matchedId = existing.id;
      }
    }

    if (!name) {
      pushErr("Name", "Reward name is required.", "Enter a reward name.");
    } else {
      const nameKey = name.toLowerCase();
      if (seenNames.has(nameKey)) {
        pushErr(
          "Name",
          `Duplicate reward name "${name}" in file.`,
          "Use unique reward names in the file.",
        );
      } else {
        seenNames.add(nameKey);
      }
    }

    const parsedType = normalizeRewardType(rawType);
    if (!parsedType) {
      pushErr(
        "Type",
        `Invalid type "${rawType || "(blank)"}".`,
        'Use "Voucher" or "Physical gift".',
      );
    }

    const scoops = parseWholeNumberCell(rawPrice);
    if (scoops === null || scoops <= 0) {
      pushErr(
        "Scoops price",
        `Invalid Scoops price "${rawPrice || "(blank)"}".`,
        "Enter a whole number above 0.",
      );
    }

    let stock = 0;
    if (parsedType !== "Voucher") {
      const parsedStock = parseWholeNumberCell(rawStock);
      if (parsedStock === null || parsedStock < 0) {
        pushErr(
          "Stock",
          `Invalid stock "${rawStock || "(blank)"}".`,
          "Enter a whole number 0 or above.",
        );
      } else {
        stock = parsedStock;
      }
    }

    let parsedStatus: RewardStatus | null = null;
    if (rawStatus) {
      parsedStatus = normalizeRewardStatus(rawStatus);
      if (!parsedStatus) {
        pushErr(
          "Status",
          `Invalid status "${rawStatus}".`,
          'Use "Active" or "Inactive" (or leave blank).',
        );
      }
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      previewRows.push({
        rowNumber,
        summary: name ? `${name}${rawId ? ` (${rawId})` : ""}` : rawId || `Row ${rowNumber}`,
        valid: false,
        error: rowErrors.map((e) => e.description).join(" "),
      });
      return;
    }

    if (matchedId) updatedRewardsCount += 1;
    else newRewardsCount += 1;

    validRows.push({
      rowNumber,
      id: matchedId,
      name,
      description: rawDesc || null,
      type: parsedType!,
      scoops: scoops!,
      stock,
      status: parsedStatus,
    });

    previewRows.push({
      rowNumber,
      summary: `${matchedId ? `${matchedId} · ` : "New · "}${name} (${parsedType}, ${scoops} Scoops${parsedType === "Voucher" ? "" : `, stock ${stock}`})`,
      valid: true,
    });
  });

  return {
    totalRows: rawObjects.length,
    validRows,
    errors,
    previewRows,
    missingColumns: [],
    newRewardsCount,
    updatedRewardsCount,
  };
}

export function applyParsedRewardsUpload(params: {
  parseResult: RewardsUploadParseResult;
  fileName: string;
  fileSizeLabel: string;
  uploadedBy: string;
  dateLabel: string;
  rewards: Reward[];
}): {
  nextRewards: Reward[];
  uploadRecord: UploadRecord;
  addedCount: number;
  updatedCount: number;
} {
  const { parseResult, fileName, fileSizeLabel, uploadedBy, dateLabel, rewards } = params;
  const today = new Date().toISOString().slice(0, 10);
  const working = rewards.map((r) => ({ ...r }));
  let addedCount = 0;
  let updatedCount = 0;

  for (const row of parseResult.validRows) {
    if (row.id) {
      const idx = working.findIndex((r) => r.id === row.id);
      if (idx >= 0) {
        const existing = working[idx]!;
        working[idx] = {
          ...existing,
          name: row.name,
          description: row.description ?? existing.description,
          category: row.type,
          scoops: row.scoops,
          stock: row.type === "Voucher" ? existing.stock : row.stock,
          status: row.status ?? existing.status,
          updatedAt: today,
        };
        updatedCount += 1;
      }
    } else {
      const newId = generateNextRewardId(working);
      working.unshift({
        id: newId,
        name: row.name,
        description: row.description ?? "",
        category: row.type,
        scoops: row.scoops,
        stock: row.stock,
        redeemed: 0,
        status: row.status ?? "Active",
        imageUrl: "",
        createdAt: today,
        updatedAt: today,
      });
      addedCount += 1;
    }
  }

  const status: UploadStatus =
    parseResult.validRows.length === 0 && parseResult.errors.length > 0
      ? "Failed"
      : parseResult.errors.length > 0
        ? "Completed with errors"
        : "Completed";

  const uploadRecord: UploadRecord = {
    id: `UP-${Date.now().toString().slice(-4)}`,
    file: fileName,
    type: "Rewards",
    monthKey: "",
    uploadedBy,
    date: dateLabel,
    fileSize: fileSizeLabel,
    records: parseResult.totalRows,
    successfulRecords: parseResult.validRows.length,
    users: parseResult.validRows.length,
    errors: parseResult.errors.length,
    status,
    validationErrors: parseResult.errors,
  };

  return {
    nextRewards: working,
    uploadRecord,
    addedCount,
    updatedCount,
  };
}

export function buildRewardsTemplateRows(): Record<string, string | number>[] {
  return [
    {
      "reward ID": "",
      name: "Flipkart Gift Voucher ₹500",
      description: "Digital gift voucher code delivered via SMS and email",
      type: "Voucher",
      "Scoops price": 500,
      stock: "Ignored for Vouchers (counted from codes)",
      status: "Active",
    },
    {
      "reward ID": "",
      name: "Kwality Wall's Insulated Flask",
      description: "500ml stainless steel branded vacuum flask",
      type: "Physical gift",
      "Scoops price": 1200,
      stock: 45,
      status: "Active",
    },
  ];
}

export function downloadRewardsTemplate(): void {
  const rows = buildRewardsTemplateRows();
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Template");
  XLSX.writeFile(workbook, "scoop-club-rewards-template.xlsx");
}

export interface ParsedVoucherCodeRow {
  rowNumber: number;
  code: string;
  expiryDate: string | null;
}

export interface VoucherCodesUploadParseResult {
  totalRows: number;
  validRows: ParsedVoucherCodeRow[];
  errors: UploadValidationError[];
  previewRows: PreviewRowItem[];
  missingColumns: string[];
}

const VOUCHER_CODE_HEADER_ALIASES: Record<string, string[]> = {
  code: ["code", "voucher code", "coupon code"],
  "expiry date": ["expiry date", "expiry", "expires", "valid till", "valid until"],
};

function resolveVoucherCodeColumnMap(rawHeaders: string[]): {
  map: Record<string, string>;
  missing: string[];
} {
  const normalizedToRaw = new Map<string, string>();
  for (const raw of rawHeaders) {
    normalizedToRaw.set(normalizeHeader(raw), raw);
  }
  const map: Record<string, string> = {};
  const missing: string[] = [];

  for (const key of ["code"] as const) {
    const found = VOUCHER_CODE_HEADER_ALIASES[key]!.find((a) => normalizedToRaw.has(a));
    if (found) map[key] = normalizedToRaw.get(found)!;
    else missing.push(key);
  }
  for (const key of ["expiry date"] as const) {
    const found = VOUCHER_CODE_HEADER_ALIASES[key]!.find((a) => normalizedToRaw.has(a));
    if (found) map[key] = normalizedToRaw.get(found)!;
  }
  return { map, missing };
}

function parseOptionalExpiryDate(raw: unknown): { iso: string | null; invalid: boolean } {
  if (raw === null || raw === undefined) return { iso: null, invalid: false };
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (!parsed || !parsed.y || !parsed.m || !parsed.d) return { iso: null, invalid: true };
    const iso = `${String(parsed.y).padStart(4, "0")}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
    return { iso, invalid: false };
  }
  const str = String(raw).trim();
  if (!str) return { iso: null, invalid: false };
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const check = new Date(`${str}T00:00:00Z`);
    if (Number.isNaN(check.getTime())) return { iso: null, invalid: true };
    return { iso: str, invalid: false };
  }
  const parsedMs = Date.parse(str);
  if (Number.isNaN(parsedMs)) return { iso: null, invalid: true };
  const dt = new Date(parsedMs);
  const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  return { iso, invalid: false };
}

export function parseVoucherCodesUploadBuffer(
  buffer: ArrayBuffer | Uint8Array,
  existingVoucherCodes: VoucherCode[],
  todayIso: string = new Date().toISOString().slice(0, 10),
): VoucherCodesUploadParseResult {
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      totalRows: 0,
      validRows: [],
      errors: [
        {
          row: 1,
          field: "File",
          description: "Workbook contains no sheets.",
          suggestion: "Download and use the Voucher Codes template.",
        },
      ],
      previewRows: [],
      missingColumns: ["code"],
    };
  }

  const sheet = workbook.Sheets[firstSheetName]!;
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  const headerMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
  const rawHeaders = ((headerMatrix[0] as unknown[] | undefined) ?? []).map((cell) =>
    String(cell ?? "").trim(),
  );

  const { map, missing } = resolveVoucherCodeColumnMap(rawHeaders);
  if (missing.length > 0) {
    return {
      totalRows: rawObjects.length,
      validRows: [],
      errors: [
        {
          row: 1,
          field: "Header",
          description: `Missing required column(s): ${missing.join(", ")}`,
          suggestion: 'Include a "code" column (and optional "expiry date" column).',
        },
      ],
      previewRows: [],
      missingColumns: missing,
    };
  }

  const existingCodeSet = new Set(existingVoucherCodes.map((c) => c.code.trim().toUpperCase()));
  const seenCodesInFile = new Set<string>();

  const validRows: ParsedVoucherCodeRow[] = [];
  const errors: UploadValidationError[] = [];
  const previewRows: PreviewRowItem[] = [];

  rawObjects.forEach((rawRow, idx) => {
    const rowNumber = idx + 2;
    const rawCode = map["code"] ? String(rawRow[map["code"]] ?? "").trim() : "";
    const rawExpiry = map["expiry date"] ? rawRow[map["expiry date"]] : "";

    const rowErrors: UploadValidationError[] = [];
    const pushErr = (field: string, description: string, suggestion: string) => {
      rowErrors.push({ row: rowNumber, field, description, suggestion });
    };

    if (!rawCode) {
      pushErr("Code", "Voucher code is required.", "Enter a non-empty voucher code.");
    } else {
      const upperCode = rawCode.toUpperCase();
      if (seenCodesInFile.has(upperCode)) {
        pushErr(
          "Code",
          `Duplicate code "${maskVoucherCode(rawCode)}" in file.`,
          "Remove duplicate voucher codes from the file.",
        );
      } else if (existingCodeSet.has(upperCode)) {
        pushErr(
          "Code",
          `Code "${maskVoucherCode(rawCode)}" is already loaded for a voucher.`,
          "Use only new, unused voucher codes.",
        );
      } else {
        seenCodesInFile.add(upperCode);
      }
    }

    const { iso: expiryIso, invalid: invalidExpiry } = parseOptionalExpiryDate(rawExpiry);
    if (invalidExpiry) {
      pushErr(
        "Expiry date",
        `Invalid expiry date "${String(rawExpiry ?? "")}".`,
        "Use YYYY-MM-DD format or leave blank.",
      );
    } else if (expiryIso && expiryIso < todayIso) {
      pushErr(
        "Expiry date",
        `Expiry date ${expiryIso} is already expired.`,
        "Provide a future expiry date or leave blank.",
      );
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      previewRows.push({
        rowNumber,
        summary: rawCode ? maskVoucherCode(rawCode) : `Row ${rowNumber}`,
        valid: false,
        error: rowErrors.map((e) => e.description).join(" "),
      });
      return;
    }

    validRows.push({
      rowNumber,
      code: rawCode,
      expiryDate: expiryIso,
    });

    previewRows.push({
      rowNumber,
      summary: `${maskVoucherCode(rawCode)}${expiryIso ? ` · exp ${expiryIso}` : ""}`,
      valid: true,
    });
  });

  return {
    totalRows: rawObjects.length,
    validRows,
    errors,
    previewRows,
    missingColumns: [],
  };
}

export function applyParsedVoucherCodesUpload(params: {
  parseResult: VoucherCodesUploadParseResult;
  reward: Reward;
  fileName: string;
  fileSizeLabel: string;
  uploadedBy: string;
  dateLabel: string;
  voucherCodes: VoucherCode[];
}): {
  nextVoucherCodes: VoucherCode[];
  uploadRecord: UploadRecord;
  addedCount: number;
} {
  const { parseResult, reward, fileName, fileSizeLabel, uploadedBy, dateLabel, voucherCodes } =
    params;
  const today = new Date().toISOString().slice(0, 10);
  const stampId = Date.now().toString().slice(-5);

  const newCodes: VoucherCode[] = parseResult.validRows.map((row, idx) => ({
    id: `VC-${reward.id}-${stampId}-${idx + 1}`,
    rewardId: reward.id,
    code: row.code,
    expiryDate: row.expiryDate,
    status: "Unused",
    usedByRedemptionId: null,
    usedAt: null,
    uploadedAt: today,
  }));

  const nextVoucherCodes = [...voucherCodes, ...newCodes];

  const status: UploadStatus =
    parseResult.validRows.length === 0 && parseResult.errors.length > 0
      ? "Failed"
      : parseResult.errors.length > 0
        ? "Completed with errors"
        : "Completed";

  const uploadRecord: UploadRecord = {
    id: `UP-${Date.now().toString().slice(-4)}`,
    file: fileName,
    type: "Voucher Codes",
    monthKey: "",
    uploadedBy,
    date: dateLabel,
    fileSize: fileSizeLabel,
    records: parseResult.totalRows,
    successfulRecords: parseResult.validRows.length,
    users: parseResult.validRows.length,
    errors: parseResult.errors.length,
    status,
    validationErrors: parseResult.errors,
  };

  return {
    nextVoucherCodes,
    uploadRecord,
    addedCount: newCodes.length,
  };
}

export function buildVoucherCodesTemplateRows(): Record<string, string>[] {
  return [
    {
      code: "SWG-DEMO-1042",
      "expiry date": "2027-06-30",
    },
    {
      code: "SWG-DEMO-1043",
      "expiry date": "",
    },
  ];
}

export function downloadVoucherCodesTemplate(): void {
  const rows = buildVoucherCodesTemplateRows();
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Template");
  XLSX.writeFile(workbook, "scoop-club-voucher-codes-template.xlsx");
}
