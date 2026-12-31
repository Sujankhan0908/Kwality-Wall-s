import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as XLSX from "xlsx";

import { initialUploads, initialUsers } from "@/lib/mock-data";
import { STORE_STORAGE_KEY, StoreProvider, useStore } from "@/lib/store";
import {
  applyParsedUpload,
  buildTemplateRows,
  parseAutoDetectedUploadBuffer,
  parseUploadBuffer,
} from "@/lib/upload-parser";

const memoryStorage = (() => {
  let store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store = new Map();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  } satisfies Storage;
})();

if (typeof window.localStorage?.getItem !== "function") {
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: memoryStorage,
  });
}

function makeWorkbookBuffer(rows: Record<string, unknown>[]): Uint8Array {
  const sheet = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, "Sheet1");
  return XLSX.write(wb, { type: "array", bookType: "xlsx" }) as Uint8Array;
}

function StorePersistenceProbe() {
  const { uploads, setUploads, resetDemoData } = useStore();
  return (
    <div>
      <span data-testid="upload-count">{uploads.length}</span>
      <span data-testid="first-upload-file">{uploads[0]?.file ?? ""}</span>
      <button
        type="button"
        onClick={() =>
          setUploads((prev) => [
            {
              id: "up-test-1",
              file: "persisted-test.xlsx",
              type: "Monthly Targets",
              monthKey: "2026-12",
              uploadedBy: "HO Sales Excellence",
              date: "Wed, 30 Dec, 12:55",
              fileSize: "12 KB",
              records: 3,
              successfulRecords: 3,
              users: 3,
              errors: 0,
              status: "Completed",
              validationErrors: [],
            },
            ...prev,
          ])
        }
      >
        Add upload
      </button>
      <button type="button" onClick={resetDemoData}>
        Reset demo
      </button>
    </div>
  );
}

describe("Browser Data Uploads, Roll-ups, Persistence & Reset", () => {
  const refNow = new Date("2026-12-30T10:00:00");

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("1. parses valid .xlsx Monthly Achievements, rolls up BDA & CSO, and credits ledger Scoops", () => {
    const rssm = initialUsers.find((u) => u.role === "RSSM")!;
    const parentBda = initialUsers.find((u) => u.empCode === rssm.reportsTo)!;
    const parentCso = initialUsers.find((u) => u.empCode === parentBda.reportsTo)!;

    const prevRssmDec = rssm.monthlyPlacements["2026-12"] ?? 0;
    const prevBdaDec = parentBda.monthlyPlacements["2026-12"] ?? 0;
    const prevCsoDec = parentCso.monthlyPlacements["2026-12"] ?? 0;

    const buffer = makeWorkbookBuffer([
      { "employee code": rssm.empCode, month: "2026-12", placements: prevRssmDec + 10 },
    ]);

    const parsed = parseUploadBuffer(buffer, "Monthly Achievements", initialUsers, refNow);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.validRows).toHaveLength(1);

    const applied = applyParsedUpload({
      parseResult: parsed,
      fileName: "dec-achievements.xlsx",
      fileSizeLabel: "10 KB",
      uploadedBy: "HO Sales Excellence",
      dateLabel: "Wed, 30 Dec, 12:55",
      users: initialUsers,
      ledger: [],
      monthlyData: {},
    });

    const nextRssm = applied.nextUsers.find((u) => u.empCode === rssm.empCode)!;
    const nextBda = applied.nextUsers.find((u) => u.empCode === parentBda.empCode)!;
    const nextCso = applied.nextUsers.find((u) => u.empCode === parentCso.empCode)!;

    expect(nextRssm.monthlyPlacements["2026-12"]).toBe(prevRssmDec + 10);
    expect(nextBda.monthlyPlacements["2026-12"]).toBe(prevBdaDec + 10);
    expect(nextCso.monthlyPlacements["2026-12"]).toBe(prevCsoDec + 10);
    expect(
      applied.nextLedger.some(
        (e) =>
          e.empCode === rssm.empCode &&
          e.type === "Placement credit" &&
          e.scoops === prevRssmDec + 10 &&
          e.reference === `PLC-2026-12-${prevRssmDec + 10}`,
      ),
    ).toBe(true);
    expect(applied.uploadRecord.status).toBe("Completed");
  });

  it("2. detects unknown employee code, wrong role, duplicate code, and non-numeric values", () => {
    const rssm = initialUsers.find((u) => u.role === "RSSM")!;
    const bda = initialUsers.find((u) => u.role === "BDA")!;

    const buffer = makeWorkbookBuffer([
      { "employee code": "KW99999", month: "2026-12", target: 30 },
      { "employee code": bda.empCode, month: "2026-12", target: 40 },
      { "employee code": rssm.empCode, month: "2026-12", target: "abc" },
      { "employee code": rssm.empCode, month: "2026-12", target: 35 },
    ]);

    const parsed = parseUploadBuffer(buffer, "Monthly Targets", initialUsers, refNow);
    expect(parsed.validRows).toHaveLength(0);
    expect(parsed.errors.some((e) => e.description.includes("Unknown employee code"))).toBe(true);
    expect(parsed.errors.some((e) => e.description.includes("Only RSSM rows allowed"))).toBe(true);
    expect(parsed.errors.some((e) => e.description.includes("Non-numeric"))).toBe(true);
    expect(parsed.errors.some((e) => e.description.includes("Duplicate entry"))).toBe(true);
  });

  it("3. rejects locked months outside current and previous month", () => {
    const rssm = initialUsers.find((u) => u.role === "RSSM")!;
    const buffer = makeWorkbookBuffer([
      { "employee code": rssm.empCode, month: "2026-09", target: 30 },
      { "employee code": rssm.empCode, month: "2027-01", target: 32 },
    ]);

    const parsed = parseUploadBuffer(buffer, "Monthly Targets", initialUsers, refNow);
    expect(parsed.validRows).toHaveLength(0);
    expect(parsed.errors.filter((e) => e.description.includes("is locked"))).toHaveLength(2);
  });

  it("4 & 5. persists store changes across reload and resets to seed on Reset demo data", () => {
    const { unmount } = render(
      <StoreProvider>
        <StorePersistenceProbe />
      </StoreProvider>,
    );

    expect(screen.getByTestId("upload-count")).toHaveTextContent(String(initialUploads.length));
    fireEvent.click(screen.getByRole("button", { name: "Add upload" }));
    expect(screen.getByTestId("first-upload-file")).toHaveTextContent("persisted-test.xlsx");
    expect(window.localStorage.getItem(STORE_STORAGE_KEY)).toContain("persisted-test.xlsx");

    // Simulate page reload by unmounting and remounting StoreProvider
    unmount();
    render(
      <StoreProvider>
        <StorePersistenceProbe />
      </StoreProvider>,
    );

    expect(screen.getByTestId("upload-count")).toHaveTextContent(String(initialUploads.length + 1));
    expect(screen.getByTestId("first-upload-file")).toHaveTextContent("persisted-test.xlsx");

    // Reset restores initial seed and clears localStorage key
    fireEvent.click(screen.getByRole("button", { name: "Reset demo" }));
    expect(screen.getByTestId("upload-count")).toHaveTextContent(String(initialUploads.length));
  });

  it("6. generates 3 example rows for each upload template type", () => {
    expect(buildTemplateRows("Participants", initialUsers)).toHaveLength(3);
    expect(buildTemplateRows("Monthly Targets", initialUsers)).toHaveLength(3);
    expect(buildTemplateRows("Monthly Achievements", initialUsers)).toHaveLength(3);
  });

  it("7. uploading the same or unchanged achievement file twice creates zero duplicate ledger transactions", () => {
    const rssm = initialUsers.find((u) => u.role === "RSSM")!;
    const currentDec = rssm.monthlyPlacements["2026-12"] ?? 0;

    // Upload unchanged value
    const unchangedBuf = makeWorkbookBuffer([
      { "employee code": rssm.empCode, month: "2026-12", placements: currentDec },
    ]);
    const parsedUnchanged = parseUploadBuffer(
      unchangedBuf,
      "Monthly Achievements",
      initialUsers,
      refNow,
    );
    const appliedUnchanged = applyParsedUpload({
      parseResult: parsedUnchanged,
      fileName: "unchanged.xlsx",
      fileSizeLabel: "8 KB",
      uploadedBy: "HO Sales Excellence",
      dateLabel: "Wed, 30 Dec, 13:00",
      users: initialUsers,
      ledger: [],
      monthlyData: {},
    });
    expect(appliedUnchanged.nextLedger).toHaveLength(0);

    // Upload +6 once, then upload exact same file again
    const higherBuf = makeWorkbookBuffer([
      { "employee code": rssm.empCode, month: "2026-12", placements: currentDec + 6 },
    ]);
    const firstParse = parseUploadBuffer(higherBuf, "Monthly Achievements", initialUsers, refNow);
    const firstApply = applyParsedUpload({
      parseResult: firstParse,
      fileName: "dec-plus-6.xlsx",
      fileSizeLabel: "8 KB",
      uploadedBy: "HO Sales Excellence",
      dateLabel: "Wed, 30 Dec, 13:01",
      users: initialUsers,
      ledger: [],
      monthlyData: {},
    });
    const countAfterFirst = firstApply.nextLedger.length;
    expect(countAfterFirst).toBeGreaterThan(0);

    const secondParse = parseUploadBuffer(
      higherBuf,
      "Monthly Achievements",
      firstApply.nextUsers,
      refNow,
    );
    const secondApply = applyParsedUpload({
      parseResult: secondParse,
      fileName: "dec-plus-6.xlsx",
      fileSizeLabel: "8 KB",
      uploadedBy: "HO Sales Excellence",
      dateLabel: "Wed, 30 Dec, 13:02",
      users: firstApply.nextUsers,
      ledger: firstApply.nextLedger,
      monthlyData: firstApply.nextMonthlyData,
    });
    expect(secondApply.nextLedger).toHaveLength(countAfterFirst);
  });

  it("8. re-uploading replaces that month's Placement credit (no double credit) using 1:1 RSSM and 3:1 BDA/CSO", () => {
    // Pick an RSSM with < 50 season placements so +50 crosses Stone 1 (50 placements)
    const rssm =
      initialUsers.find((u) => u.role === "RSSM" && (u.stonesUnlocked ?? 0) === 0) ??
      initialUsers.find((u) => u.role === "RSSM")!;
    const parentBda = initialUsers.find((u) => u.empCode === rssm.reportsTo)!;
    const parentCso = initialUsers.find((u) => u.empCode === parentBda.reportsTo)!;

    const baseDec = rssm.monthlyPlacements["2026-12"] ?? 0;
    const baseBdaDec = parentBda.monthlyPlacements["2026-12"] ?? 0;
    const baseCsoDec = parentCso.monthlyPlacements["2026-12"] ?? 0;

    // Step A: +10 placements
    const buf1 = makeWorkbookBuffer([
      { "employee code": rssm.empCode, month: "2026-12", placements: baseDec + 10 },
    ]);
    const res1 = applyParsedUpload({
      parseResult: parseUploadBuffer(buf1, "Monthly Achievements", initialUsers, refNow),
      fileName: "step1.xlsx",
      fileSizeLabel: "8 KB",
      uploadedBy: "HO Sales Excellence",
      dateLabel: "Wed, 30 Dec, 13:05",
      users: initialUsers,
      ledger: [],
      monthlyData: {},
    });

    expect(
      res1.nextLedger.find((e) => e.empCode === rssm.empCode && e.type === "Placement credit")
        ?.scoops,
    ).toBe(baseDec + 10); // RSSM 1:1
    expect(
      res1.nextLedger.find((e) => e.empCode === parentBda.empCode && e.type === "Placement credit")
        ?.scoops,
    ).toBe(Math.floor((baseBdaDec + 10) / 3)); // BDA 3:1
    expect(
      res1.nextLedger.find((e) => e.empCode === parentCso.empCode && e.type === "Placement credit")
        ?.scoops,
    ).toBe(Math.floor((baseCsoDec + 10) / 3)); // CSO 3:1

    // Step B: Overwrite to +18 placements (replaces month row, no double credit)
    const buf2 = makeWorkbookBuffer([
      { "employee code": rssm.empCode, month: "2026-12", placements: baseDec + 18 },
    ]);
    const res2 = applyParsedUpload({
      parseResult: parseUploadBuffer(buf2, "Monthly Achievements", res1.nextUsers, refNow),
      fileName: "step2.xlsx",
      fileSizeLabel: "8 KB",
      uploadedBy: "HO Sales Excellence",
      dateLabel: "Wed, 30 Dec, 13:06",
      users: res1.nextUsers,
      ledger: res1.nextLedger,
      monthlyData: res1.nextMonthlyData,
    });

    const rssmMonthCredits = res2.nextLedger.filter(
      (e) => e.empCode === rssm.empCode && e.type === "Placement credit",
    );
    expect(rssmMonthCredits).toHaveLength(1);
    expect(rssmMonthCredits[0]?.scoops).toBe(baseDec + 18);
    expect(rssmMonthCredits[0]?.reference).toBe(`PLC-2026-12-${baseDec + 18}`);

    const bdaMonthCredits = res2.nextLedger.filter(
      (e) => e.empCode === parentBda.empCode && e.type === "Placement credit",
    );
    expect(bdaMonthCredits).toHaveLength(1);
    expect(bdaMonthCredits[0]?.scoops).toBe(Math.floor((baseBdaDec + 18) / 3));
  });

  it("9. gives 300, 100 and 100 Scoops (500 total) for 3 RSSMs (100, 120, 80) under 1 BDA under 1 CSO", () => {
    const emptyMonths = { "2026-11": 0, "2026-12": 0 };
    const cso = {
      ...initialUsers.find((u) => u.role === "CSO / SE / CSE")!,
      id: "t-cso",
      empCode: "T-CSO-1",
      reportsTo: "T-ASM-1",
      monthlyTargets: { ...emptyMonths },
      monthlyPlacements: { ...emptyMonths },
      placed: 0,
      seasonPlaced: 0,
      stonesUnlocked: 0,
      scoops: 0,
    };
    const bda = {
      ...initialUsers.find((u) => u.role === "BDA")!,
      id: "t-bda",
      empCode: "T-BDA-1",
      reportsTo: "T-CSO-1",
      monthlyTargets: { ...emptyMonths },
      monthlyPlacements: { ...emptyMonths },
      placed: 0,
      seasonPlaced: 0,
      stonesUnlocked: 0,
      scoops: 0,
    };
    const rssmBase = initialUsers.find((u) => u.role === "RSSM")!;
    const r1 = {
      ...rssmBase,
      id: "t-r1",
      empCode: "T-R-1",
      reportsTo: "T-BDA-1",
      monthlyTargets: { ...emptyMonths },
      monthlyPlacements: { ...emptyMonths },
      placed: 0,
      seasonPlaced: 0,
      stonesUnlocked: 0,
      scoops: 0,
    };
    const r2 = { ...r1, id: "t-r2", empCode: "T-R-2" };
    const r3 = { ...r1, id: "t-r3", empCode: "T-R-3" };
    const team = [cso, bda, r1, r2, r3];

    const buf = makeWorkbookBuffer([
      { "employee code": "T-R-1", month: "2026-12", placements: 100 },
      { "employee code": "T-R-2", month: "2026-12", placements: 120 },
      { "employee code": "T-R-3", month: "2026-12", placements: 80 },
    ]);
    const parsed = parseUploadBuffer(buf, "Monthly Achievements", team, refNow);
    const applied = applyParsedUpload({
      parseResult: parsed,
      fileName: "team-300.xlsx",
      fileSizeLabel: "6 KB",
      uploadedBy: "HO Admin",
      dateLabel: "31 Dec 2026, 11:45",
      users: team,
      ledger: [],
      monthlyData: {},
    });

    const placementCredits = applied.nextLedger.filter((e) => e.type === "Placement credit");
    const rssmTotal = placementCredits
      .filter((e) => e.role === "RSSM")
      .reduce((s, e) => s + e.scoops, 0);
    const bdaTotal = placementCredits
      .filter((e) => e.role === "BDA")
      .reduce((s, e) => s + e.scoops, 0);
    const csoTotal = placementCredits
      .filter((e) => e.role === "CSO / SE / CSE")
      .reduce((s, e) => s + e.scoops, 0);

    expect(rssmTotal).toBe(300);
    expect(bdaTotal).toBe(100);
    expect(csoTotal).toBe(100);
    expect(rssmTotal + bdaTotal + csoTotal).toBe(500);
  });

  it("8. detects each template type, rejects unknown columns, and flags locked-month rows", () => {
    const rssm = initialUsers.find((u) => u.role === "RSSM")!;

    // Each template is detected correctly
    for (const type of ["Participants", "Monthly Targets", "Monthly Achievements"] as const) {
      const buf = makeWorkbookBuffer(buildTemplateRows(type, initialUsers));
      const detected = parseAutoDetectedUploadBuffer(buf, initialUsers, refNow);
      expect(detected.error).toBeNull();
      expect(detected.detectedType).toBe(type);
      expect(detected.parseResult?.type).toBe(type);
    }

    // Unknown columns are rejected with the exact message
    const unknownBuf = makeWorkbookBuffer([{ foo: "bar", baz: 123 }]);
    const unknownRes = parseAutoDetectedUploadBuffer(unknownBuf, initialUsers, refNow);
    expect(unknownRes.detectedType).toBeNull();
    expect(unknownRes.parseResult).toBeNull();
    expect(unknownRes.error).toBe("We couldn't tell what this file is. Use one of the templates.");

    // Locked-month rows show as errors while "Dec 2026" and "2026-11" succeed with monthCounts
    const multiMonthBuf = makeWorkbookBuffer([
      { "employee code": rssm.empCode, month: "Dec 2026", target: 40 },
      { "employee code": rssm.empCode, month: "2026-11", target: 35 },
      { "employee code": rssm.empCode, month: "2026-09", target: 20 }, // locked
    ]);
    const multiRes = parseAutoDetectedUploadBuffer(multiMonthBuf, initialUsers, refNow);
    expect(multiRes.detectedType).toBe("Monthly Targets");
    expect(multiRes.parseResult?.validRows).toHaveLength(2);
    expect(multiRes.parseResult?.errors).toHaveLength(1);
    expect(multiRes.parseResult?.errors[0]?.description).toMatch(/locked/i);
    expect(multiRes.parseResult?.monthCounts).toEqual({
      "2026-12": 1,
      "2026-11": 1,
    });
  });
});
