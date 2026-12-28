/**
 * Illustrative demo data for the SCOOP CLUB HO admin dashboard.
 * Nothing here is real programme data. Replace with API calls behind src/lib/store.tsx.
 */

export type Period = "season" | "december";

export interface PeriodStat {
  target: number;
  placements: number;
  billed8k: number;
  unbilled: number;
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

export const SEASON_LABEL = "Sep 2026 – Mar 2027";

export const initialRegions: Region[] = [
  {
    id: "west",
    name: "West",
    rsm: "Farhan Qureshi",
    hub: "Mumbai",
    users: 940,
    season: { target: 9100, placements: 4210, billed8k: 1850, unbilled: 720, scoopsIssued: 3_650_000, scoopsRedeemed: 1_898_000 },
    december: { target: 1285, placements: 1105, billed8k: 430, unbilled: 310, scoopsIssued: 950_000, scoopsRedeemed: 420_000 },
  },
  {
    id: "south-1",
    name: "South 1",
    rsm: "Lakshmi Menon",
    hub: "Hyderabad",
    users: 870,
    season: { target: 9000, placements: 3980, billed8k: 1720, unbilled: 610, scoopsIssued: 3_410_000, scoopsRedeemed: 1_739_100 },
    december: { target: 1270, placements: 1040, billed8k: 400, unbilled: 265, scoopsIssued: 890_000, scoopsRedeemed: 390_000 },
  },
  {
    id: "north-1",
    name: "North 1",
    rsm: "Gurpreet Sandhu",
    hub: "Delhi NCR",
    users: 780,
    season: { target: 7800, placements: 3370, billed8k: 1420, unbilled: 560, scoopsIssued: 3_060_000, scoopsRedeemed: 1_530_000 },
    december: { target: 1100, placements: 890, billed8k: 330, unbilled: 240, scoopsIssued: 800_000, scoopsRedeemed: 340_000 },
  },
  {
    id: "south-2",
    name: "South 2",
    rsm: "Arun Krishnan",
    hub: "Chennai",
    users: 760,
    season: { target: 8500, placements: 3420, billed8k: 1440, unbilled: 540, scoopsIssued: 2_900_000, scoopsRedeemed: 1_392_000 },
    december: { target: 1200, placements: 900, billed8k: 335, unbilled: 235, scoopsIssued: 760_000, scoopsRedeemed: 310_000 },
  },
  {
    id: "east",
    name: "East",
    rsm: "Debjani Roy",
    hub: "Kolkata",
    users: 812,
    season: { target: 9200, placements: 3650, billed8k: 1500, unbilled: 690, scoopsIssued: 3_020_000, scoopsRedeemed: 1_419_400 },
    december: { target: 1300, placements: 955, billed8k: 350, unbilled: 300, scoopsIssued: 790_000, scoopsRedeemed: 320_000 },
  },
  {
    id: "north-2",
    name: "North 2",
    rsm: "Manoj Awasthi",
    hub: "Lucknow",
    users: 650,
    season: { target: 7400, placements: 2850, billed8k: 1190, unbilled: 460, scoopsIssued: 2_560_000, scoopsRedeemed: 1_203_200 },
    december: { target: 1045, placements: 750, billed8k: 275, unbilled: 200, scoopsIssued: 670_000, scoopsRedeemed: 270_000 },
  },
];

export interface MonthPoint {
  month: string;
  plan: number;
  actual: number | null;
  billed: number | null;
}

/** National monthly plan vs actual for the season. Dec is month to date. */
export const monthlyPlacements: MonthPoint[] = [
  { month: "Sep", plan: 4800, actual: 4150, billed: 3690 },
  { month: "Oct", plan: 5600, actual: 5020, billed: 4410 },
  { month: "Nov", plan: 6400, actual: 6670, billed: 5710 },
  { month: "Dec", plan: 7200, actual: 5640, billed: 4090 },
  { month: "Jan", plan: 8400, actual: null, billed: null },
  { month: "Feb", plan: 9000, actual: null, billed: null },
  { month: "Mar", plan: 9600, actual: null, billed: null },
];

export const weeklyDecember: MonthPoint[] = [
  { month: "W1", plan: 1700, actual: 1540, billed: 1290 },
  { month: "W2", plan: 1800, actual: 1980, billed: 1560 },
  { month: "W3", plan: 1800, actual: 1610, billed: 1010 },
  { month: "W4", plan: 1900, actual: 510, billed: 230 },
];

export const monthlyScoops = [
  { month: "Sep", issued: 3_200_000, redeemed: 900_000 },
  { month: "Oct", issued: 4_400_000, redeemed: 1_900_000 },
  { month: "Nov", issued: 5_800_000, redeemed: 3_100_000 },
  { month: "Dec", issued: 5_200_000, redeemed: 3_281_700 },
];

export const redemptionCategories = [
  { category: "Food", share: 34 },
  { category: "White goods", share: 28 },
  { category: "Amazon", share: 18 },
  { category: "Movies", share: 12 },
  { category: "Others", share: 8 },
];

export const LEAGUES = ["Bade Sahab", "Major Iqbal", "Rehman Dakait"] as const;

export interface Asm {
  id: string;
  name: string;
  territory: string;
  region: string;
  league: string;
  achievement: number;
}

export const asms: Asm[] = [
  { id: "asm-1", name: "Rohan Mehta", territory: "Pune", region: "West", league: "Bade Sahab", achievement: 104 },
  { id: "asm-2", name: "Anitha Reddy", territory: "Hyderabad", region: "South 1", league: "Bade Sahab", achievement: 98 },
  { id: "asm-3", name: "Sandeep Malhotra", territory: "Delhi NCR", region: "North 1", league: "Bade Sahab", achievement: 91 },
  { id: "asm-4", name: "Priyanka Sahu", territory: "Bhubaneswar", region: "East", league: "Bade Sahab", achievement: 88 },
  { id: "asm-5", name: "Harpreet Gill", territory: "Ludhiana", region: "North 1", league: "Major Iqbal", achievement: 81 },
  { id: "asm-6", name: "Vikram Shah", territory: "Andheri", region: "West", league: "Major Iqbal", achievement: 72 },
  { id: "asm-7", name: "Meera Nair", territory: "Kochi", region: "South 2", league: "Major Iqbal", achievement: 69 },
  { id: "asm-8", name: "Amit Tiwari", territory: "Lucknow", region: "North 2", league: "Major Iqbal", achievement: 66 },
  { id: "asm-9", name: "Sourav Das", territory: "Kolkata", region: "East", league: "Rehman Dakait", achievement: 79 },
  { id: "asm-10", name: "Karthik Iyer", territory: "Chennai", region: "South 2", league: "Rehman Dakait", achievement: 77 },
  { id: "asm-11", name: "Naveen Rao", territory: "Vijayawada", region: "South 1", league: "Rehman Dakait", achievement: 74 },
  { id: "asm-12", name: "Neha Rathore", territory: "Jaipur", region: "North 2", league: "Rehman Dakait", achievement: 71 },
];

export const ROLES = ["RSM", "ASM", "CSO", "RSSM", "BDA"] as const;
export type Role = (typeof ROLES)[number];
export type UserStatus = "Active" | "Pending" | "Inactive";

export interface TeamUser {
  id: string;
  name: string;
  empCode: string;
  role: Role;
  region: string;
  territory: string;
  asm: string;
  mobile: string;
  status: UserStatus;
  placed: number;
  target: number;
  scoops: number;
}

const firstNames = ["Pooja", "Imran", "Sneha", "Ravi", "Kiran", "Arjun", "Deepak", "Fatima", "Suresh", "Divya", "Nikhil", "Asha", "Rahul", "Tanvi", "Manish", "Shreya", "Yusuf", "Kavita", "Ajay", "Ritu"];
const lastNames = ["Mishra", "Shaikh", "Patil", "Kumar", "Pillai", "Verma", "Joshi", "Khan", "Naidu", "Sharma", "Bose", "Gowda", "Chauhan", "Desai", "Yadav", "Saxena", "Fernandes"];
const fieldRoles: Role[] = ["CSO", "CSO", "RSSM", "BDA", "CSO", "RSSM"];
const roleTargets: Record<Role, number> = { RSM: 1200, ASM: 560, CSO: 150, RSSM: 25, BDA: 125 };

function at<T>(list: readonly T[], index: number): T {
  return list[index % list.length] as T;
}

function buildUsers(): TeamUser[] {
  const users: TeamUser[] = [];
  initialRegions.forEach((region, i) => {
    const target = region.december.target;
    users.push({
      id: `u-rsm-${i}`,
      name: region.rsm,
      empCode: `KW${10020 + i * 11}`,
      role: "RSM",
      region: region.name,
      territory: region.hub,
      asm: "—",
      mobile: `98••• ••${210 + i * 37}`,
      status: "Active",
      placed: region.december.placements,
      target,
      scoops: 0,
    });
  });
  asms.forEach((asm, i) => {
    users.push({
      id: `u-${asm.id}`,
      name: asm.name,
      empCode: `KW${10140 + i * 13}`,
      role: "ASM",
      region: asm.region,
      territory: asm.territory,
      asm: "—",
      mobile: `97••• ••${305 + i * 41}`,
      status: "Active",
      placed: Math.round((roleTargets.ASM * asm.achievement) / 100),
      target: roleTargets.ASM,
      scoops: 0,
    });
  });
  for (let i = 0; i < 48; i += 1) {
    const asm = at(asms, i);
    const role = at(fieldRoles, i);
    const target = roleTargets[role];
    const ratio = 0.44 + ((i * 37) % 70) / 100;
    users.push({
      id: `u-f-${i}`,
      name: `${at(firstNames, i)} ${at(lastNames, i * 7 + 3)}`,
      empCode: `KW${10400 + i * 17}`,
      role,
      region: asm.region,
      territory: asm.territory,
      asm: asm.name,
      mobile: `9${(i * 3) % 10}••• ••${100 + ((i * 131) % 900)}`,
      status: i % 11 === 5 ? "Inactive" : i % 13 === 3 ? "Pending" : "Active",
      placed: Math.round(target * ratio),
      target,
      scoops: 4000 + (((i * 7919) % 400) * 100),
    });
  }
  return users;
}

export const initialUsers: TeamUser[] = buildUsers();

export type UploadStatus = "Completed" | "Completed with errors" | "Failed";

export interface UploadRecord {
  id: string;
  file: string;
  type: string;
  uploadedBy: string;
  date: string;
  records: number;
  users: number;
  errors: number;
  status: UploadStatus;
}

export const UPLOAD_TYPES = ["Placement & billing dump", "User master", "Target file", "Outlet master"] as const;

export const initialUploads: UploadRecord[] = [
  { id: "up-108", file: "placement_dump_15Dec.xlsx", type: "Placement & billing dump", uploadedBy: "HO Sales Excellence", date: "Tue, 15 Dec, 10:30", records: 38_640, users: 4812, errors: 0, status: "Completed" },
  { id: "up-107", file: "placement_dump_11Dec.xlsx", type: "Placement & billing dump", uploadedBy: "HO Sales Excellence", date: "Fri, 11 Dec, 10:42", records: 37_210, users: 4806, errors: 12, status: "Completed with errors" },
  { id: "up-106", file: "user_master_dec.csv", type: "User master", uploadedBy: "Ritika Bhatia", date: "Wed, 9 Dec, 16:05", records: 4812, users: 4812, errors: 0, status: "Completed" },
  { id: "up-105", file: "placement_dump_08Dec.xlsx", type: "Placement & billing dump", uploadedBy: "HO Sales Excellence", date: "Tue, 8 Dec, 10:28", records: 35_980, users: 4798, errors: 0, status: "Completed" },
  { id: "up-104", file: "placement_dump_04Dec.xls", type: "Placement & billing dump", uploadedBy: "HO Sales Excellence", date: "Fri, 4 Dec, 11:10", records: 0, users: 0, errors: 1, status: "Failed" },
  { id: "up-103", file: "dec_targets_final.xlsx", type: "Target file", uploadedBy: "Ritika Bhatia", date: "Tue, 1 Dec, 09:15", records: 4812, users: 4812, errors: 4, status: "Completed with errors" },
  { id: "up-102", file: "placement_dump_27Nov.xlsx", type: "Placement & billing dump", uploadedBy: "HO Sales Excellence", date: "Fri, 27 Nov, 10:33", records: 33_450, users: 4790, errors: 0, status: "Completed" },
  { id: "up-101", file: "outlet_master_nov.csv", type: "Outlet master", uploadedBy: "Ritika Bhatia", date: "Mon, 23 Nov, 14:48", records: 61_320, users: 0, errors: 0, status: "Completed" },
];

export const sampleUploadErrors = [
  { row: 214, field: "Employee code", issue: "Employee code not found in user master" },
  { row: 1087, field: "Billing value", issue: "Billing value is not a number" },
  { row: 2931, field: "Outlet code", issue: "Duplicate outlet for the same placement date" },
  { row: 5402, field: "Placement date", issue: "Date is outside the current season" },
  { row: 9118, field: "Region", issue: "Region does not match the ASM mapping" },
];

export const REWARD_CATEGORIES = ["Food", "White goods", "Amazon", "Movies", "Fashion", "Travel", "Fuel", "Grocery"] as const;
export type RewardCategory = (typeof REWARD_CATEGORIES)[number];

export interface Reward {
  id: string;
  name: string;
  brand: string;
  category: RewardCategory;
  type: "Voucher" | "Product";
  value: number;
  scoops: number;
  stock: number;
  redeemed: number;
  available: boolean;
}

export const initialRewards: Reward[] = [
  { id: "rw-1", name: "Swiggy voucher ₹250", brand: "Swiggy", category: "Food", type: "Voucher", value: 250, scoops: 500, stock: 5200, redeemed: 3140, available: true },
  { id: "rw-2", name: "Zomato voucher ₹500", brand: "Zomato", category: "Food", type: "Voucher", value: 500, scoops: 1000, stock: 3100, redeemed: 2260, available: true },
  { id: "rw-3", name: "Domino's voucher ₹300", brand: "Domino's", category: "Food", type: "Voucher", value: 300, scoops: 600, stock: 1800, redeemed: 940, available: true },
  { id: "rw-4", name: "Amazon Pay gift card ₹500", brand: "Amazon", category: "Amazon", type: "Voucher", value: 500, scoops: 1000, stock: 4000, redeemed: 2710, available: true },
  { id: "rw-5", name: "Amazon Pay gift card ₹2,000", brand: "Amazon", category: "Amazon", type: "Voucher", value: 2000, scoops: 4000, stock: 900, redeemed: 420, available: true },
  { id: "rw-6", name: "PVR INOX movie voucher", brand: "PVR INOX", category: "Movies", type: "Voucher", value: 400, scoops: 800, stock: 2600, redeemed: 1730, available: true },
  { id: "rw-7", name: "BookMyShow voucher ₹250", brand: "BookMyShow", category: "Movies", type: "Voucher", value: 250, scoops: 500, stock: 1500, redeemed: 610, available: true },
  { id: "rw-8", name: "Mixer grinder 750W", brand: "Bajaj", category: "White goods", type: "Product", value: 3200, scoops: 6400, stock: 140, redeemed: 96, available: true },
  { id: "rw-9", name: "Air cooler 55L", brand: "Symphony", category: "White goods", type: "Product", value: 8500, scoops: 17_000, stock: 0, redeemed: 58, available: false },
  { id: "rw-10", name: "32\" Smart LED TV", brand: "Samsung", category: "White goods", type: "Product", value: 14_500, scoops: 29_000, stock: 24, redeemed: 31, available: true },
  { id: "rw-11", name: "Myntra voucher ₹1,000", brand: "Myntra", category: "Fashion", type: "Voucher", value: 1000, scoops: 2000, stock: 1200, redeemed: 380, available: true },
  { id: "rw-12", name: "MakeMyTrip voucher ₹5,000", brand: "MakeMyTrip", category: "Travel", type: "Voucher", value: 5000, scoops: 10_000, stock: 300, redeemed: 44, available: true },
  { id: "rw-13", name: "HP fuel voucher ₹500", brand: "HP Pay", category: "Fuel", type: "Voucher", value: 500, scoops: 1000, stock: 2200, redeemed: 870, available: true },
  { id: "rw-14", name: "BigBasket voucher ₹500", brand: "BigBasket", category: "Grocery", type: "Voucher", value: 500, scoops: 1000, stock: 12, redeemed: 1190, available: true },
];

export type RuleGroup = "milestone" | "billing" | "stone";

export interface ScoopRule {
  id: string;
  group: RuleGroup;
  role: string;
  name: string;
  condition: string;
  scoops: number;
  active: boolean;
}

export const initialRules: ScoopRule[] = [
  { id: "r-1", group: "milestone", role: "CSO", name: "Milestone 1", condition: "50 placements in the month", scoops: 1000, active: true },
  { id: "r-2", group: "milestone", role: "CSO", name: "Milestone 2", condition: "100 placements in the month", scoops: 2500, active: true },
  { id: "r-3", group: "milestone", role: "CSO", name: "Milestone 3", condition: "150 placements in the month", scoops: 5000, active: true },
  { id: "r-4", group: "milestone", role: "RSSM", name: "Milestone 1", condition: "10 placements in the month", scoops: 1000, active: true },
  { id: "r-5", group: "milestone", role: "RSSM", name: "Milestone 2", condition: "18 placements in the month", scoops: 2500, active: true },
  { id: "r-6", group: "milestone", role: "RSSM", name: "Milestone 3", condition: "25 placements in the month", scoops: 5000, active: true },
  { id: "r-7", group: "milestone", role: "BDA", name: "Milestone 1", condition: "40 placements in the month", scoops: 1000, active: true },
  { id: "r-8", group: "milestone", role: "BDA", name: "Milestone 2", condition: "85 placements in the month", scoops: 2500, active: true },
  { id: "r-9", group: "milestone", role: "BDA", name: "Milestone 3", condition: "125 placements in the month", scoops: 5000, active: true },
  { id: "r-10", group: "billing", role: "RSSM", name: "₹10K billing bonus", condition: "Outlet billed ₹10,000 or more", scoops: 400, active: true },
  { id: "r-11", group: "billing", role: "RSSM", name: "₹15K billing bonus", condition: "Outlet billed ₹15,000 or more", scoops: 700, active: true },
  { id: "r-12", group: "billing", role: "All roles", name: "₹8K & above billing", condition: "Outlet billed ₹8,000 or more", scoops: 200, active: true },
  { id: "r-13", group: "billing", role: "All roles", name: "Fast first bill", condition: "First bill within 15 days of placement", scoops: 100, active: false },
  { id: "r-14", group: "stone", role: "All roles", name: "Starter Stone", condition: "First 10 placements of the season", scoops: 1500, active: true },
  { id: "r-15", group: "stone", role: "All roles", name: "Billing Stone", condition: "80% of placements billed", scoops: 2000, active: true },
  { id: "r-16", group: "stone", role: "CSO · BDA", name: "Streak Stone", condition: "On weekly target 4 weeks in a row", scoops: 2500, active: true },
  { id: "r-17", group: "stone", role: "RSSM", name: "Value Stone", condition: "50% of placements billed ₹8K & above", scoops: 3000, active: true },
  { id: "r-18", group: "stone", role: "All roles", name: "Champion Stone", condition: "100% of a monthly target", scoops: 4000, active: true },
  { id: "r-19", group: "stone", role: "All roles", name: "Season Stone", condition: "100% of the season target", scoops: 5000, active: true },
  { id: "r-20", group: "stone", role: "All roles", name: "Full Set bonus", condition: "All six Scoop Stones unlocked", scoops: 10_000, active: true },
];

export type BroadcastStatus = "Sent" | "Scheduled" | "Draft";

export interface Broadcast {
  id: string;
  title: string;
  message: string;
  audience: string;
  channel: "Push" | "In-app" | "SMS";
  status: BroadcastStatus;
  date: string;
  reach: number;
  opened: number;
}

export const initialBroadcasts: Broadcast[] = [
  { id: "b-7", title: "Year-end sprint: double Scoops on ₹8K+ bills", message: "Every outlet billed ₹8,000 or more between 20 and 31 Dec earns double Scoops.", audience: "All users", channel: "Push", status: "Scheduled", date: "Sat, 19 Dec, 09:00", reach: 4812, opened: 0 },
  { id: "b-6", title: "3,580 outlets placed but not billed", message: "Check your unbilled list and follow up with distributors this week.", audience: "All ASMs", channel: "Push", status: "Sent", date: "Mon, 14 Dec, 10:00", reach: 52, opened: 47 },
  { id: "b-5", title: "New in the catalogue: white goods", message: "TVs, coolers and mixer grinders are now available to redeem.", audience: "All users", channel: "In-app", status: "Sent", date: "Thu, 10 Dec, 12:30", reach: 4806, opened: 3310 },
  { id: "b-4", title: "League update: Bade Sahab takes the lead", message: "Bade Sahab leads the ASM league at 95% average achievement.", audience: "All ASMs", channel: "In-app", status: "Sent", date: "Mon, 7 Dec, 09:30", reach: 52, opened: 50 },
  { id: "b-3", title: "December targets are live", message: "Your December placement targets are now visible on your home screen.", audience: "All users", channel: "Push", status: "Sent", date: "Tue, 1 Dec, 09:00", reach: 4798, opened: 3902 },
  { id: "b-2", title: "East region: billing follow-up drive", message: "East has the highest share of unbilled outlets. Close them out by Friday.", audience: "East region", channel: "SMS", status: "Sent", date: "Fri, 27 Nov, 11:00", reach: 812, opened: 0 },
  { id: "b-1", title: "January kick-off message", message: "Draft for the January kick-off. Add final targets before sending.", audience: "All users", channel: "Push", status: "Draft", date: "Not scheduled", reach: 0, opened: 0 },
];

export type LedgerType = "Earned" | "Redeemed" | "Adjustment";

export interface LedgerEntry {
  id: string;
  date: string;
  user: string;
  role: string;
  region: string;
  type: LedgerType;
  description: string;
  scoops: number;
}

export const initialLedger: LedgerEntry[] = [
  { id: "tx-9014", date: "15 Dec 2026", user: "Pooja Mishra", role: "CSO", region: "West", type: "Earned", description: "Milestone 3 · 150 placements", scoops: 5000 },
  { id: "tx-9013", date: "15 Dec 2026", user: "Imran Shaikh", role: "CSO", region: "West", type: "Redeemed", description: "Amazon Pay gift card ₹2,000", scoops: -4000 },
  { id: "tx-9012", date: "15 Dec 2026", user: "Sneha Patil", role: "RSSM", region: "South 1", type: "Earned", description: "₹15K billing bonus · 6 outlets", scoops: 4200 },
  { id: "tx-9011", date: "14 Dec 2026", user: "Ravi Kumar", role: "RSSM", region: "North 1", type: "Earned", description: "Billing Stone unlocked", scoops: 2000 },
  { id: "tx-9010", date: "14 Dec 2026", user: "Kiran Pillai", role: "CSO", region: "South 2", type: "Redeemed", description: "Swiggy voucher ₹250 × 4", scoops: -2000 },
  { id: "tx-9009", date: "14 Dec 2026", user: "Arjun Verma", role: "BDA", region: "East", type: "Adjustment", description: "Correction: duplicate placement reversed", scoops: -1000 },
  { id: "tx-9008", date: "13 Dec 2026", user: "Deepak Joshi", role: "RSSM", region: "North 2", type: "Earned", description: "Milestone 1 · 10 placements", scoops: 1000 },
  { id: "tx-9007", date: "13 Dec 2026", user: "Fatima Khan", role: "CSO", region: "West", type: "Redeemed", description: "Mixer grinder 750W", scoops: -6400 },
  { id: "tx-9006", date: "12 Dec 2026", user: "Suresh Naidu", role: "BDA", region: "South 1", type: "Earned", description: "Milestone 2 · 85 placements", scoops: 2500 },
  { id: "tx-9005", date: "12 Dec 2026", user: "Divya Sharma", role: "CSO", region: "North 1", type: "Earned", description: "₹8K & above billing · 11 outlets", scoops: 2200 },
  { id: "tx-9004", date: "11 Dec 2026", user: "Nikhil Bose", role: "CSO", region: "East", type: "Redeemed", description: "PVR INOX movie voucher × 2", scoops: -1600 },
  { id: "tx-9003", date: "11 Dec 2026", user: "Asha Gowda", role: "RSSM", region: "South 2", type: "Adjustment", description: "Goodwill credit approved by HO", scoops: 500 },
  { id: "tx-9002", date: "10 Dec 2026", user: "Rahul Chauhan", role: "BDA", region: "North 2", type: "Earned", description: "Champion Stone unlocked", scoops: 4000 },
  { id: "tx-9001", date: "10 Dec 2026", user: "Tanvi Desai", role: "CSO", region: "West", type: "Redeemed", description: "Zomato voucher ₹500 × 3", scoops: -3000 },
];

export const initialSettings = {
  programmeName: "SCOOP CLUB",
  seasonName: "Mission KWIL ke Dhurandhars",
  seasonStart: "2026-09-01",
  seasonEnd: "2027-03-31",
  seasonPlan: 51_000,
  uploadDays: "Tuesday and Friday",
  uploadTime: "10:30",
  language: "English",
  unbilledAlertDays: 15,
  lowAchievementAlert: 60,
  emailDigest: true,
  uploadAlerts: true,
  liabilityAlerts: true,
  redemptionOtp: true,
  adminName: "HO Sales Excellence",
  adminEmail: "sales.excellence@scoopclub.example",
};

export type Settings = typeof initialSettings;
