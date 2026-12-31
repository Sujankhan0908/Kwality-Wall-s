/**
 * Illustrative demo data for the SCOOP CLUB HO admin dashboard.
 * Nothing here is real programme data. Replace with API calls behind src/lib/store.tsx.
 */

import { calculatePlacementScoops } from "@/lib/format";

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

export const SEASON_LABEL = "Season 1";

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

export const ROLES = ["HO", "RSM", "ASM", "CSO / SE / CSE", "RSSM", "BDA"] as const;
export type Role = (typeof ROLES)[number];
export type FieldDesignation = "CSO" | "SE" | "CSE";
export type UserStatus = "Active" | "Pending" | "Inactive";

export const TRACKED_MONTH_KEYS = ["2027-01", "2027-02", "2027-03", "2027-04"] as const;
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
  email?: string | undefined;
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
        "2027-01": Math.max(18, baseTarget - 4),
        "2027-02": Math.max(20, baseTarget - 2),
        "2027-03": baseTarget,
        "2027-04": baseTarget + 2,
      };
      const monthlyPlacements: Record<string, number> = {
        "2027-01": Math.round(monthlyTargets["2027-01"]! * Math.max(0.45, perfBase - 0.06)),
        "2027-02": Math.round(monthlyTargets["2027-02"]! * Math.max(0.5, perfBase - 0.02)),
        "2027-03": Math.round(monthlyTargets["2027-03"]! * (perfBase + 0.03)),
        "2027-04": Math.round(monthlyTargets["2027-04"]! * perfBase),
      };

      const decTarget = monthlyTargets["2027-04"]!;
      const decPlaced = monthlyPlacements["2027-04"]!;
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
      bda.target = bda.monthlyTargets["2027-04"] ?? 0;
      bda.placed = bda.monthlyPlacements["2027-04"] ?? 0;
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
      cso.target = cso.monthlyTargets["2027-04"] ?? 0;
      cso.placed = cso.monthlyPlacements["2027-04"] ?? 0;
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
    asm.target = asm.monthlyTargets["2027-04"] ?? 0;
    asm.placed = asm.monthlyPlacements["2027-04"] ?? 0;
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
    rsm.target = rsm.monthlyTargets["2027-04"] ?? 0;
    rsm.placed = rsm.monthlyPlacements["2027-04"] ?? 0;
    rsm.seasonTarget = TRACKED_MONTH_KEYS.reduce((s, k) => s + (rsm.monthlyTargets[k] ?? 0), 0);
    rsm.seasonPlaced = TRACKED_MONTH_KEYS.reduce((s, k) => s + (rsm.monthlyPlacements[k] ?? 0), 0);
  });

  return [...rsmUsers, ...asmUsers, ...fieldUsers];
}

export const initialUsers: TeamUser[] = buildUsers();

export type UploadStatus = "Completed" | "Completed with errors" | "Failed";

export const UPLOAD_TYPES = ["Participants", "Monthly Targets", "Monthly Achievements"] as const;

export type UploadType = (typeof UPLOAD_TYPES)[number];

export type UploadHistoryType = UploadType | "Rewards" | "Voucher Codes";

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
  type: UploadHistoryType;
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
    file: "monthly_achievements_apr_2027.xlsx",
    type: "Monthly Achievements",
    monthKey: "2027-04",
    uploadedBy: "Ritika Bhatia",
    date: "Wed, 14 Apr 2027, 16:15",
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
    file: "participants_apr_2027.csv",
    type: "Participants",
    monthKey: "2027-04",
    uploadedBy: "Ananya Kulkarni",
    date: "Fri, 9 Apr 2027, 16:05",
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
    file: "monthly_targets_apr_2027.xlsx",
    type: "Monthly Targets",
    monthKey: "2027-04",
    uploadedBy: "Ritika Bhatia",
    date: "Thu, 1 Apr 2027, 09:15",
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
    file: "monthly_achievements_mar_2027.csv",
    type: "Monthly Achievements",
    monthKey: "2027-03",
    uploadedBy: "Ananya Kulkarni",
    date: "Wed, 31 Mar 2027, 18:05",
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
    file: "participants_feb_2027.csv",
    type: "Participants",
    monthKey: "2027-02",
    uploadedBy: "Ananya Kulkarni",
    date: "Fri, 19 Feb 2027, 12:12",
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
    file: "monthly_targets_jan_2027.xls",
    type: "Monthly Targets",
    monthKey: "2027-01",
    uploadedBy: "HO Sales Excellence",
    date: "Fri, 15 Jan 2027, 09:40",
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
  "2027-01": { monthKey: "2027-01", target: 5200, placements: 4480, lastUpdated: "31 Jan 2027" },
  "2027-02": { monthKey: "2027-02", target: 5800, placements: 5120, lastUpdated: "28 Feb 2027" },
  "2027-03": { monthKey: "2027-03", target: 6400, placements: 6180, lastUpdated: "31 Mar 2027" },
  "2027-04": { monthKey: "2027-04", target: 7000, placements: 6040, lastUpdated: "14 Apr 2027" },
};

export const REWARD_CATEGORIES = ["Voucher", "Physical gift"] as const;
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
    category: "Voucher",
    scoops: 500,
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
    category: "Voucher",
    scoops: 250,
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
    category: "Voucher",
    scoops: 500,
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
    category: "Physical gift",
    scoops: 450,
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
    category: "Physical gift",
    scoops: 600,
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
    category: "Voucher",
    scoops: 700,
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
    category: "Voucher",
    scoops: 9_000,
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
    category: "Physical gift",
    scoops: 3200,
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
    category: "Physical gift",
    scoops: 3800,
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
    category: "Physical gift",
    scoops: 8500,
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
    category: "Physical gift",
    scoops: 800,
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
    category: "Physical gift",
    scoops: 2400,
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
    category: "Physical gift",
    scoops: 14_500,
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
    category: "Physical gift",
    scoops: 1800,
    stock: 0,
    redeemed: 610,
    status: "Inactive",
    imageUrl: makeRewardThumb("DF", "#f1f5f9", "#475569"),
    createdAt: "2026-09-25",
    updatedAt: "2026-11-18",
  },
];

export interface VoucherCode {
  id: string;
  rewardId: string;
  code: string;
  expiryDate: string | null;
  status: "Unused" | "Used";
  usedByRedemptionId: string | null;
  usedAt: string | null;
  uploadedAt: string;
}

function buildSeedVoucherCodes(
  rewardId: string,
  prefix: string,
  totalCount: number,
): VoucherCode[] {
  const items: VoucherCode[] = [];
  for (let i = 1; i <= totalCount; i++) {
    const suffix = `${String(80 + (i % 19)).padStart(2, "0")}K${i % 10}`;
    const expiryDate = i <= 4 ? "2027-01-20" : i <= 10 ? "2027-03-31" : "2027-09-30";
    items.push({
      id: `VC-${rewardId}-${i}`,
      rewardId,
      code: `${prefix}-KWIL-${4000 + i}-${suffix}`,
      expiryDate,
      status: "Unused",
      usedByRedemptionId: null,
      usedAt: null,
      uploadedAt: "2027-01-02",
    });
  }
  return items;
}

export const initialVoucherCodes: VoucherCode[] = [
  ...buildSeedVoucherCodes("RW-101", "AMZ", 90),
  ...buildSeedVoucherCodes("RW-102", "SWG", 130),
  ...buildSeedVoucherCodes("RW-103", "ZMT", 85),
  ...buildSeedVoucherCodes("RW-106", "PVR", 75),
  ...buildSeedVoucherCodes("RW-107", "RST", 20),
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
  // Scoop Stones — RSSM (25 / 50 / 75 Scoops; 5,000 full-set bonus)
  {
    id: "SR-112",
    name: "RSSM Stone — Topaz",
    description: "Individual Scoop Stone reward for RSSM.",
    ruleType: "Scoop Stone",
    scoops: 25,
    rateLabel: "25 Scoops",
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
    scoops: 50,
    rateLabel: "50 Scoops",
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
    scoops: 75,
    rateLabel: "75 Scoops",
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

  // Scoop Stones — BDA (50 / 100 / 150 Scoops; 7,500 full-set bonus)
  {
    id: "SR-119",
    name: "BDA Stone — Topaz",
    description: "Individual Scoop Stone reward for BDA.",
    ruleType: "Scoop Stone",
    scoops: 50,
    rateLabel: "50 Scoops",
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
    scoops: 100,
    rateLabel: "100 Scoops",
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
    scoops: 150,
    rateLabel: "150 Scoops",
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

  // 5C. Scoop Stones — CSO/CSE (50 / 100 / 150 Scoops; 10,000 full-set bonus)
  {
    id: "SR-126",
    name: "CSO/CSE Stone — Topaz",
    description: "Individual Scoop Stone reward for CSO/CSE.",
    ruleType: "Scoop Stone",
    scoops: 50,
    rateLabel: "50 Scoops",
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
    scoops: 100,
    rateLabel: "100 Scoops",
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
    scoops: 150,
    rateLabel: "150 Scoops",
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
    scoopsReward: 25,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-102",
    level: "RSSM",
    stoneName: "Emerald",
    placementThreshold: 75,
    scoopsReward: 50,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-103",
    level: "RSSM",
    stoneName: "Sapphire",
    placementThreshold: 100,
    scoopsReward: 75,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-201",
    level: "BDA",
    stoneName: "Topaz",
    placementThreshold: 100,
    scoopsReward: 50,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-202",
    level: "BDA",
    stoneName: "Emerald",
    placementThreshold: 125,
    scoopsReward: 100,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-203",
    level: "BDA",
    stoneName: "Sapphire",
    placementThreshold: 150,
    scoopsReward: 150,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-301",
    level: "CSO / SE / CSE",
    stoneName: "Topaz",
    placementThreshold: 150,
    scoopsReward: 50,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-302",
    level: "CSO / SE / CSE",
    stoneName: "Emerald",
    placementThreshold: 200,
    scoopsReward: 100,
    updatedAt: "2026-12-01",
  },
  {
    id: "STM-303",
    level: "CSO / SE / CSE",
    stoneName: "Sapphire",
    placementThreshold: 300,
    scoopsReward: 150,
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
  status: "Active" | "Upcoming" | "Completed";
  createdAt: string;
}

export const initialSeasons: SeasonConfig[] = [
  {
    id: "SEA-01",
    name: "Season 1",
    months: ["2027-01", "2027-02", "2027-03", "2027-04"],
    status: "Active",
    createdAt: "2027-01-01",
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
] as const;

export type LedgerType = (typeof LEDGER_TYPES)[number] | "Manual adjustment";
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

const gm202Outcomes: GameOutcome[] = [
  { id: "out-1", label: "Outcome 1", scoops: 10, winningRatio: 50 },
  { id: "out-2", label: "Outcome 2", scoops: 25, winningRatio: 25 },
  { id: "out-3", label: "Outcome 3", scoops: 50, winningRatio: 15 },
  { id: "out-4", label: "Outcome 4", scoops: 100, winningRatio: 10 },
];

export const initialGames: GameSchedule[] = [
  {
    id: "GM-201",
    date: "2027-01-05",
    gameType: "Spin the Wheel",
    outcomes: defaultGameOutcomes,
    plays: 200,
    scoopsGiven: Math.round((200 * expectedScoopsPer100(defaultGameOutcomes)) / 100),
    status: "Completed",
    updatedAt: "2027-01-05",
  },
  {
    id: "GM-202",
    date: "2027-01-12",
    gameType: "Scratch Card",
    outcomes: gm202Outcomes,
    plays: 200,
    scoopsGiven: Math.round((200 * expectedScoopsPer100(gm202Outcomes)) / 100),
    status: "Completed",
    updatedAt: "2027-01-12",
  },
  {
    id: "GM-203",
    date: "2027-04-22",
    gameType: "Mystery Box",
    outcomes: defaultGameOutcomes,
    plays: 0,
    scoopsGiven: 0,
    status: "Scheduled",
    updatedAt: "2027-04-14",
  },
];

const REDEMPTION_DATES = ["2027-01-27", "2027-02-24", "2027-03-25", "2027-04-10"] as const;

const {
  seededVouchers: initialVoucherRedemptions,
  seededGifts: initialPhysicalGifts,
  initialLedger,
} = (() => {
  const entries: LedgerEntry[] = [];
  const netByUser = new Map<string, number>();

  const fieldUsers = initialUsers.filter(
    (u) => u.role === "RSSM" || u.role === "BDA" || u.role === "CSO / SE / CSE",
  );

  const ratioByLevel = new Map<string, number>(
    initialAchievementRatios.map((r) => [r.level, r.placementsPerScoop]),
  );

  fieldUsers.forEach((u, idx) => {
    const placementsPerScoop = ratioByLevel.get(u.role) ?? 1;
    const roleMilestones = initialStoneMilestones
      .filter((m) => m.level === u.role && m.placementThreshold !== null)
      .sort((a, b) => (a.placementThreshold ?? 0) - (b.placementThreshold ?? 0));
    const stones = Math.min(u.stonesUnlocked ?? 0, roleMilestones.length);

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
      netByUser.set(u.id, (netByUser.get(u.id) ?? 0) + scoops);
    };

    const monthRows: Array<{ mk: TrackedMonthKey; suffix: string; date: string }> = [
      { mk: "2027-01", suffix: "JAN-E", date: "2027-01-26" },
      { mk: "2027-02", suffix: "FEB-E", date: "2027-02-26" },
      { mk: "2027-03", suffix: "MAR-E", date: "2027-03-26" },
      { mk: "2027-04", suffix: "APR-E", date: "2027-04-05" },
    ];

    let cumulativePlacements = 0;
    const monthCumulative: Array<{ date: string; total: number }> = [];
    for (const { mk, suffix, date } of monthRows) {
      const monthPlacements = u.monthlyPlacements[mk] ?? 0;
      cumulativePlacements += monthPlacements;
      monthCumulative.push({ date, total: cumulativePlacements });
      const monthScoops = calculatePlacementScoops(monthPlacements, placementsPerScoop);
      add(
        suffix,
        date,
        "Placement credit",
        `${monthPlacements} verified placements (${placementsPerScoop}:1)`,
        `PLC-${mk}-${monthPlacements}`,
        monthScoops,
      );
    }

    for (let sIdx = 0; sIdx < stones; sIdx++) {
      const milestone = roleMilestones[sIdx]!;
      const threshold = milestone.placementThreshold ?? 0;
      const reachedMonth =
        monthCumulative.find((m) => m.total >= threshold) ??
        monthCumulative[monthCumulative.length - 1]!;
      add(
        `STN-${sIdx + 1}`,
        reachedMonth.date,
        "Scoop Stone",
        `Stone ${sIdx + 1} unlocked · ${threshold} placements`,
        `STN-${u.empCode}-${sIdx + 1}`,
        milestone.scoopsReward ?? 0,
      );
    }
  });

  // Distribute exact completed game Scoops across field users so ledger totals match initialGames
  for (const game of initialGames) {
    if (game.status !== "Completed" || game.scoopsGiven <= 0 || fieldUsers.length === 0) continue;
    const base = Math.floor(game.scoopsGiven / fieldUsers.length);
    const remainder = game.scoopsGiven - base * fieldUsers.length;
    fieldUsers.forEach((u, idx) => {
      const award = base + (idx < remainder ? 1 : 0);
      if (award <= 0) return;
      entries.push({
        id: `TXN-${game.id}-${idx + 1}`,
        date: game.date,
        userId: u.id,
        user: u.name,
        empCode: u.empCode,
        role: u.role,
        region: u.region,
        type: "Game",
        description: `${game.gameType} · ${award} Scoops`,
        reference: game.id,
        scoops: award,
        status: "Completed",
      });
      netByUser.set(u.id, (netByUser.get(u.id) ?? 0) + award);
    });
  }

  // Build unified redemptions list from actual Rewards Catalogue items + loaded voucher codes
  const vouchers: VoucherRedemption[] = [];
  const gifts: PhysicalGiftRedemption[] = [];
  const redeemedCounts = new Map<string, number>();
  let vSeq = 501;
  let gSeq = 701;

  const voucherRewards = initialRewards.filter(
    (r) => r.category === "Voucher" && r.status === "Active" && r.id !== "RW-107",
  );
  const giftRewards = initialRewards
    .filter((r) => r.category === "Physical gift" && r.status === "Active" && r.scoops <= 2500)
    .sort((a, b) => a.scoops - b.scoops);
  const giftStatuses: Array<{ status: GiftStatus; needsTracking: boolean }> = [
    { status: "Placed", needsTracking: false },
    { status: "Packed", needsTracking: false },
    { status: "Shipped", needsTracking: true },
    { status: "Delivered", needsTracking: true },
  ];

  const TARGET_REDEEMED = 19_000;
  let totalRedeemedScoops = 0;

  // Seed 16–18 physical gifts across members with sufficient balance, cycling through all 4 statuses
  const giftCandidates = [...fieldUsers].sort(
    (a, b) => (netByUser.get(b.id) ?? 0) - (netByUser.get(a.id) ?? 0),
  );
  giftCandidates.forEach((u, idx) => {
    if (gifts.length >= 18 || totalRedeemedScoops >= 10_000) return;
    const balance = netByUser.get(u.id) ?? 0;
    const affordableGifts = giftRewards.filter(
      (g) => balance >= g.scoops + Math.round(g.scoops * 0.1) + 25,
    );
    if (affordableGifts.length === 0) return;
    const reward = affordableGifts[idx % affordableGifts.length]!;
    const tds = Math.round(reward.scoops * 0.1);
    const total = reward.scoops + tds;
    const date = REDEMPTION_DATES[idx % REDEMPTION_DATES.length]!;
    const id = `GFT-${gSeq++}`;
    const statusInfo = giftStatuses[gifts.length % giftStatuses.length]!;
    gifts.push({
      id,
      userId: u.id,
      userName: u.name,
      empCode: u.empCode,
      giftName: reward.name,
      deliveryAddress: `${10 + idx} Market Road, ${u.territory}`,
      baseScoops: reward.scoops,
      tdsScoops: tds,
      totalScoopsDeducted: total,
      status: statusInfo.status,
      trackingNumber: statusInfo.needsTracking ? `BD-${774100 + idx}-IN` : "",
      redemptionDate: date,
    });
    redeemedCounts.set(reward.id, (redeemedCounts.get(reward.id) ?? 0) + 1);
    entries.push(
      {
        id: `TXN-${id}`,
        date,
        userId: u.id,
        user: u.name,
        empCode: u.empCode,
        role: u.role,
        region: u.region,
        type: "Redemption",
        description: reward.name,
        reference: id,
        scoops: -reward.scoops,
        status: "Completed",
      },
      {
        id: `TXN-${id}-TDS`,
        date,
        userId: u.id,
        user: u.name,
        empCode: u.empCode,
        role: u.role,
        region: u.region,
        type: "TDS",
        description: `10% TDS deduction on ${id}`,
        reference: `TDS-${id}`,
        scoops: -tds,
        status: "Completed",
      },
    );
    netByUser.set(u.id, balance - total);
    totalRedeemedScoops += reward.scoops;
  });

  // Mostly ₹250 and ₹500 vouchers across members until ~30% of Scoops issued (~19,000) is reached
  const voucher250 = voucherRewards.find((r) => r.scoops === 250);
  const vouchers500 = voucherRewards.filter((r) => r.scoops === 500);
  for (let pass = 0; pass < 2 && totalRedeemedScoops < TARGET_REDEEMED; pass++) {
    fieldUsers.forEach((u, idx) => {
      if (totalRedeemedScoops >= TARGET_REDEEMED) return;
      const balance = netByUser.get(u.id) ?? 0;
      const date = REDEMPTION_DATES[(idx + pass) % REDEMPTION_DATES.length]!;
      const preferred500 = vouchers500[(idx + pass) % vouchers500.length];
      const reward =
        preferred500 &&
        idx % 3 === 0 &&
        balance >= preferred500.scoops + Math.round(preferred500.scoops * 0.1) + 25
          ? preferred500
          : voucher250;
      if (!reward) return;
      const tds = Math.round(reward.scoops * 0.1);
      const total = reward.scoops + tds;
      if (balance - total < 25) return;
      const nextCode = initialVoucherCodes.find(
        (vc) => vc.rewardId === reward.id && vc.status === "Unused",
      );
      if (!nextCode) return;

      const id = `VCH-${vSeq++}`;
      nextCode.status = "Used";
      nextCode.usedByRedemptionId = id;
      nextCode.usedAt = date;

      vouchers.push({
        id,
        userId: u.id,
        userName: u.name,
        empCode: u.empCode,
        voucherName: reward.name,
        voucherValueInr: reward.scoops,
        baseScoops: reward.scoops,
        tdsScoops: tds,
        totalScoopsDeducted: total,
        voucherCode: nextCode.code,
        redemptionDate: date,
      });
      redeemedCounts.set(reward.id, (redeemedCounts.get(reward.id) ?? 0) + 1);
      entries.push(
        {
          id: `TXN-${id}`,
          date,
          userId: u.id,
          user: u.name,
          empCode: u.empCode,
          role: u.role,
          region: u.region,
          type: "Redemption",
          description: reward.name,
          reference: id,
          scoops: -reward.scoops,
          status: "Completed",
        },
        {
          id: `TXN-${id}-TDS`,
          date,
          userId: u.id,
          user: u.name,
          empCode: u.empCode,
          role: u.role,
          region: u.region,
          type: "TDS",
          description: `10% TDS deduction on ${id}`,
          reference: `TDS-${id}`,
          scoops: -tds,
          status: "Completed",
        },
      );
      netByUser.set(u.id, balance - total);
      totalRedeemedScoops += reward.scoops;
    });
  }

  // Synchronize initialRewards redeemed counts with actual seeded redemptions
  for (const reward of initialRewards) {
    reward.redeemed = redeemedCounts.get(reward.id) ?? 0;
  }

  return { seededVouchers: vouchers, seededGifts: gifts, initialLedger: entries };
})();

export { initialVoucherRedemptions, initialPhysicalGifts, initialLedger };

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

export const initialScoopAdjustments: ScoopAuditEntry[] = [];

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
  "Manage Rewards",
  "Manage Scoop Rules",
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
  seasonName: "Season 1",
  seasonStart: "2027-01-01",
  seasonEnd: "2027-04-30",
  seasonStatus: "Active" as "Active" | "Paused" | "Closed",
  dataSource: "Excel / CSV upload",
  lastSuccessfulRefresh: "14 Apr 2027",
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
      "Manage Rewards": true,
      "Manage Scoop Rules": true,
      "View Reports": true,
      "Manage Settings": true,
    },
    ASM: {
      "View Dashboard": true,
      "Manage Users": false,
      "Manage Regions": false,
      "Manage Rewards": false,
      "Manage Scoop Rules": false,
      "View Reports": true,
      "Manage Settings": false,
    },
    RSSM: {
      "View Dashboard": true,
      "Manage Users": false,
      "Manage Regions": false,
      "Manage Rewards": false,
      "Manage Scoop Rules": false,
      "View Reports": false,
      "Manage Settings": false,
    },
    BDA: {
      "View Dashboard": true,
      "Manage Users": false,
      "Manage Regions": false,
      "Manage Rewards": false,
      "Manage Scoop Rules": false,
      "View Reports": false,
      "Manage Settings": false,
    },
    "CSO / SE / CSE": {
      "View Dashboard": true,
      "Manage Users": false,
      "Manage Regions": false,
      "Manage Rewards": false,
      "Manage Scoop Rules": false,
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

export const initialRedemptionAudit: RedemptionAuditEntry[] = [
  {
    id: "RAUD-102",
    redemptionId: initialPhysicalGifts.find((g) => g.status === "Delivered")?.id ?? "GFT-704",
    giftName:
      initialPhysicalGifts.find((g) => g.status === "Delivered")?.giftName ??
      "Scoop Club Insulated Travel Tumbler",
    employeeName:
      initialPhysicalGifts.find((g) => g.status === "Delivered")?.userName ?? fieldUser(8).name,
    previousStatus: "Shipped",
    newStatus: "Delivered",
    trackingNumber:
      initialPhysicalGifts.find((g) => g.status === "Delivered")?.trackingNumber ||
      "DLV-99104211-IN",
    performedBy: "HO Sales Excellence",
    timestamp: "11 Apr 2027, 15:20",
  },
  {
    id: "RAUD-101",
    redemptionId: initialPhysicalGifts.find((g) => g.status === "Shipped")?.id ?? "GFT-703",
    giftName:
      initialPhysicalGifts.find((g) => g.status === "Shipped")?.giftName ??
      "KWIL Champion Polo & Cap Kit",
    employeeName:
      initialPhysicalGifts.find((g) => g.status === "Shipped")?.userName ?? fieldUser(0).name,
    previousStatus: "Packed",
    newStatus: "Shipped",
    trackingNumber:
      initialPhysicalGifts.find((g) => g.status === "Shipped")?.trackingNumber || "BD-774192830-IN",
    performedBy: "HO Sales Excellence",
    timestamp: "13 Apr 2027, 11:05",
  },
];
