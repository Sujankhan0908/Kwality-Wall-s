import * as XLSX from "xlsx";

import {
  initialRegions,
  TRACKED_MONTH_KEYS,
  type LedgerEntry,
  type MonthlyDataSummary,
  type Role,
  type TeamUser,
  type UploadRecord,
  type UploadStatus,
  type UploadType,
  type UploadValidationError,
} from "@/lib/mock-data";

export interface ParsedParticipantRow {
  rowNumber: number;
  empCode: string;
  name: string;
  mobile: string;
  role: "RSSM" | "BDA" | "CSO / SE / CSE";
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
  missingColumns: string[];
}

export const UPLOAD_TEMPLATE_HEADERS: Record<UploadType, readonly string[]> = {
  Participants: ["employee code", "name", "mobile", "role", "region", "area", "reportsTo"],
  "Monthly Targets": ["employee code", "month", "target"],
  "Monthly Achievements": ["employee code", "month", "placements"],
};

const HEADER_ALIASES: Record<string, string[]> = {
  "employee code": ["employee code", "empcode", "emp code", "rssm employee code", "code"],
  name: ["name", "employee name", "full name"],
  mobile: ["mobile", "phone", "mobile number"],
  role: ["role", "level"],
  region: ["region", "zone"],
  area: ["area", "territory", "region / area"],
  reportsTo: ["reportsto", "reports to", "reporting manager", "manager code"],
  month: ["month", "month key", "period"],
  target: ["target", "monthly target"],
  placements: ["placements", "placement count", "actual", "achieved"],
};

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, " ");
}

function resolveColumnMap(
  rawHeaders: string[],
  requiredKeys: readonly string[],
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

  return { map, missing };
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

function normalizeRole(raw: string): "RSSM" | "BDA" | "CSO / SE / CSE" | null {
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
  return null;
}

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
      missingColumns: [...UPLOAD_TEMPLATE_HEADERS[type]],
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
    const { missing } = resolveColumnMap(firstHeaderRow, required);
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
      missingColumns: missing,
    };
  }

  const rawHeaders = Object.keys(rawObjects[0] ?? {});
  const required = UPLOAD_TEMPLATE_HEADERS[type];
  const { map, missing } = resolveColumnMap(rawHeaders, required);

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
      missingColumns: missing,
    };
  }

  const userByCode = new Map(existingUsers.map((u) => [u.empCode.toUpperCase(), u]));
  const validRegionSet = new Set(initialRegions.map((r) => r.name));
  const seenKeys = new Set<string>();

  const validRows: ParsedUploadRow[] = [];
  const errors: UploadValidationError[] = [];
  const previewRows: PreviewRowItem[] = [];
  const monthKeySet = new Set<string>();

  rawObjects.forEach((raw, idx) => {
    const rowNumber = idx + 2; // 1-indexed header + 1-based data row
    const get = (key: string) => String(raw[map[key]!] ?? "").trim();

    if (type === "Participants") {
      const empCode = get("employee code").toUpperCase();
      const name = get("name");
      const mobile = get("mobile");
      const rawRole = get("role");
      const region = get("region");
      const area = get("area");
      const reportsTo = get("reportsTo").toUpperCase();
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
      if (!role) {
        rowErrs.push({
          row: rowNumber,
          field: "role",
          description: `Invalid role "${rawRole}".`,
          suggestion: "Use RSSM, BDA, or CSO / SE / CSE.",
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

      if (empCode) seenKeys.add(empCode);

      if (rowErrs.length > 0) {
        errors.push(...rowErrs);
        previewRows.push({
          rowNumber,
          summary: `${empCode || "—"} · ${name || "—"} (${rawRole || "—"})`,
          valid: false,
          error: rowErrs[0]!.description,
        });
      } else if (role) {
        validRows.push({
          rowNumber,
          empCode,
          name,
          mobile: mobile || "Not provided",
          role,
          region,
          area: area || region,
          reportsTo: reportsTo || "—",
        });
        previewRows.push({
          rowNumber,
          summary: `${empCode} · ${name} · ${role} · ${region}`,
          valid: true,
        });
      }
      return;
    }

    // Monthly Targets or Monthly Achievements (RSSM only)
    const empCode = get("employee code").toUpperCase();
    const month = get("month");
    const metricKey = type === "Monthly Targets" ? "target" : "placements";
    const rawValue = get(metricKey);
    const numValue = Number(rawValue);

    const rowErrs: UploadValidationError[] = [];
    const matchedUser = empCode ? userByCode.get(empCode) : undefined;
    const dedupeKey = `${empCode}|${month}`;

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

    if (empCode && month && seenKeys.has(dedupeKey)) {
      rowErrs.push({
        row: rowNumber,
        field: "employee code",
        description: `Duplicate entry for ${empCode} in ${month}.`,
        suggestion: "Keep only one row per RSSM per month.",
      });
    }

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      rowErrs.push({
        row: rowNumber,
        field: "month",
        description: `Invalid month "${month}". Expected YYYY-MM.`,
        suggestion: "Use YYYY-MM format (for example, 2026-12).",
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

    if (empCode && month) seenKeys.add(dedupeKey);

    if (rowErrs.length > 0) {
      errors.push(...rowErrs);
      previewRows.push({
        rowNumber,
        summary: `${empCode || "—"} · ${month || "—"} · ${rawValue || "—"}`,
        valid: false,
        error: rowErrs[0]!.description,
      });
    } else {
      monthKeySet.add(month);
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
    missingColumns: [],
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
}): {
  nextUsers: TeamUser[];
  nextLedger: LedgerEntry[];
  nextMonthlyData: Record<string, MonthlyDataSummary>;
  uploadRecord: UploadRecord;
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
  } = params;
  const { type, totalRows, validRows, errors } = parseResult;

  let workingUsers = users.map((u) => ({
    ...u,
    monthlyTargets: { ...u.monthlyTargets },
    monthlyPlacements: { ...u.monthlyPlacements },
  }));
  const newLedgerEntries: LedgerEntry[] = [];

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
      for (const row of validRows as ParsedParticipantRow[]) {
        const existingIdx = workingUsers.findIndex((u) => u.empCode === row.empCode);
        const regionAsm = asmByRegion.get(row.region);
        if (existingIdx >= 0) {
          const existing = workingUsers[existingIdx]!;
          workingUsers[existingIdx] = {
            ...existing,
            name: row.name,
            mobile: row.mobile,
            role: row.role as Role,
            region: row.region,
            territory: row.area,
            reportsTo: row.reportsTo,
          };
        } else {
          const defaultTarget = row.role === "RSSM" ? 25 : row.role === "BDA" ? 125 : 150;
          workingUsers.unshift({
            id: `u-imp-${Date.now()}-${row.rowNumber}`,
            name: row.name,
            empCode: row.empCode,
            role: row.role,
            region: row.region,
            territory: row.area,
            asm: regionAsm?.name ?? "—",
            reportsTo: row.reportsTo !== "—" ? row.reportsTo : (regionAsm?.empCode ?? "—"),
            mobile: row.mobile,
            status: "Active",
            placed: 0,
            target: defaultTarget,
            seasonPlaced: 0,
            seasonTarget: defaultTarget * 4,
            monthlyTargets: {
              "2026-09": 0,
              "2026-10": 0,
              "2026-11": 0,
              "2026-12": defaultTarget,
            },
            monthlyPlacements: {
              "2026-09": 0,
              "2026-10": 0,
              "2026-11": 0,
              "2026-12": 0,
            },
            stonesUnlocked: 0,
            scoops: 0,
          });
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

      // Credit earned Scoops to ledger for new placements & newly unlocked Stones
      const stamp = new Date().toISOString().slice(0, 10);
      for (const u of workingUsers) {
        if (u.role !== "RSSM" && u.role !== "BDA" && u.role !== "CSO / SE / CSE") continue;
        const ratio = u.role === "RSSM" ? 1 : 3;
        const stoneBonus = u.role === "RSSM" ? 500 : u.role === "BDA" ? 1000 : 1500;

        for (const mk of affectedMonths) {
          const prevP = prevPlacedByCodeMonth.get(`${u.empCode}|${mk}`) ?? 0;
          const nextP = u.monthlyPlacements[mk] ?? 0;
          const deltaP = nextP - prevP;
          if (deltaP > 0) {
            newLedgerEntries.push({
              id: `TXN-IMP-${Date.now()}-${u.empCode}-${mk}`,
              date: stamp,
              userId: u.id,
              user: u.name,
              empCode: u.empCode,
              role: u.role,
              region: u.region,
              type: "Placement credit",
              description: `${deltaP} verified placements imported (${mk}, ×${ratio})`,
              reference: `IMP-${mk}-${u.empCode}`,
              scoops: deltaP * ratio,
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
    nextLedger: newLedgerEntries.length > 0 ? [...newLedgerEntries, ...ledger] : ledger,
    nextMonthlyData,
    uploadRecord,
  };
}

export function buildTemplateRows(
  type: UploadType,
  users: TeamUser[],
): Record<string, string | number>[] {
  const sampleRssms = users.filter((u) => u.role === "RSSM").slice(0, 3);
  const sampleBda = users.find((u) => u.role === "BDA");
  const sampleCso = users.find((u) => u.role === "CSO / SE / CSE");

  if (type === "Participants") {
    const r = sampleRssms[0];
    return [
      {
        "employee code": "KW99001",
        name: "Aarav Sharma",
        mobile: "9876543210",
        role: "RSSM",
        region: r?.region ?? "West",
        area: r?.territory ?? "Mumbai",
        reportsTo: sampleBda?.empCode ?? "KW10434",
      },
      {
        "employee code": "KW99002",
        name: "Neha Deshmukh",
        mobile: "9876543211",
        role: "BDA",
        region: sampleBda?.region ?? "West",
        area: sampleBda?.territory ?? "Mumbai",
        reportsTo: sampleCso?.empCode ?? "KW10400",
      },
      {
        "employee code": "KW99003",
        name: "Vikram Nair",
        mobile: "9876543212",
        role: "CSO / SE / CSE",
        region: sampleCso?.region ?? "West",
        area: sampleCso?.territory ?? "Mumbai",
        reportsTo: "KW10140",
      },
    ];
  }

  if (type === "Monthly Targets") {
    return sampleRssms.map((u) => ({
      "employee code": u.empCode,
      month: "2026-12",
      target: u.monthlyTargets["2026-12"] ?? 30,
    }));
  }

  return sampleRssms.map((u) => ({
    "employee code": u.empCode,
    month: "2026-12",
    placements: (u.monthlyPlacements["2026-12"] ?? 25) + 3,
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
