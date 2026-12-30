/**
 * Illustrative demo data for the SCOOP CLUB HO admin dashboard.
 * Nothing here is real programme data. Replace with API calls behind src/lib/store.tsx.
 */

export type Period = "season" | "december";

export interface PeriodStat {
  target: number;
  placements: number;
  scoopsIssued: number;
  scoopsRedeemed: number;
}

export interface Region {
  id: string;
  name: string;
  rsm: string;
  hub: string;
  users: number;
  season: PeriodStat;
  december: PeriodStat;
}

export const SEASON_LABEL = "Season 1: Jan to Apr 2027";

export const initialRegions: Region[] = [
  {
    id: "west",
    name: "West",
    rsm: "Farhan Qureshi",
    hub: "Mumbai",
    users: 0,
    season: { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
    december: { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
  },
  {
    id: "south-1",
    name: "South 1",
    rsm: "Lakshmi Menon",
    hub: "Hyderabad",
    users: 0,
    season: { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
    december: { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
  },
  {
    id: "north-1",
    name: "North 1",
    rsm: "Gurpreet Sandhu",
    hub: "Delhi NCR",
    users: 0,
    season: { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
    december: { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
  },
  {
    id: "south-2",
    name: "South 2",
    rsm: "Arun Krishnan",
    hub: "Chennai",
    users: 0,
    season: { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
    december: { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
  },
  {
    id: "east",
    name: "East",
    rsm: "Debjani Roy",
    hub: "Kolkata",
    users: 0,
    season: { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
    december: { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
  },
  {
    id: "north-2",
    name: "North 2",
    rsm: "Manoj Awasthi",
    hub: "Lucknow",
    users: 0,
    season: { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
    december: { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
  },
];

export interface MonthPoint {
  month: string;
  plan: number;
  actual: number | null;
}

const asmDirectory = [
  { id: "asm-1", name: "Rohan Mehta", territory: "Pune", region: "West", achievement: 104 },
  { id: "asm-2", name: "Anitha Reddy", territory: "Hyderabad", region: "South 1", achievement: 98 },
  {
    id: "asm-3",
    name: "Sandeep Malhotra",
    territory: "Delhi NCR",
    region: "North 1",
    achievement: 91,
  },
  { id: "asm-4", name: "Priyanka Sahu", territory: "Bhubaneswar", region: "East", achievement: 88 },
  { id: "asm-5", name: "Harpreet Gill", territory: "Ludhiana", region: "North 1", achievement: 81 },
  { id: "asm-6", name: "Vikram Shah", territory: "Andheri", region: "West", achievement: 72 },
  { id: "asm-7", name: "Meera Nair", territory: "Kochi", region: "South 2", achievement: 69 },
  { id: "asm-8", name: "Amit Tiwari", territory: "Lucknow", region: "North 2", achievement: 66 },
  { id: "asm-9", name: "Sourav Das", territory: "Kolkata", region: "East", achievement: 79 },
  { id: "asm-10", name: "Karthik Iyer", territory: "Chennai", region: "South 2", achievement: 77 },
  { id: "asm-11", name: "Naveen Rao", territory: "Vijayawada", region: "South 1", achievement: 74 },
  { id: "asm-12", name: "Neha Rathore", territory: "Jaipur", region: "North 2", achievement: 71 },
] as const;

export const ROLES = ["RSM", "ASM", "CSO / SE / CSE", "RSSM", "BDA"] as const;
export type Role = (typeof ROLES)[number];
export type FieldDesignation = "CSO" | "SE" | "CSE";
export type UserStatus = "Active" | "Pending" | "Inactive";

export const TRACKED_MONTH_KEYS = ["2026-09", "2026-10", "2026-11", "2026-12"] as const;
export type TrackedMonthKey = (typeof TRACKED_MONTH_KEYS)[number];

export interface TeamUser {
  id: string;
  name: string;
  empCode: string;
  role: Role;
  designation?: FieldDesignation;
  region: string;
  territory: string;
  asm: string;
  reportsTo: string;
  mobile: string;
  status: UserStatus;
  placed: number;
  target: number;
  seasonPlaced?: number;
  seasonTarget?: number;
  monthlyTargets: Record<string, number>;
  monthlyPlacements: Record<string, number>;
  stonesUnlocked?: number;
  scoops: number;
}

const firstNames = [
  "Pooja",
  "Imran",
  "Sneha",
  "Ravi",
  "Kiran",
  "Arjun",
  "Deepak",
  "Fatima",
  "Suresh",
  "Divya",
  "Nikhil",
  "Asha",
  "Rahul",
  "Tanvi",
  "Manish",
  "Shreya",
  "Yusuf",
  "Kavita",
  "Ajay",
  "Ritu",
  "Vikash",
  "Neha",
  "Pranav",
  "Megha",
];
const lastNames = [
  "Mishra",
  "Shaikh",
  "Patil",
  "Kumar",
  "Pillai",
  "Verma",
  "Joshi",
  "Khan",
  "Naidu",
  "Sharma",
  "Bose",
  "Gowda",
  "Chauhan",
  "Desai",
  "Yadav",
  "Saxena",
  "Fernandes",
  "Kulkarni",
  "Bhat",
  "Rao",
  "Sinha",
  "Bansal",
  "Chopra",
];
const designations: FieldDesignation[] = ["CSO", "SE", "CSE"];

function at<T>(list: readonly T[], index: number): T {
  return list[index % list.length] as T;
}

function uniqueName(index: number, used: Set<string>): string {
  for (let offset = 0; offset < firstNames.length * lastNames.length; offset += 1) {
    const f = firstNames[(index + offset) % firstNames.length]!;
    const l =
      lastNames[
        (Math.floor((index + offset) / firstNames.length) * 5 + index * 3 + offset) %
          lastNames.length
      ]!;
    const candidate = `${f} ${l}`;
    if (!used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
  }
  return `Member ${index + 1}`;
}

function sumMonthRecords(
  children: TeamUser[],
  key: string,
  field: "monthlyTargets" | "monthlyPlacements",
): number {
  return children.reduce((sum, child) => sum + (child[field][key] ?? 0), 0);
}

function buildUsers(): TeamUser[] {
  const usedNames = new Set<string>();
  const rsmUsers: TeamUser[] = initialRegions.map((region, i) => {
    usedNames.add(region.rsm);
    return {
      id: `u-rsm-${i}`,
      name: region.rsm,
      empCode: `KW${10020 + i * 11}`,
      role: "RSM",
      region: region.name,
      territory: region.hub,
      asm: "—",
      reportsTo: "—",
      mobile: `98••• ••${210 + i * 37}`,
      status: "Active",
      placed: 0,
      target: 0,
      seasonPlaced: 0,
      seasonTarget: 0,
      monthlyTargets: {},
      monthlyPlacements: {},
      stonesUnlocked: 3,
      scoops: 0,
    };
  });

  const asmUsers: TeamUser[] = asmDirectory.map((asm, i) => {
    usedNames.add(asm.name);
    const regionRsm = rsmUsers.find((r) => r.region === asm.region);
    return {
      id: `u-${asm.id}`,
      name: asm.name,
      empCode: `KW${10140 + i * 13}`,
      role: "ASM",
      region: asm.region,
      territory: asm.territory,
      asm: "—",
      reportsTo: regionRsm?.empCode ?? "—",
      mobile: `97••• ••${305 + i * 41}`,
      status: "Active",
      placed: 0,
      target: 0,
      seasonPlaced: 0,
      seasonTarget: 0,
      monthlyTargets: {},
      monthlyPlacements: {},
      stonesUnlocked: asm.achievement >= 90 ? 3 : 2,
      scoops: 0,
    };
  });

  const regionTargetFactors: Record<string, number> = {
    West: 1.04,
    "South 1": 0.94,
    "North 1": 0.88,
    "South 2": 0.82,
    East: 0.75,
    "North 2": 0.68,
  };

  const bdaAssignmentSlots = [0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2]; // 3, 4, 5 RSSMs per BDA
  const csoAssignmentSlots = [0, 1, 1]; // 1 BDA under CSO 0, 2 BDAs under CSO 1

  const fieldUsers: TeamUser[] = [];
  let seq = 0;

  asmUsers.forEach((asm, asmIdx) => {
    const regionFactor = regionTargetFactors[asm.region] ?? 0.85;
    const csoUsers: TeamUser[] = [];
    for (let c = 0; c < 2; c += 1) {
      const idx = seq++;
      const designation = at(designations, asmIdx * 2 + c);
      const user: TeamUser = {
        id: `u-f-${idx}`,
        name: uniqueName(idx, usedNames),
        empCode: `KW${10400 + idx * 17}`,
        role: "CSO / SE / CSE",
        designation,
        region: asm.region,
        territory: asm.territory,
        asm: asm.name,
        reportsTo: asm.empCode,
        mobile: `9${(idx * 3) % 10}••• ••${100 + ((idx * 131) % 900)}`,
        status: idx % 19 === 5 ? "Inactive" : idx % 17 === 3 ? "Pending" : "Active",
        placed: 0,
        target: 0,
        seasonPlaced: 0,
        seasonTarget: 0,
        monthlyTargets: {},
        monthlyPlacements: {},
        stonesUnlocked: 0,
        scoops: 0,
      };
      csoUsers.push(user);
      fieldUsers.push(user);
    }

    const bdaUsers: TeamUser[] = [];
    for (let b = 0; b < 3; b += 1) {
      const idx = seq++;
      const parentCso = csoUsers[csoAssignmentSlots[b] ?? 0]!;
      const user: TeamUser = {
        id: `u-f-${idx}`,
        name: uniqueName(idx, usedNames),
        empCode: `KW${10400 + idx * 17}`,
        role: "BDA",
        region: asm.region,
        territory: asm.territory,
        asm: asm.name,
        reportsTo: parentCso.empCode,
        mobile: `9${(idx * 3) % 10}••• ••${100 + ((idx * 131) % 900)}`,
        status: idx % 19 === 5 ? "Inactive" : idx % 17 === 3 ? "Pending" : "Active",
        placed: 0,
        target: 0,
        seasonPlaced: 0,
        seasonTarget: 0,
        monthlyTargets: {},
        monthlyPlacements: {},
        stonesUnlocked: 0,
        scoops: 0,
      };
      bdaUsers.push(user);
      fieldUsers.push(user);
    }

    const rssmUsers: TeamUser[] = [];
    for (let r = 0; r < 12; r += 1) {
      const idx = seq++;
      const parentBda = bdaUsers[bdaAssignmentSlots[r] ?? 0]!;
      const baseTarget = 22 + ((idx * 5 + r * 3) % 14); // 22..35 per month
      const variance = (((idx * 13 + r * 7) % 17) - 8) / 100; // -0.08..+0.08
      const perfBase = Math.max(0.52, Math.min(1.16, regionFactor + variance));

      const monthlyTargets: Record<string, number> = {
        "2026-09": Math.max(18, baseTarget - 4),
        "2026-10": Math.max(20, baseTarget - 2),
        "2026-11": baseTarget,
        "2026-12": baseTarget + 2,
      };
      const monthlyPlacements: Record<string, number> = {
        "2026-09": Math.round(monthlyTargets["2026-09"]! * Math.max(0.45, perfBase - 0.06)),
        "2026-10": Math.round(monthlyTargets["2026-10"]! * Math.max(0.5, perfBase - 0.02)),
        "2026-11": Math.round(monthlyTargets["2026-11"]! * (perfBase + 0.03)),
        "2026-12": Math.round(monthlyTargets["2026-12"]! * perfBase),
      };

      const decTarget = monthlyTargets["2026-12"]!;
      const decPlaced = monthlyPlacements["2026-12"]!;
      const seasonTarget = TRACKED_MONTH_KEYS.reduce((s, k) => s + (monthlyTargets[k] ?? 0), 0);
      const seasonPlaced = TRACKED_MONTH_KEYS.reduce((s, k) => s + (monthlyPlacements[k] ?? 0), 0);
      const stonesUnlocked =
        seasonPlaced >= 100 ? 3 : seasonPlaced >= 75 ? 2 : seasonPlaced >= 50 ? 1 : 0;

      const user: TeamUser = {
        id: `u-f-${idx}`,
        name: uniqueName(idx, usedNames),
        empCode: `KW${10400 + idx * 17}`,
        role: "RSSM",
        region: asm.region,
        territory: asm.territory,
        asm: asm.name,
        reportsTo: parentBda.empCode,
        mobile: `9${(idx * 3) % 10}••• ••${100 + ((idx * 131) % 900)}`,
        status: idx % 17 === 5 ? "Inactive" : idx % 13 === 3 ? "Pending" : "Active",
        placed: decPlaced,
        target: decTarget,
        seasonPlaced,
        seasonTarget,
        monthlyTargets,
        monthlyPlacements,
        stonesUnlocked,
        scoops: 0,
      };
      rssmUsers.push(user);
      fieldUsers.push(user);
    }

    // Roll up BDAs from their reporting RSSMs
    bdaUsers.forEach((bda) => {
      const subs = rssmUsers.filter((r) => r.reportsTo === bda.empCode);
      TRACKED_MONTH_KEYS.forEach((k) => {
        bda.monthlyTargets[k] = sumMonthRecords(subs, k, "monthlyTargets");
        bda.monthlyPlacements[k] = sumMonthRecords(subs, k, "monthlyPlacements");
      });
      bda.target = bda.monthlyTargets["2026-12"] ?? 0;
      bda.placed = bda.monthlyPlacements["2026-12"] ?? 0;
      bda.seasonTarget = TRACKED_MONTH_KEYS.reduce((s, k) => s + (bda.monthlyTargets[k] ?? 0), 0);
      bda.seasonPlaced = TRACKED_MONTH_KEYS.reduce(
        (s, k) => s + (bda.monthlyPlacements[k] ?? 0),
        0,
      );
      bda.stonesUnlocked =
        bda.seasonPlaced >= 150 ? 3 : bda.seasonPlaced >= 125 ? 2 : bda.seasonPlaced >= 100 ? 1 : 0;
      bda.scoops = 0;
    });

    // Roll up CSO/SE/CSE from their reporting BDAs (and any direct RSSMs)
    csoUsers.forEach((cso) => {
      const subs = [...bdaUsers, ...rssmUsers].filter((u) => u.reportsTo === cso.empCode);
      TRACKED_MONTH_KEYS.forEach((k) => {
        cso.monthlyTargets[k] = sumMonthRecords(subs, k, "monthlyTargets");
        cso.monthlyPlacements[k] = sumMonthRecords(subs, k, "monthlyPlacements");
      });
      cso.target = cso.monthlyTargets["2026-12"] ?? 0;
      cso.placed = cso.monthlyPlacements["2026-12"] ?? 0;
      cso.seasonTarget = TRACKED_MONTH_KEYS.reduce((s, k) => s + (cso.monthlyTargets[k] ?? 0), 0);
      cso.seasonPlaced = TRACKED_MONTH_KEYS.reduce(
        (s, k) => s + (cso.monthlyPlacements[k] ?? 0),
        0,
      );
      cso.stonesUnlocked =
        cso.seasonPlaced >= 300 ? 3 : cso.seasonPlaced >= 200 ? 2 : cso.seasonPlaced >= 150 ? 1 : 0;
      cso.scoops = 0;
    });

    // Roll up ASM from their CSOs
    TRACKED_MONTH_KEYS.forEach((k) => {
      asm.monthlyTargets[k] = sumMonthRecords(csoUsers, k, "monthlyTargets");
      asm.monthlyPlacements[k] = sumMonthRecords(csoUsers, k, "monthlyPlacements");
    });
    asm.target = asm.monthlyTargets["2026-12"] ?? 0;
    asm.placed = asm.monthlyPlacements["2026-12"] ?? 0;
    asm.seasonTarget = TRACKED_MONTH_KEYS.reduce((s, k) => s + (asm.monthlyTargets[k] ?? 0), 0);
    asm.seasonPlaced = TRACKED_MONTH_KEYS.reduce((s, k) => s + (asm.monthlyPlacements[k] ?? 0), 0);
  });

  // Roll up RSMs from ASMs in their region
  rsmUsers.forEach((rsm) => {
    const regionAsms = asmUsers.filter((a) => a.region === rsm.region);
    TRACKED_MONTH_KEYS.forEach((k) => {
      rsm.monthlyTargets[k] = sumMonthRecords(regionAsms, k, "monthlyTargets");
      rsm.monthlyPlacements[k] = sumMonthRecords(regionAsms, k, "monthlyPlacements");
    });
    rsm.target = rsm.monthlyTargets["2026-12"] ?? 0;
    rsm.placed = rsm.monthlyPlacements["2026-12"] ?? 0;
    rsm.seasonTarget = TRACKED_MONTH_KEYS.reduce((s, k) => s + (rsm.monthlyTargets[k] ?? 0), 0);
    rsm.seasonPlaced = TRACKED_MONTH_KEYS.reduce((s, k) => s + (rsm.monthlyPlacements[k] ?? 0), 0);
  });

  return [...rsmUsers, ...asmUsers, ...fieldUsers];
}

export const initialUsers: TeamUser[] = buildUsers();

export type UploadStatus = "Completed" | "Completed with errors" | "Failed";

export const UPLOAD_TYPES = ["Participants", "Monthly Targets", "Monthly Achievements"] as const;

export type UploadType = (typeof UPLOAD_TYPES)[number];

export const UPLOAD_TYPE_FIELDS: Record<UploadType, readonly string[]> = {
  Participants: ["Employee Code", "Name", "Mobile", "Role", "Region / Area", "Reporting Manager"],
  "Monthly Targets": ["RSSM Employee Code", "Monthly Target"],
  "Monthly Achievements": ["RSSM Employee Code", "Placement Count"],
};

export interface UploadValidationError {
  row: number;
  field: string;
  description: string;
  suggestion: string;
}

export interface UploadRecord {
  id: string;
  file: string;
  type: UploadType;
  monthKey: string;
  uploadedBy: string;
  date: string;
  fileSize: string;
  records: number;
  successfulRecords: number;
  users: number;
  errors: number;
  status: UploadStatus;
  validationErrors: UploadValidationError[];
}

export const sampleUploadErrors: UploadValidationError[] = [
  {
    row: 214,
    field: "RSSM Employee Code",
    description: "Employee code not found or not mapped as RSSM.",
    suggestion: "Upload only RSSM employee codes; BDA and CSO totals roll up automatically.",
  },
  {
    row: 1087,
    field: "Monthly Target",
    description: "Monthly Target must be a positive whole number.",
    suggestion: "Enter a valid non-negative integer for the RSSM monthly target.",
  },
  {
    row: 2931,
    field: "Placement Count",
    description: "Negative or non-numeric placement count.",
    suggestion: "Ensure Placement Count is a whole number >= 0.",
  },
  {
    row: 5402,
    field: "Mobile",
    description: "Invalid 10-digit mobile number format.",
    suggestion: "Provide a valid 10-digit Indian mobile number without spaces.",
  },
  {
    row: 9118,
    field: "Reporting Manager",
    description: "Reporting Manager does not match an active BDA/CSO/ASM record.",
    suggestion: "Verify Reporting Manager employee code or name in Participants.",
  },
];

export const initialUploads: UploadRecord[] = [
  {
    id: "up-111",
    file: "monthly_achievements_dec_2026.xlsx",
    type: "Monthly Achievements",
    monthKey: "2026-12",
    uploadedBy: "Ritika Bhatia",
    date: "Mon, 14 Dec, 16:15",
    fileSize: "2.1 MB",
    records: 3240,
    successfulRecords: 3236,
    users: 3236,
    errors: 4,
    status: "Completed with errors",
    validationErrors: sampleUploadErrors.slice(0, 4),
  },
  {
    id: "up-109",
    file: "participants_dec_refresh.csv",
    type: "Participants",
    monthKey: "2026-12",
    uploadedBy: "Ananya Kulkarni",
    date: "Wed, 9 Dec, 16:05",
    fileSize: "840 KB",
    records: 4812,
    successfulRecords: 4812,
    users: 4812,
    errors: 0,
    status: "Completed",
    validationErrors: [],
  },
  {
    id: "up-106",
    file: "monthly_targets_dec_2026.xlsx",
    type: "Monthly Targets",
    monthKey: "2026-12",
    uploadedBy: "Ritika Bhatia",
    date: "Tue, 1 Dec, 09:15",
    fileSize: "420 KB",
    records: 3240,
    successfulRecords: 3237,
    users: 3237,
    errors: 3,
    status: "Completed with errors",
    validationErrors: [sampleUploadErrors[0]!, sampleUploadErrors[1]!, sampleUploadErrors[4]!],
  },
  {
    id: "up-105",
    file: "monthly_achievements_nov_2026.csv",
    type: "Monthly Achievements",
    monthKey: "2026-11",
    uploadedBy: "Ananya Kulkarni",
    date: "Mon, 30 Nov, 18:05",
    fileSize: "2.3 MB",
    records: 3210,
    successfulRecords: 3210,
    users: 3210,
    errors: 0,
    status: "Completed",
    validationErrors: [],
  },
  {
    id: "up-102",
    file: "participants_nov_onboarding.csv",
    type: "Participants",
    monthKey: "2026-11",
    uploadedBy: "Ananya Kulkarni",
    date: "Thu, 19 Nov, 12:12",
    fileSize: "190 KB",
    records: 318,
    successfulRecords: 316,
    users: 318,
    errors: 2,
    status: "Completed with errors",
    validationErrors: [sampleUploadErrors[3]!, sampleUploadErrors[4]!],
  },
  {
    id: "up-101",
    file: "monthly_targets_nov_legacy.xls",
    type: "Monthly Targets",
    monthKey: "2026-11",
    uploadedBy: "HO Sales Excellence",
    date: "Mon, 16 Nov, 09:40",
    fileSize: "380 KB",
    records: 850,
    successfulRecords: 0,
    users: 0,
    errors: 850,
    status: "Failed",
    validationErrors: [
      {
        row: 1,
        field: "Header",
        description: "Required columns missing: RSSM Employee Code, Monthly Target.",
        suggestion: "Use the Monthly Targets template with RSSM Employee Code and Monthly Target.",
      },
      sampleUploadErrors[0]!,
    ],
  },
];

export interface MonthlyDataSummary {
  monthKey: string; // YYYY-MM
  target: number;
  placements: number;
  lastUpdated: string | null;
}

export const initialMonthlyData: Record<string, MonthlyDataSummary> = {
  "2026-09": { monthKey: "2026-09", target: 4800, placements: 4150, lastUpdated: "30 Sep 2026" },
  "2026-10": { monthKey: "2026-10", target: 5600, placements: 5020, lastUpdated: "31 Oct 2026" },
  "2026-11": { monthKey: "2026-11", target: 6400, placements: 6670, lastUpdated: "30 Nov 2026" },
  "2026-12": { monthKey: "2026-12", target: 7200, placements: 5640, lastUpdated: "14 Dec 2026" },
  "2027-01": { monthKey: "2027-01", target: 8400, placements: 0, lastUpdated: null },
  "2027-02": { monthKey: "2027-02", target: 9000, placements: 0, lastUpdated: null },
  "2027-03": { monthKey: "2027-03", target: 9600, placements: 0, lastUpdated: null },
  "2027-04": { monthKey: "2027-04", target: 10200, placements: 0, lastUpdated: null },
};

export const REWARD_CATEGORIES = [
  "Merchandise",
  "Vouchers",
  "Experiences",
  "Lifestyle",
  "Electronics",
] as const;
export type RewardCategory = (typeof REWARD_CATEGORIES)[number];
export type RewardStatus = "Active" | "Inactive";

export interface Reward {
  id: string;
  name: string;
  description: string;
  category: RewardCategory;
  scoops: number;
  stock: number;
  redeemed: number;
  status: RewardStatus;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

function makeRewardThumb(label: string, bg: string, fg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="16" fill="${bg}"/><text x="48" y="55" text-anchor="middle" font-family="system-ui,sans-serif" font-size="22" font-weight="700" fill="${fg}">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const initialRewards: Reward[] = [
  {
    id: "RW-101",
    name: "Amazon Pay Gift Voucher ₹500",
    description: "Instant digital gift voucher redeemable across Amazon India categories.",
    category: "Vouchers",
    scoops: 1000,
    stock: 4000,
    redeemed: 2710,
    status: "Active",
    imageUrl: makeRewardThumb("AZ", "#fef3c7", "#b45309"),
    createdAt: "2026-09-01",
    updatedAt: "2026-12-14",
  },
  {
    id: "RW-102",
    name: "Swiggy Food Voucher ₹250",
    description: "Single-use Swiggy meal voucher valid on food and Instamart orders.",
    category: "Vouchers",
    scoops: 500,
    stock: 5200,
    redeemed: 3140,
    status: "Active",
    imageUrl: makeRewardThumb("SW", "#ffedd5", "#c2410c"),
    createdAt: "2026-09-01",
    updatedAt: "2026-12-12",
  },
  {
    id: "RW-103",
    name: "Zomato Dining & Delivery ₹500",
    description: "Digital voucher code applicable on Zomato delivery and dining bills.",
    category: "Vouchers",
    scoops: 1000,
    stock: 3100,
    redeemed: 2260,
    status: "Active",
    imageUrl: makeRewardThumb("ZM", "#fee2e2", "#b91c1c"),
    createdAt: "2026-09-03",
    updatedAt: "2026-12-10",
  },
  {
    id: "RW-104",
    name: "Scoop Club Insulated Travel Tumbler",
    description: "500ml double-wall stainless steel tumbler with Kwality Wall's Scoop Club crest.",
    category: "Merchandise",
    scoops: 1200,
    stock: 420,
    redeemed: 385,
    status: "Active",
    imageUrl: makeRewardThumb("TM", "#fce7f3", "#be185d"),
    createdAt: "2026-09-10",
    updatedAt: "2026-12-08",
  },
  {
    id: "RW-105",
    name: "KWIL Champion Polo & Cap Kit",
    description: "Breathable cotton-pique team polo paired with an embroidered field cap.",
    category: "Merchandise",
    scoops: 1600,
    stock: 280,
    redeemed: 412,
    status: "Active",
    imageUrl: makeRewardThumb("KP", "#fee2e2", "#991b1b"),
    createdAt: "2026-09-12",
    updatedAt: "2026-12-05",
  },
  {
    id: "RW-106",
    name: "PVR INOX Movie Pass (2 Tickets)",
    description: "Two weekend-valid cinema e-vouchers redeemable at PVR INOX theatres.",
    category: "Experiences",
    scoops: 1400,
    stock: 1850,
    redeemed: 1340,
    status: "Active",
    imageUrl: makeRewardThumb("PV", "#ede9fe", "#6d28d9"),
    createdAt: "2026-09-15",
    updatedAt: "2026-12-11",
  },
  {
    id: "RW-107",
    name: "Family Resort Weekend Getaway Voucher",
    description: "2-night stay voucher for 2 adults & 2 kids at partner domestic resorts.",
    category: "Experiences",
    scoops: 18_000,
    stock: 18,
    redeemed: 24,
    status: "Active",
    imageUrl: makeRewardThumb("RG", "#dcfce7", "#15803d"),
    createdAt: "2026-10-01",
    updatedAt: "2026-12-02",
  },
  {
    id: "RW-108",
    name: "Bajaj 750W Mixer Grinder",
    description: "3-jar heavy-duty kitchen mixer grinder with 2-year manufacturer warranty.",
    category: "Lifestyle",
    scoops: 6400,
    stock: 140,
    redeemed: 96,
    status: "Active",
    imageUrl: makeRewardThumb("MG", "#e0f2fe", "#0369a1"),
    createdAt: "2026-10-05",
    updatedAt: "2026-12-09",
  },
  {
    id: "RW-109",
    name: "American Tourister 55cm Cabin Trolley",
    description: "Lightweight polycarbonate hard-shell cabin luggage with TSA lock.",
    category: "Lifestyle",
    scoops: 7600,
    stock: 65,
    redeemed: 84,
    status: "Active",
    imageUrl: makeRewardThumb("TR", "#dbeafe", "#1d4ed8"),
    createdAt: "2026-10-12",
    updatedAt: "2026-12-07",
  },
  {
    id: "RW-110",
    name: "Symphony 55L Desert Air Cooler",
    description: "High-air-delivery 55L home air cooler with honeycomb cooling pads.",
    category: "Lifestyle",
    scoops: 17_000,
    stock: 0,
    redeemed: 58,
    status: "Inactive",
    imageUrl: makeRewardThumb("AC", "#f1f5f9", "#475569"),
    createdAt: "2026-09-20",
    updatedAt: "2026-12-13",
  },
  {
    id: "RW-111",
    name: "boAt Rockerz Wireless Neckband",
    description: "Bluetooth 5.2 wireless earphones with 40-hour playback and fast charge.",
    category: "Electronics",
    scoops: 2400,
    stock: 310,
    redeemed: 495,
    status: "Active",
    imageUrl: makeRewardThumb("BT", "#fae8ff", "#a21caf"),
    createdAt: "2026-10-18",
    updatedAt: "2026-12-14",
  },
  {
    id: "RW-112",
    name: "Noise AMOLED Smartwatch",
    description: "1.43-inch AMOLED display smartwatch with Bluetooth calling and health tracking.",
    category: "Electronics",
    scoops: 4800,
    stock: 92,
    redeemed: 164,
    status: "Active",
    imageUrl: makeRewardThumb("SW", "#e0e7ff", "#4338ca"),
    createdAt: "2026-10-22",
    updatedAt: "2026-12-11",
  },
  {
    id: "RW-113",
    name: "Samsung 32-inch Smart HD LED TV",
    description: "32-inch HD Ready Smart LED TV with built-in Wi-Fi and OTT apps.",
    category: "Electronics",
    scoops: 29_000,
    stock: 24,
    redeemed: 31,
    status: "Active",
    imageUrl: makeRewardThumb("TV", "#cffafe", "#0e7490"),
    createdAt: "2026-11-01",
    updatedAt: "2026-12-06",
  },
  {
    id: "RW-114",
    name: "Diwali Festive Dry Fruit Hamper",
    description: "Seasonal festive assortment box — archived after Diwali campaign.",
    category: "Merchandise",
    scoops: 1800,
    stock: 0,
    redeemed: 610,
    status: "Inactive",
    imageUrl: makeRewardThumb("DF", "#f1f5f9", "#475569"),
    createdAt: "2026-09-25",
    updatedAt: "2026-11-18",
  },
];

export const RULE_TYPES = ["Scoop Stone", "Full-Set Stone Bonus", "Pending Confirmation"] as const;

export type RuleType = (typeof RULE_TYPES)[number];
export type RuleStatus = "Active" | "Inactive" | "Pending Confirmation";

export interface ScoopRule {
  id: string;
  name: string;
  description: string;
  ruleType: RuleType;
  scoops: number;
  rateLabel: string;
  roles: Role[];
  condition: string;
  priority: number;
  effectiveStart: string;
  effectiveEnd: string | null;
  status: RuleStatus;
  createdAt: string;
  updatedAt: string;
}

export const initialRules: ScoopRule[] = [
  // Scoop Stones — RSSM (500 per stone; 5,000 full-set bonus)
  {
    id: "SR-112",
    name: "RSSM Stone — Topaz",
    description: "Individual Scoop Stone reward for RSSM.",
    ruleType: "Scoop Stone",
    scoops: 500,
    rateLabel: "500 Scoops",
    roles: ["RSSM"],
    condition: "50 placements",
    priority: 1,
    effectiveStart: "2026-09-01",
    effectiveEnd: "2027-03-31",
    status: "Active",
    createdAt: "2026-09-01",
    updatedAt: "2026-12-01",
  },
  {
    id: "SR-113",
    name: "RSSM Stone — Emerald",
    description: "Individual Scoop Stone reward for RSSM.",
    ruleType: "Scoop Stone",
    scoops: 500,
    rateLabel: "500 Scoops",
    roles: ["RSSM"],
    condition: "75 placements",
    priority: 2,
    effectiveStart: "2026-09-01",
    effectiveEnd: "2027-03-31",
    status: "Active",
    createdAt: "2026-09-01",
    updatedAt: "2026-12-01",
  },
  {
    id: "SR-114",
    name: "RSSM Stone — Sapphire",
    description: "Individual Scoop Stone reward for RSSM.",
    ruleType: "Scoop Stone",
    scoops: 500,
    rateLabel: "500 Scoops",
    roles: ["RSSM"],
    condition: "100 placements",
    priority: 3,
    effectiveStart: "2026-09-01",
    effectiveEnd: "2027-03-31",
    status: "Active",
    createdAt: "2026-09-01",
    updatedAt: "2026-12-01",
  },
  {
    id: "SR-118",
    name: "RSSM Full-Set Stone Bonus",
    description:
      "Additional bonus for completing all Scoop Stones (separate from individual stone rewards).",
    ruleType: "Full-Set Stone Bonus",
    scoops: 5000,
    rateLabel: "5,000 additional Scoops",
    roles: ["RSSM"],
    condition: "All RSSM Scoop Stones completed",
    priority: 1,
    effectiveStart: "2026-09-01",
    effectiveEnd: "2027-03-31",
    status: "Active",
    createdAt: "2026-09-01",
    updatedAt: "2026-12-01",
  },

  // Scoop Stones — BDA (1,000 per stone; 7,500 full-set bonus)
  {
    id: "SR-119",
    name: "BDA Stone — Topaz",
    description: "Individual Scoop Stone reward for BDA.",
    ruleType: "Scoop Stone",
    scoops: 1000,
    rateLabel: "1,000 Scoops",
    roles: ["BDA"],
    condition: "100 placements",
    priority: 1,
    effectiveStart: "2026-09-01",
    effectiveEnd: "2027-03-31",
    status: "Active",
    createdAt: "2026-09-01",
    updatedAt: "2026-12-01",
  },
  {
    id: "SR-120",
    name: "BDA Stone — Emerald",
    description: "Individual Scoop Stone reward for BDA.",
    ruleType: "Scoop Stone",
    scoops: 1000,
    rateLabel: "1,000 Scoops",
    roles: ["BDA"],
    condition: "125 placements",
    priority: 2,
    effectiveStart: "2026-09-01",
    effectiveEnd: "2027-03-31",
    status: "Active",
    createdAt: "2026-09-01",
    updatedAt: "2026-12-01",
  },
  {
    id: "SR-121",
    name: "BDA Stone — Sapphire",
    description: "Individual Scoop Stone reward for BDA.",
    ruleType: "Scoop Stone",
    scoops: 1000,
    rateLabel: "1,000 Scoops",
    roles: ["BDA"],
    condition: "150 placements",
    priority: 3,
    effectiveStart: "2026-09-01",
    effectiveEnd: "2027-03-31",
    status: "Active",
    createdAt: "2026-09-01",
    updatedAt: "2026-12-01",
  },
  {
    id: "SR-125",
    name: "BDA Full-Set Stone Bonus",
    description:
      "Additional bonus for completing all Scoop Stones (separate from individual stone rewards).",
    ruleType: "Full-Set Stone Bonus",
    scoops: 7500,
    rateLabel: "7,500 additional Scoops",
    roles: ["BDA"],
    condition: "All BDA Scoop Stones completed",
    priority: 1,
    effectiveStart: "2026-09-01",
    effectiveEnd: "2027-03-31",
    status: "Active",
    createdAt: "2026-09-01",
    updatedAt: "2026-12-01",
  },

  // 5C. Scoop Stones — CSO/CSE (1,500 per stone; 10,000 full-set bonus)
  {
    id: "SR-126",
    name: "CSO/CSE Stone — Topaz",
    description: "Individual Scoop Stone reward for CSO/CSE.",
    ruleType: "Scoop Stone",
    scoops: 1500,
    rateLabel: "1,500 Scoops",
    roles: ["CSO / SE / CSE"],
    condition: "150 placements",
    priority: 1,
    effectiveStart: "2026-09-01",
    effectiveEnd: "2027-03-31",
    status: "Active",
    createdAt: "2026-09-01",
    updatedAt: "2026-12-01",
  },
  {
    id: "SR-127",
    name: "CSO/CSE Stone — Emerald",
    description: "Individual Scoop Stone reward for CSO/CSE.",
    ruleType: "Scoop Stone",
    scoops: 1500,
    rateLabel: "1,500 Scoops",
    roles: ["CSO / SE / CSE"],
    condition: "200 placements",
    priority: 2,
    effectiveStart: "2026-09-01",
    effectiveEnd: "2027-03-31",
    status: "Active",
    createdAt: "2026-09-01",
    updatedAt: "2026-12-01",
  },
  {
    id: "SR-128",
    name: "CSO/CSE Stone — Sapphire",
    description: "Individual Scoop Stone reward for CSO/CSE.",
    ruleType: "Scoop Stone",
    scoops: 1500,
    rateLabel: "1,500 Scoops",
    roles: ["CSO / SE / CSE"],
    condition: "300 placements",
    priority: 3,
    effectiveStart: "2026-09-01",
    effectiveEnd: "2027-03-31",
    status: "Active",
    createdAt: "2026-09-01",
    updatedAt: "2026-12-01",
  },
  {
    id: "SR-132",
    name: "CSO/CSE Full-Set Stone Bonus",
    description:
      "Additional bonus for completing all Scoop Stones (separate from individual stone rewards).",
    ruleType: "Full-Set Stone Bonus",
    scoops: 10_000,
    rateLabel: "10,000 additional Scoops",
    roles: ["CSO / SE / CSE"],
    condition: "All CSO/CSE Scoop Stones completed",
    priority: 1,
    effectiveStart: "2026-09-01",
    effectiveEnd: "2027-03-31",
    status: "Active",
    createdAt: "2026-09-01",
    updatedAt: "2026-12-01",
  },
];

export type RatioLevel = "RSSM" | "BDA" | "CSO / SE / CSE";

export interface AchievementRatio {
  level: RatioLevel;
  placementsPerScoop: number;
  pendingPlacementsPerScoop: number | null;
  appliesFrom: string | null;
  updatedAt: string;
}

export const initialAchievementRatios: AchievementRatio[] = [
  {
    level: "RSSM",
    placementsPerScoop: 1,
    pendingPlacementsPerScoop: null,
    appliesFrom: null,
    updatedAt: "2026-09-01",
  },
  {
    level: "BDA",
    placementsPerScoop: 3,
    pendingPlacementsPerScoop: null,
    appliesFrom: null,
    updatedAt: "2026-09-01",
  },
  {
    level: "CSO / SE / CSE",
    placementsPerScoop: 3,
    pendingPlacementsPerScoop: null,
    appliesFrom: null,
    updatedAt: "2026-09-01",
  },
];

export const STONE_LEVELS = ["RSSM", "BDA", "CSO / SE / CSE"] as const;
export type StoneLevel = (typeof STONE_LEVELS)[number];

export interface StoneMilestone {
  id: string;
  level: StoneLevel;
  stoneName: string;
  placementThreshold: number;
  scoopsReward: number | null; // null = Pending Confirmation
  updatedAt: string;
}

export const initialStoneMilestones: StoneMilestone[] = [
  {
    id: "STM-101",
    level: "RSSM",
    stoneName: "Topaz",
    placementThreshold: 50,
    scoopsReward: 500,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-102",
    level: "RSSM",
    stoneName: "Emerald",
    placementThreshold: 75,
    scoopsReward: 500,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-103",
    level: "RSSM",
    stoneName: "Sapphire",
    placementThreshold: 100,
    scoopsReward: 500,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-201",
    level: "BDA",
    stoneName: "Topaz",
    placementThreshold: 100,
    scoopsReward: 1000,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-202",
    level: "BDA",
    stoneName: "Emerald",
    placementThreshold: 125,
    scoopsReward: 1000,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-203",
    level: "BDA",
    stoneName: "Sapphire",
    placementThreshold: 150,
    scoopsReward: 1000,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-301",
    level: "CSO / SE / CSE",
    stoneName: "Topaz",
    placementThreshold: 150,
    scoopsReward: 1500,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-302",
    level: "CSO / SE / CSE",
    stoneName: "Emerald",
    placementThreshold: 200,
    scoopsReward: 1500,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-303",
    level: "CSO / SE / CSE",
    stoneName: "Sapphire",
    placementThreshold: 300,
    scoopsReward: 1500,
    updatedAt: "2026-12-01",
  },
];

export interface FullSetBonus {
  id: string;
  levelLabel: string;
  scoops: number;
  condition: string;
  status: "Pending Confirmation";
}

export const initialFullSetBonuses: FullSetBonus[] = [
  {
    id: "FSB-01",
    levelLabel: "RSSM",
    scoops: 5000,
    condition: "All RSSM Scoop Stones completed",
    status: "Pending Confirmation",
  },
  {
    id: "FSB-02",
    levelLabel: "BDA",
    scoops: 7500,
    condition: "All BDA Scoop Stones completed",
    status: "Pending Confirmation",
  },
  {
    id: "FSB-03",
    levelLabel: "CSO / SE / CSE",
    scoops: 10000,
    condition: "All CSO / SE / CSE Scoop Stones completed",
    status: "Pending Confirmation",
  },
];

export interface SeasonConfig {
  id: string;
  name: string;
  months: string[]; // YYYY-MM
  status: "Active" | "Paused" | "Closed";
  createdAt: string;
}

export const initialSeasons: SeasonConfig[] = [
  {
    id: "SEA-01",
    name: "Season 1: January to April 2027",
    months: ["2027-01", "2027-02", "2027-03", "2027-04"],
    status: "Active",
    createdAt: "2026-12-01",
  },
];

export const BROADCAST_CATEGORIES = [
  "Game Day Alerts",
  "New Contests",
  "Campaign Drives",
  "Popular Drops",
  "Scoop Stone Unlocked",
  "Leaderboard / Rank Updates",
  "Target Achievement Reminders",
  "Voucher Expiry Reminders",
] as const;

export type BroadcastCategory = (typeof BROADCAST_CATEGORIES)[number];

export const BROADCAST_AUDIENCES = [
  "All Employees",
  "RSSM",
  "BDA",
  "CSO / SE / CSE",
  "Select Region",
] as const;

export type BroadcastAudience = (typeof BROADCAST_AUDIENCES)[number];

export const BROADCAST_CHANNELS = ["PWA Push", "SMS"] as const;
export type BroadcastChannel = (typeof BROADCAST_CHANNELS)[number];

export type BroadcastStatus = "Draft" | "Scheduled" | "Published" | "Cancelled";

export interface Broadcast {
  id: string;
  title: string;
  message: string;
  bannerUrl: string;
  category: BroadcastCategory;
  audience: BroadcastAudience;
  audienceRegion: string | null;
  channels: BroadcastChannel[];
  status: BroadcastStatus;
  createdBy: string;
  createdDate: string;
  scheduledDate: string | null;
  reach: number;
  delivered: number;
  opened: number;
}

export const initialBroadcasts: Broadcast[] = [
  {
    id: "BR-211",
    title: "New rewards added to the catalogue",
    message:
      "New lifestyle, electronics, and voucher options are now available in the Scoop Club Rewards Catalogue. Browse and redeem your Scoops.",
    bannerUrl: "",
    category: "Popular Drops",
    audience: "All Employees",
    audienceRegion: null,
    channels: ["PWA Push", "SMS"],
    status: "Published",
    createdBy: "HO Sales Excellence",
    createdDate: "2026-12-15",
    scheduledDate: "2026-12-15 10:45",
    reach: 4812,
    delivered: 4720,
    opened: 3910,
  },
  {
    id: "BR-210",
    title: "Season starts 1 January",
    message:
      "Get ready for the new cycle! Season starts 1 January across all six regions. Review your updated targets and track your placements.",
    bannerUrl: "",
    category: "Campaign Drives",
    audience: "All Employees",
    audienceRegion: null,
    channels: ["PWA Push", "SMS"],
    status: "Scheduled",
    createdBy: "HO Sales Excellence",
    createdDate: "2026-12-15",
    scheduledDate: "2026-12-18 10:45",
    reach: 4812,
    delivered: 0,
    opened: 0,
  },
  {
    id: "BR-209",
    title: "December Sprint Contest: Top Territory Push",
    message:
      "Our December territory sprint contest is live. Track daily placement momentum and compete for top recognition in your region.",
    bannerUrl: "",
    category: "New Contests",
    audience: "CSO / SE / CSE",
    audienceRegion: null,
    channels: ["PWA Push"],
    status: "Published",
    createdBy: "Ritika Bhatia",
    createdDate: "2026-12-14",
    scheduledDate: "2026-12-14 09:30",
    reach: 2410,
    delivered: 2365,
    opened: 1840,
  },
  {
    id: "BR-208",
    title: "East Region: Placement Target Reminder",
    message:
      "East region teams are encouraged to log verified placements and review their territory progress ahead of month-end.",
    bannerUrl: "",
    category: "Target Achievement Reminders",
    audience: "Select Region",
    audienceRegion: "East",
    channels: ["PWA Push", "SMS"],
    status: "Published",
    createdBy: "HO Sales Excellence",
    createdDate: "2026-12-13",
    scheduledDate: "2026-12-13 11:00",
    reach: 812,
    delivered: 794,
    opened: 642,
  },
  {
    id: "BR-207",
    title: "Popular Drops: Electronics & Kitchen Essentials",
    message:
      "Wireless neckbands, smartwatches, and mixer grinders are trending in the Rewards Catalogue this week.",
    bannerUrl: "",
    category: "Popular Drops",
    audience: "All Employees",
    audienceRegion: null,
    channels: ["PWA Push"],
    status: "Published",
    createdBy: "Ananya Kulkarni",
    createdDate: "2026-12-11",
    scheduledDate: "2026-12-11 14:00",
    reach: 4806,
    delivered: 4712,
    opened: 3290,
  },
  {
    id: "BR-206",
    title: "Sapphire & Ruby Scoop Stones Unlocked",
    message:
      "Congratulations to members who unlocked Sapphire and Ruby Scoop Stones this cycle! Check your stone progress toward the full-set bonus.",
    bannerUrl: "",
    category: "Scoop Stone Unlocked",
    audience: "RSSM",
    audienceRegion: null,
    channels: ["PWA Push"],
    status: "Published",
    createdBy: "Ritika Bhatia",
    createdDate: "2026-12-10",
    scheduledDate: "2026-12-10 12:15",
    reach: 1320,
    delivered: 1290,
    opened: 1085,
  },
  {
    id: "BR-205",
    title: "Week 2 Leaderboard & Rank Movement Update",
    message:
      "West and South 1 lead this week's regional rankings. Open the leaderboard tab to see your updated territory rank.",
    bannerUrl: "",
    category: "Leaderboard / Rank Updates",
    audience: "CSO / SE / CSE",
    audienceRegion: null,
    channels: ["PWA Push"],
    status: "Published",
    createdBy: "HO Sales Excellence",
    createdDate: "2026-12-08",
    scheduledDate: "2026-12-08 09:00",
    reach: 980,
    delivered: 960,
    opened: 788,
  },
  {
    id: "BR-204",
    title: "Mid-Month Placement Target Check-In",
    message:
      "Review your December placement target progress in Scoop Club and close remaining gaps before the final week.",
    bannerUrl: "",
    category: "Target Achievement Reminders",
    audience: "BDA",
    audienceRegion: null,
    channels: ["PWA Push", "SMS"],
    status: "Scheduled",
    createdBy: "Ananya Kulkarni",
    createdDate: "2026-12-14",
    scheduledDate: "2026-12-20 09:00",
    reach: 840,
    delivered: 0,
    opened: 0,
  },
  {
    id: "BR-203",
    title: "Campaign Drive: Placement Milestone Focus",
    message:
      "Stay on track for Topaz, Emerald, and Sapphire Scoop Stones by logging verified outlet placements across your territory.",
    bannerUrl: "",
    category: "Campaign Drives",
    audience: "RSSM",
    audienceRegion: null,
    channels: ["PWA Push"],
    status: "Draft",
    createdBy: "HO Sales Excellence",
    createdDate: "2026-12-15",
    scheduledDate: null,
    reach: 1320,
    delivered: 0,
    opened: 0,
  },
  {
    id: "BR-202",
    title: "Reminder: Claimed Vouchers Expiring This Month",
    message:
      "Check your redeemed vouchers tab to ensure any expiring partner vouchers are used before their validity date.",
    bannerUrl: "",
    category: "Voucher Expiry Reminders",
    audience: "All Employees",
    audienceRegion: null,
    channels: ["PWA Push"],
    status: "Draft",
    createdBy: "Ritika Bhatia",
    createdDate: "2026-12-12",
    scheduledDate: null,
    reach: 4812,
    delivered: 0,
    opened: 0,
  },
  {
    id: "BR-201",
    title: "Cancelled: November Maintenance Window Notice",
    message: "Scheduled app maintenance notice cancelled after zero-downtime deployment completed.",
    bannerUrl: "",
    category: "Campaign Drives",
    audience: "All Employees",
    audienceRegion: null,
    channels: ["PWA Push"],
    status: "Cancelled",
    createdBy: "HO Sales Excellence",
    createdDate: "2026-11-28",
    scheduledDate: "2026-11-29 22:00",
    reach: 4790,
    delivered: 0,
    opened: 0,
  },
];

export interface StonePerformanceRow {
  id: string;
  role: "RSSM" | "BDA" | "CSO / SE / CSE";
  stoneName: "Topaz" | "Emerald" | "Sapphire" | "Ruby" | "Amethyst" | "Diamond";
  employeesUnlocked: number;
  fullSetCompletions: number;
  additionalFullSetScoopsAwarded: number;
}

export const LEDGER_TYPES = [
  "Placement credit",
  "Scoop Stone",
  "Game",
  "Redemption",
  "TDS",
  "Manual adjustment",
] as const;

export type LedgerType = (typeof LEDGER_TYPES)[number];
export type LedgerStatus = "Completed" | "Pending" | "Reversed";

export interface LedgerEntry {
  id: string;
  date: string;
  userId: string;
  user: string;
  empCode: string;
  role: Role;
  region: string;
  type: LedgerType;
  description: string;
  reference: string;
  scoops: number;
  status: LedgerStatus;
}

export interface ScoopAuditEntry {
  id: string;
  userId: string;
  employeeName: string;
  empCode: string;
  direction: "Credit" | "Debit";
  scoops: number;
  reason: string;
  reference: string;
  performedBy: string;
  dateTime: string;
}

function fieldUser(index: number): TeamUser {
  return initialUsers.find((u) => u.id === `u-f-${index}`) ?? initialUsers[0]!;
}

const sampleLedgerEntries: LedgerEntry[] = [
  {
    id: "TXN-9018",
    date: "2026-12-15",
    userId: fieldUser(0).id,
    user: fieldUser(0).name,
    empCode: fieldUser(0).empCode,
    role: fieldUser(0).role,
    region: fieldUser(0).region,
    type: "Placement credit",
    description: "150 verified placements credited",
    reference: "PLC-DEC-150",
    scoops: 500,
    status: "Completed",
  },
  {
    id: "TXN-9017",
    date: "2026-12-15",
    userId: fieldUser(1).id,
    user: fieldUser(1).name,
    empCode: fieldUser(1).empCode,
    role: fieldUser(1).role,
    region: fieldUser(1).region,
    type: "Redemption",
    description: "Amazon Pay gift card ₹2,000",
    reference: "RDM-4412",
    scoops: -2000,
    status: "Completed",
  },
  {
    id: "TXN-9017-TDS",
    date: "2026-12-15",
    userId: fieldUser(1).id,
    user: fieldUser(1).name,
    empCode: fieldUser(1).empCode,
    role: fieldUser(1).role,
    region: fieldUser(1).region,
    type: "TDS",
    description: "10% TDS deduction on RDM-4412",
    reference: "TDS-4412",
    scoops: -200,
    status: "Completed",
  },
  {
    id: "TXN-9016",
    date: "2026-12-14",
    userId: fieldUser(2).id,
    user: fieldUser(2).name,
    empCode: fieldUser(2).empCode,
    role: fieldUser(2).role,
    region: fieldUser(2).region,
    type: "Game",
    description: "Spin the Wheel · 50 Scoops prize",
    reference: "GME-101",
    scoops: 50,
    status: "Completed",
  },
  {
    id: "TXN-9015",
    date: fieldUser(3).id ? "2026-12-14" : "2026-12-14",
    userId: fieldUser(3).id,
    user: fieldUser(3).name,
    empCode: fieldUser(3).empCode,
    role: fieldUser(3).role,
    region: fieldUser(3).region,
    type: "Scoop Stone",
    description: "Emerald Stone unlocked (75 placements)",
    reference: "STN-309",
    scoops: 500,
    status: "Completed",
  },
  {
    id: "TXN-9014",
    date: "2026-12-14",
    userId: fieldUser(4).id,
    user: fieldUser(4).name,
    empCode: fieldUser(4).empCode,
    role: fieldUser(4).role,
    region: fieldUser(4).region,
    type: "Redemption",
    description: "Swiggy voucher ₹500 × 2",
    reference: "RDM-4398",
    scoops: -1000,
    status: "Completed",
  },
  {
    id: "TXN-9014-TDS",
    date: "2026-12-14",
    userId: fieldUser(4).id,
    user: fieldUser(4).name,
    empCode: fieldUser(4).empCode,
    role: fieldUser(4).role,
    region: fieldUser(4).region,
    type: "TDS",
    description: "10% TDS deduction on RDM-4398",
    reference: "TDS-4398",
    scoops: -100,
    status: "Completed",
  },
  {
    id: "TXN-9013",
    date: "2026-12-14",
    userId: fieldUser(5).id,
    user: fieldUser(5).name,
    empCode: fieldUser(5).empCode,
    role: fieldUser(5).role,
    region: fieldUser(5).region,
    type: "Manual adjustment",
    description: "Duplicate placement entry reversed",
    reference: "ADJ-204",
    scoops: -1000,
    status: "Completed",
  },
  {
    id: "TXN-9012",
    date: "2026-12-13",
    userId: fieldUser(6).id,
    user: fieldUser(6).name,
    empCode: fieldUser(6).empCode,
    role: fieldUser(6).role,
    region: fieldUser(6).region,
    type: "Game",
    description: "Scratch Card · 25 Scoops prize",
    reference: "GME-102",
    scoops: 25,
    status: "Completed",
  },
  {
    id: "TXN-9011",
    date: "2026-12-13",
    userId: fieldUser(7).id,
    user: fieldUser(7).name,
    empCode: fieldUser(7).empCode,
    role: fieldUser(7).role,
    region: fieldUser(7).region,
    type: "Redemption",
    description: "Mixer grinder 750W",
    reference: "RDM-4361",
    scoops: -3200,
    status: "Pending",
  },
  {
    id: "TXN-9011-TDS",
    date: "2026-12-13",
    userId: fieldUser(7).id,
    user: fieldUser(7).name,
    empCode: fieldUser(7).empCode,
    role: fieldUser(7).role,
    region: fieldUser(7).region,
    type: "TDS",
    description: "10% TDS deduction on RDM-4361",
    reference: "TDS-4361",
    scoops: -320,
    status: "Pending",
  },
  {
    id: "TXN-9007",
    date: "2026-12-11",
    userId: fieldUser(11).id,
    user: fieldUser(11).name,
    empCode: fieldUser(11).empCode,
    role: fieldUser(11).role,
    region: fieldUser(11).region,
    type: "Manual adjustment",
    description: "Goodwill credit approved by HO",
    reference: "ADJ-203",
    scoops: 500,
    status: "Completed",
  },
  {
    id: "TXN-9006",
    date: "2026-12-10",
    userId: fieldUser(12).id,
    user: fieldUser(12).name,
    empCode: fieldUser(12).empCode,
    role: fieldUser(12).role,
    region: fieldUser(12).region,
    type: "Scoop Stone",
    description: "Sapphire Stone unlocked (100 placements)",
    reference: "STN-294",
    scoops: 500,
    status: "Completed",
  },
  {
    id: "TXN-9004",
    date: "2026-12-09",
    userId: fieldUser(0).id,
    user: fieldUser(0).name,
    empCode: fieldUser(0).empCode,
    role: fieldUser(0).role,
    region: fieldUser(0).region,
    type: "Placement credit",
    description: "12 verified outlet placements",
    reference: "PLC-7710",
    scoops: 1200,
    status: "Completed",
  },
  {
    id: "TXN-9003",
    date: "2026-12-08",
    userId: fieldUser(14).id,
    user: fieldUser(14).name,
    empCode: fieldUser(14).empCode,
    role: fieldUser(14).role,
    region: fieldUser(14).region,
    type: "Manual adjustment",
    description: "Territory handover reconciliation",
    reference: "ADJ-202",
    scoops: 1500,
    status: "Completed",
  },
  {
    id: "TXN-9002",
    date: "2026-12-07",
    userId: fieldUser(15).id,
    user: fieldUser(15).name,
    empCode: fieldUser(15).empCode,
    role: fieldUser(15).role,
    region: fieldUser(15).region,
    type: "Placement credit",
    description: "8 verified outlet placements",
    reference: "PLC-7642",
    scoops: 800,
    status: "Reversed",
  },
  {
    id: "TXN-9001",
    date: "2026-12-06",
    userId: fieldUser(16).id,
    user: fieldUser(16).name,
    empCode: fieldUser(16).empCode,
    role: fieldUser(16).role,
    region: fieldUser(16).region,
    type: "Manual adjustment",
    description: "Incorrect placement upload reversal",
    reference: "ADJ-201",
    scoops: -800,
    status: "Completed",
  },
];

function buildInitialLedger(): LedgerEntry[] {
  const entries: LedgerEntry[] = [...sampleLedgerEntries];
  const sampleNetByUser = new Map<string, number>();
  for (const e of sampleLedgerEntries) {
    if (e.status !== "Completed") continue;
    sampleNetByUser.set(e.userId, (sampleNetByUser.get(e.userId) ?? 0) + e.scoops);
  }
  const fieldUsers = initialUsers.filter(
    (u) => u.role === "RSSM" || u.role === "BDA" || u.role === "CSO / SE / CSE",
  );
  fieldUsers.forEach((u, idx) => {
    const ratio = u.role === "RSSM" ? 1 : 3;
    const stoneBonusPerStone = u.role === "RSSM" ? 500 : u.role === "BDA" ? 1000 : 1500;
    const stones = u.stonesUnlocked ?? 0;
    const stoneScoops = stones * stoneBonusPerStone;
    const gameScoops = idx % 3 === 0 ? 50 : idx % 3 === 1 ? 25 : 100;

    const add = (
      suffix: string,
      date: string,
      type: LedgerType,
      description: string,
      reference: string,
      scoops: number,
    ) => {
      if (scoops === 0) return;
      entries.push({
        id: `TXN-BL-${idx + 1}-${suffix}`,
        date,
        userId: u.id,
        user: u.name,
        empCode: u.empCode,
        role: u.role,
        region: u.region,
        type,
        description,
        reference,
        scoops,
        status: "Completed",
      });
    };

    // Placement credits per month = monthlyPlacements * levelRatio
    const sepScoops = (u.monthlyPlacements["2026-09"] ?? 0) * ratio;
    const octScoops = (u.monthlyPlacements["2026-10"] ?? 0) * ratio;
    const novScoops = (u.monthlyPlacements["2026-11"] ?? 0) * ratio;
    const decScoops = (u.monthlyPlacements["2026-12"] ?? 0) * ratio;
    const placementScoops = sepScoops + octScoops + novScoops + decScoops;

    add(
      "SEP-E",
      "2026-09-26",
      "Placement credit",
      `September verified placements (×${ratio})`,
      `PLC-SEP-${u.empCode}`,
      sepScoops,
    );
    add(
      "OCT-E",
      "2026-10-26",
      "Placement credit",
      `October verified placements (×${ratio})`,
      `PLC-OCT-${u.empCode}`,
      octScoops,
    );
    add(
      "NOV-E",
      "2026-11-26",
      "Placement credit",
      `November verified placements (×${ratio})`,
      `PLC-NOV-${u.empCode}`,
      novScoops,
    );
    add(
      "DEC-E",
      "2026-12-05",
      "Placement credit",
      `December verified placements (×${ratio})`,
      `PLC-DEC-${u.empCode}`,
      decScoops,
    );

    if (stoneScoops > 0) {
      add(
        "STN",
        "2026-12-10",
        "Scoop Stone",
        `${stones} Scoop Stone${stones > 1 ? "s" : ""} unlocked`,
        `STN-${u.empCode}`,
        stoneScoops,
      );
    }

    if (gameScoops > 0) {
      add(
        "GME",
        "2026-12-12",
        "Game",
        `Game Day prize · ${gameScoops} Scoops`,
        `GME-${u.empCode}`,
        gameScoops,
      );
    }

    const totalEarned = placementScoops + stoneScoops + gameScoops;
    const sampleNet = sampleNetByUser.get(u.id) ?? 0;
    const maxSafeRedeem = Math.max(0, totalEarned + sampleNet - 150);
    const targetRedeem = Math.min(
      maxSafeRedeem,
      Math.round((totalEarned * (0.25 + (idx % 4) * 0.05)) / 50) * 50,
    );

    const sepRed = Math.round(targetRedeem * 0.2);
    const octRed = Math.round(targetRedeem * 0.25);
    const novRed = Math.round(targetRedeem * 0.25);
    const decRed = Math.max(0, targetRedeem - sepRed - octRed - novRed);

    add(
      "SEP-R",
      "2026-09-28",
      "Redemption",
      "September reward redemption",
      `RDM-SEP-${u.empCode}`,
      -sepRed,
    );
    add(
      "OCT-R",
      "2026-10-28",
      "Redemption",
      "October reward redemption",
      `RDM-OCT-${u.empCode}`,
      -octRed,
    );
    add(
      "NOV-R",
      "2026-11-28",
      "Redemption",
      "November reward redemption",
      `RDM-NOV-${u.empCode}`,
      -novRed,
    );
    add(
      "DEC-R",
      "2026-12-08",
      "Redemption",
      "December reward redemption",
      `RDM-DEC-${u.empCode}`,
      -decRed,
    );
  });
  return entries;
}

export const initialLedger: LedgerEntry[] = buildInitialLedger();

// Synchronize initialUsers.scoops with initialLedger net completed balances
{
  const netByUser = new Map<string, number>();
  for (const e of initialLedger) {
    if (e.status !== "Completed") continue;
    netByUser.set(e.userId, (netByUser.get(e.userId) ?? 0) + e.scoops);
  }
  for (const u of initialUsers) {
    u.scoops = Math.max(0, netByUser.get(u.id) ?? 0);
  }
}

export const initialScoopAdjustments: ScoopAuditEntry[] = [
  {
    id: "ADJ-204",
    userId: fieldUser(5).id,
    employeeName: fieldUser(5).name,
    empCode: fieldUser(5).empCode,
    direction: "Debit",
    scoops: 1000,
    reason: "Duplicate placement entry reversed after audit",
    reference: "AUD-DEC-019",
    performedBy: "HO Sales Excellence",
    dateTime: "14 Dec 2026, 16:40",
  },
  {
    id: "ADJ-203",
    userId: fieldUser(11).id,
    employeeName: fieldUser(11).name,
    empCode: fieldUser(11).empCode,
    direction: "Credit",
    scoops: 500,
    reason: "Goodwill credit approved by HO for delayed sync",
    reference: "TKT-8842",
    performedBy: "Ritika Bhatia",
    dateTime: "11 Dec 2026, 11:15",
  },
  {
    id: "ADJ-202",
    userId: fieldUser(14).id,
    employeeName: fieldUser(14).name,
    empCode: fieldUser(14).empCode,
    direction: "Credit",
    scoops: 1500,
    reason: "Territory handover reconciliation",
    reference: "HO-MEMO-12",
    performedBy: "HO Sales Excellence",
    dateTime: "08 Dec 2026, 14:05",
  },
  {
    id: "ADJ-201",
    userId: fieldUser(16).id,
    employeeName: fieldUser(16).name,
    empCode: fieldUser(16).empCode,
    direction: "Debit",
    scoops: 800,
    reason: "Incorrect placement upload",
    reference: "AUD-DEC-004",
    performedBy: "Ritika Bhatia",
    dateTime: "06 Dec 2026, 10:22",
  },
];

export const SETTINGS_NOTIFICATION_TOPICS = [
  "Game Day Alerts",
  "Scoop Balance Updates",
  "Scoop Stone Unlocked",
  "Rank Movement",
  "Target Achievement Reminders",
  "Voucher Expiry Reminders",
  "Campaign Announcements",
] as const;

export type NotificationTopic = (typeof SETTINGS_NOTIFICATION_TOPICS)[number];

export const PERMISSION_ROLES = ["HO Admin", "ASM", "RSSM", "BDA", "CSO / SE / CSE"] as const;
export type PermissionRole = (typeof PERMISSION_ROLES)[number];

export const PERMISSION_KEYS = [
  "View Dashboard",
  "Manage Users",
  "Manage Regions",
  "Manage Scoops",
  "Manage Rewards",
  "Manage Scoop Rules",
  "Manage Broadcasts",
  "View Reports",
  "Manage Settings",
] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];

export interface SettingsActivity {
  id: string;
  action: string;
  section: string;
  actor: string;
  timestamp: string;
}

export const initialSettings = {
  programmeName: "Scoop Club",
  organisation: "Kwality Wall's",
  programmeStatus: "Active" as "Active" | "Inactive",
  currency: "INR (₹)",
  scoopsPerRupee: 1,
  tdsPercent: 10,
  seasonName: "Season 1: Jan to Apr 2027",
  seasonStart: "2027-01-01",
  seasonEnd: "2027-04-30",
  seasonStatus: "Active" as "Active" | "Paused" | "Closed",
  seasonPlan: 51_000,
  dataSource: "Excel / CSV upload",
  lastSuccessfulRefresh: "Tue, 15 Dec 2026, 10:30",
  dataRefreshStatus: "Demo",
  language: "English",
  lowAchievementAlert: 60,
  lowScoopBalanceThreshold: 500,
  voucherExpiryReminderDays: 7,
  emailDigest: true,
  uploadAlerts: true,
  liabilityAlerts: true,
  redemptionOtp: true,
  adminName: "HO Sales Excellence",
  adminEmail: "sales.excellence@scoopclub.example",
  adminMobile: "98••• ••200",
  adminRole: "HO Admin",
  adminAvatarInitials: "HO",
  notifications: {
    "Game Day Alerts": { pwaPush: true, sms: true },
    "Scoop Balance Updates": { pwaPush: true, sms: false },
    "Scoop Stone Unlocked": { pwaPush: true, sms: false },
    "Rank Movement": { pwaPush: true, sms: false },
    "Target Achievement Reminders": { pwaPush: true, sms: true },
    "Voucher Expiry Reminders": { pwaPush: true, sms: false },
    "Campaign Announcements": { pwaPush: true, sms: false },
  } as Record<NotificationTopic, { pwaPush: boolean; sms: boolean }>,
  rolePermissions: {
    "HO Admin": {
      "View Dashboard": true,
      "Manage Users": true,
      "Manage Regions": true,
      "Manage Scoops": true,
      "Manage Rewards": true,
      "Manage Scoop Rules": true,
      "Manage Broadcasts": true,
      "View Reports": true,
      "Manage Settings": true,
    },
    ASM: {
      "View Dashboard": true,
      "Manage Users": false,
      "Manage Regions": false,
      "Manage Scoops": false,
      "Manage Rewards": false,
      "Manage Scoop Rules": false,
      "Manage Broadcasts": false,
      "View Reports": true,
      "Manage Settings": false,
    },
    RSSM: {
      "View Dashboard": true,
      "Manage Users": false,
      "Manage Regions": false,
      "Manage Scoops": false,
      "Manage Rewards": false,
      "Manage Scoop Rules": false,
      "Manage Broadcasts": false,
      "View Reports": false,
      "Manage Settings": false,
    },
    BDA: {
      "View Dashboard": true,
      "Manage Users": false,
      "Manage Regions": false,
      "Manage Scoops": false,
      "Manage Rewards": false,
      "Manage Scoop Rules": false,
      "Manage Broadcasts": false,
      "View Reports": false,
      "Manage Settings": false,
    },
    "CSO / SE / CSE": {
      "View Dashboard": true,
      "Manage Users": false,
      "Manage Regions": false,
      "Manage Scoops": false,
      "Manage Rewards": false,
      "Manage Scoop Rules": false,
      "Manage Broadcasts": false,
      "View Reports": false,
      "Manage Settings": false,
    },
  } as Record<PermissionRole, Record<PermissionKey, boolean>>,
  lastConfigUpdate: "15 Dec 2026, 14:20",
  environmentLabel: "Demo / Mock Data",
  appVersion: "v1.0.0-demo",
  systemStatus: "Operational (Mock Mode)",
  auditLog: [
    {
      id: "CFG-104",
      action: "Verified Excel / CSV data upload configuration",
      section: "Data Refresh",
      actor: "HO Sales Excellence",
      timestamp: "15 Dec 2026, 14:20",
    },
    {
      id: "CFG-103",
      action: "Enabled Game Day Alerts for PWA Push and SMS (demo)",
      section: "Notifications",
      actor: "Ritika Bhatia",
      timestamp: "12 Dec 2026, 11:05",
    },
    {
      id: "CFG-102",
      action: "Reviewed Season Target (51,000 placements)",
      section: "Season Settings",
      actor: "HO Sales Excellence",
      timestamp: "05 Dec 2026, 16:40",
    },
    {
      id: "CFG-101",
      action: "Initialized Scoop Club demo role-permission matrix",
      section: "Roles & Permissions",
      actor: "HO Sales Excellence",
      timestamp: "01 Dec 2026, 09:30",
    },
  ] as SettingsActivity[],
};

export type Settings = typeof initialSettings;

export interface AsmNudge {
  id: string;
  asmId: string;
  asmName: string;
  targetType: "member" | "team";
  userId: string | null;
  targetName: string;
  message: string;
  createdAt: string;
}

export const initialNudges: AsmNudge[] = [
  {
    id: "NDG-101",
    asmId: "u-asm-6",
    asmName: "Vikram Shah",
    targetType: "member",
    userId: "u-f-5",
    targetName: "Arjun Verma",
    message: "Follow up on pending placements and targets.",
    createdAt: "14 Dec 2026, 17:10",
  },
];

// ---------------------------------------------------------------------------
// Engagement Games (HO)
// ---------------------------------------------------------------------------

export const GAME_TYPES = ["Spin the Wheel", "Scratch Card", "Mystery Box"] as const;
export type GameType = (typeof GAME_TYPES)[number];
export type GameStatus = "Scheduled" | "Completed" | "Draft";

export interface GameOutcome {
  id: string;
  label: string;
  scoops: number;
  winningRatio: number; // integer 0-100; outcomes must sum to 100
}

export interface GameSchedule {
  id: string;
  date: string; // YYYY-MM-DD (unique per day)
  gameType: GameType;
  outcomes: GameOutcome[];
  plays: number;
  scoopsGiven: number;
  status: GameStatus;
  updatedAt: string;
}

export function expectedScoopsPer100(outcomes: GameOutcome[]): number {
  return outcomes.reduce((sum, o) => sum + o.scoops * o.winningRatio, 0);
}

export const defaultGameOutcomes: GameOutcome[] = [
  { id: "out-1", label: "Outcome 1", scoops: 10, winningRatio: 40 },
  { id: "out-2", label: "Outcome 2", scoops: 25, winningRatio: 30 },
  { id: "out-3", label: "Outcome 3", scoops: 50, winningRatio: 20 },
  { id: "out-4", label: "Outcome 4", scoops: 100, winningRatio: 10 },
];

export const initialGames: GameSchedule[] = [
  {
    id: "GM-201",
    date: "2027-01-05",
    gameType: "Spin the Wheel",
    outcomes: defaultGameOutcomes,
    plays: 1420,
    scoopsGiven: 30_850,
    status: "Completed",
    updatedAt: "2027-01-05",
  },
  {
    id: "GM-202",
    date: "2027-01-12",
    gameType: "Scratch Card",
    outcomes: [
      { id: "out-1", label: "Outcome 1", scoops: 10, winningRatio: 50 },
      { id: "out-2", label: "Outcome 2", scoops: 25, winningRatio: 25 },
      { id: "out-3", label: "Outcome 3", scoops: 50, winningRatio: 15 },
      { id: "out-4", label: "Outcome 4", scoops: 100, winningRatio: 10 },
    ],
    plays: 1180,
    scoopsGiven: 22_300,
    status: "Completed",
    updatedAt: "2027-01-12",
  },
  {
    id: "GM-203",
    date: "2027-01-19",
    gameType: "Mystery Box",
    outcomes: defaultGameOutcomes,
    plays: 0,
    scoopsGiven: 0,
    status: "Scheduled",
    updatedAt: "2027-01-15",
  },
];

// ---------------------------------------------------------------------------
// Redemptions & TDS (HO)
// ---------------------------------------------------------------------------

export function calculateTdsScoops(baseScoops: number, tdsPercent: number): number {
  return Math.round((baseScoops * tdsPercent) / 100);
}

export interface VoucherRedemption {
  id: string;
  userId: string;
  userName: string;
  empCode: string;
  voucherName: string;
  voucherValueInr: number;
  baseScoops: number;
  tdsScoops: number;
  totalScoopsDeducted: number;
  voucherCode: string;
  redemptionDate: string;
}

export const GIFT_STATUSES = ["Placed", "Packed", "Shipped", "Delivered"] as const;
export type GiftStatus = (typeof GIFT_STATUSES)[number];

export interface PhysicalGiftRedemption {
  id: string;
  userId: string;
  userName: string;
  empCode: string;
  giftName: string;
  deliveryAddress: string;
  baseScoops: number;
  tdsScoops: number;
  totalScoopsDeducted: number;
  status: GiftStatus;
  trackingNumber: string;
  redemptionDate: string;
}

export interface RedemptionAuditEntry {
  id: string;
  redemptionId: string;
  giftName: string;
  employeeName: string;
  previousStatus: GiftStatus;
  newStatus: GiftStatus;
  trackingNumber: string;
  performedBy: string;
  timestamp: string;
}

export const initialVoucherRedemptions: VoucherRedemption[] = [
  {
    id: "VCH-501",
    userId: fieldUser(1).id,
    userName: fieldUser(1).name,
    empCode: fieldUser(1).empCode,
    voucherName: "Amazon Pay Gift Card ₹2,000",
    voucherValueInr: 2000,
    baseScoops: 2000,
    tdsScoops: 200,
    totalScoopsDeducted: 2200,
    voucherCode: "AMZ-KWIL-8841-2910",
    redemptionDate: "2026-12-15",
  },
  {
    id: "VCH-502",
    userId: fieldUser(4).id,
    userName: fieldUser(4).name,
    empCode: fieldUser(4).empCode,
    voucherName: "Swiggy Voucher ₹500 × 2",
    voucherValueInr: 1000,
    baseScoops: 1000,
    tdsScoops: 100,
    totalScoopsDeducted: 1100,
    voucherCode: "SWG-KWIL-4419-7732",
    redemptionDate: "2026-12-14",
  },
  {
    id: "VCH-503",
    userId: fieldUser(10).id,
    userName: fieldUser(10).name,
    empCode: fieldUser(10).empCode,
    voucherName: "PVR INOX Movie Voucher ₹800",
    voucherValueInr: 800,
    baseScoops: 800,
    tdsScoops: 80,
    totalScoopsDeducted: 880,
    voucherCode: "PVR-KWIL-3104-6621",
    redemptionDate: "2026-12-11",
  },
  {
    id: "VCH-504",
    userId: fieldUser(13).id,
    userName: fieldUser(13).name,
    empCode: fieldUser(13).empCode,
    voucherName: "Zomato Voucher ₹1,500",
    voucherValueInr: 1500,
    baseScoops: 1500,
    tdsScoops: 150,
    totalScoopsDeducted: 1650,
    voucherCode: "ZMT-KWIL-9921-1084",
    redemptionDate: "2026-12-10",
  },
];

export const initialPhysicalGifts: PhysicalGiftRedemption[] = [
  {
    id: "GFT-701",
    userId: fieldUser(7).id,
    userName: fieldUser(7).name,
    empCode: fieldUser(7).empCode,
    giftName: "Mixer Grinder 750W",
    deliveryAddress: "14 MG Road, Indiranagar, Bengaluru 560038",
    baseScoops: 3200,
    tdsScoops: 320,
    totalScoopsDeducted: 3520,
    status: "Placed",
    trackingNumber: "",
    redemptionDate: "2026-12-15",
  },
  {
    id: "GFT-702",
    userId: fieldUser(3).id,
    userName: fieldUser(3).name,
    empCode: fieldUser(3).empCode,
    giftName: "Bluetooth Neckband Earphones",
    deliveryAddress: "204 Sai Residency, Andheri East, Mumbai 400069",
    baseScoops: 1200,
    tdsScoops: 120,
    totalScoopsDeducted: 1320,
    status: "Packed",
    trackingNumber: "",
    redemptionDate: "2026-12-14",
  },
  {
    id: "GFT-703",
    userId: fieldUser(0).id,
    userName: fieldUser(0).name,
    empCode: fieldUser(0).empCode,
    giftName: "Smartwatch Fitness Edition",
    deliveryAddress: "48 Park Street, Kolkata 700016",
    baseScoops: 2500,
    tdsScoops: 250,
    totalScoopsDeducted: 2750,
    status: "Shipped",
    trackingNumber: "BD-774192830-IN",
    redemptionDate: "2026-12-12",
  },
  {
    id: "GFT-704",
    userId: fieldUser(8).id,
    userName: fieldUser(8).name,
    empCode: fieldUser(8).empCode,
    giftName: "Stainless Steel Flask & Tiffin Set",
    deliveryAddress: "19 Jubilee Hills, Hyderabad 500033",
    baseScoops: 600,
    tdsScoops: 60,
    totalScoopsDeducted: 660,
    status: "Delivered",
    trackingNumber: "DLV-99104211-IN",
    redemptionDate: "2026-12-08",
  },
];

export const initialRedemptionAudit: RedemptionAuditEntry[] = [
  {
    id: "RAUD-102",
    redemptionId: "GFT-704",
    giftName: "Stainless Steel Flask & Tiffin Set",
    employeeName: fieldUser(8).name,
    previousStatus: "Shipped",
    newStatus: "Delivered",
    trackingNumber: "DLV-99104211-IN",
    performedBy: "HO Sales Excellence",
    timestamp: "11 Dec 2026, 15:20",
  },
  {
    id: "RAUD-101",
    redemptionId: "GFT-703",
    giftName: "Smartwatch Fitness Edition",
    employeeName: fieldUser(0).name,
    previousStatus: "Packed",
    newStatus: "Shipped",
    trackingNumber: "BD-774192830-IN",
    performedBy: "HO Sales Excellence",
    timestamp: "13 Dec 2026, 11:05",
  },
];
