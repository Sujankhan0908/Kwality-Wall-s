import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as XLSX from "xlsx";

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

import { TeamPage } from "@/ho/pages/team-page";
import { initialLedger, initialMonthlyData, initialSeasons, initialUsers } from "@/lib/mock-data";
import { StoreProvider } from "@/lib/store";
import { applyParsedUpload, parseUploadBuffer } from "@/lib/upload-parser";

function makeWorkbookBuffer(rows: Record<string, unknown>[]): Uint8Array {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
  return new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer);
}

function renderTeamPage() {
  return render(
    <StoreProvider>
      <TeamPage search={{}} onSearchChange={() => {}} onReplaceSearch={() => {}} />
    </StoreProvider>,
  );
}

describe("HO Team & Users row click detail dialog", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("opens the user detail dialog with the clicked person's details", () => {
    renderTeamPage();

    const firstRow = screen.getAllByRole("row")[1]!;
    const expectedUser = initialUsers.find((u) => firstRow.textContent?.includes(u.empCode))!;
    expect(expectedUser).toBeDefined();

    fireEvent.click(firstRow);

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(expectedUser.name)).toBeTruthy();
    expect(dialog.textContent).toContain(expectedUser.empCode);
    expect(dialog.textContent).toContain("Reports to");
    expect(dialog.textContent).toContain("Month-by-month placements");
    expect(dialog.textContent).toContain(`${expectedUser.stonesUnlocked ?? 0}/3`);
    expect(within(dialog).getByRole("button", { name: "Edit" })).toBeTruthy();
  });

  it("does not open the user detail dialog when clicking the row actions menu button", () => {
    renderTeamPage();

    const firstRow = screen.getAllByRole("row")[1]!;
    const expectedUser = initialUsers.find((u) => firstRow.textContent?.includes(u.empCode))!;
    const actionButton = within(firstRow).getByRole("button", {
      name: `Actions for ${expectedUser.name}`,
    });

    fireEvent.click(actionButton);

    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("Bulk user upload parser & validator", () => {
  const sampleBda = initialUsers.find((u) => u.role === "BDA")!;
  const sampleRssm = initialUsers.find((u) => u.role === "RSSM")!;
  const sampleAsm = initialUsers.find((u) => u.role === "ASM")!;

  it("1. valid file adds new Pending users with empty active-season targets and placements", () => {
    const buf = makeWorkbookBuffer([
      {
        "employee code": "KW99101",
        name: "Riya Kapoor",
        mobile: "9811112233",
        email: "riya@example.com",
        role: "RSSM",
        region: sampleBda.region,
        area: sampleBda.territory,
        reportsTo: sampleBda.empCode,
      },
    ]);

    const parsed = parseUploadBuffer(buf, "Participants", initialUsers);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.newUsersCount).toBe(1);
    expect(parsed.updatedUsersCount).toBe(0);

    const activeSeason = initialSeasons.find((s) => s.status === "Active");
    const applied = applyParsedUpload({
      parseResult: parsed,
      fileName: "users.xlsx",
      fileSizeLabel: "10 KB",
      uploadedBy: "HO Admin",
      dateLabel: "30 Dec 2026, 17:00",
      users: initialUsers,
      ledger: initialLedger,
      monthlyData: initialMonthlyData,
      activeSeasonMonths: activeSeason?.months,
    });

    expect(applied.addedCount).toBe(1);
    expect(applied.updatedCount).toBe(0);
    const created = applied.nextUsers.find((u) => u.empCode === "KW99101")!;
    expect(created).toBeDefined();
    expect(created.status).toBe("Pending");
    expect(created.monthlyTargets["2027-01"]).toBe(0);
    expect(created.monthlyPlacements["2027-01"]).toBe(0);
  });

  it("2. duplicate mobile within file or against existing user shows an error", () => {
    const buf = makeWorkbookBuffer([
      {
        "employee code": "KW99102",
        name: "User One",
        mobile: "9822223344",
        role: "RSSM",
        region: sampleBda.region,
        area: sampleBda.territory,
        reportsTo: sampleBda.empCode,
      },
      {
        "employee code": "KW99103",
        name: "User Two",
        mobile: "9822223344",
        role: "RSSM",
        region: sampleBda.region,
        area: sampleBda.territory,
        reportsTo: sampleBda.empCode,
      },
    ]);

    const parsed = parseUploadBuffer(buf, "Participants", initialUsers);
    expect(parsed.validRows).toHaveLength(1);
    expect(
      parsed.errors.some((e) => e.field === "mobile" && /Duplicate mobile/i.test(e.description)),
    ).toBe(true);
  });

  it("3. wrong reportsTo level shows an error", () => {
    const buf = makeWorkbookBuffer([
      {
        "employee code": "KW99104",
        name: "Invalid Manager User",
        mobile: "9833334455",
        role: "RSSM",
        region: sampleAsm.region,
        area: sampleAsm.territory,
        reportsTo: sampleAsm.empCode, // RSSM cannot report directly to ASM
      },
    ]);

    const parsed = parseUploadBuffer(buf, "Participants", initialUsers);
    expect(parsed.validRows).toHaveLength(0);
    expect(
      parsed.errors.some(
        (e) => e.field === "reportsTo" && /Invalid reportsTo level/i.test(e.description),
      ),
    ).toBe(true);
  });

  it("4. same employee code updates the existing user", () => {
    const buf = makeWorkbookBuffer([
      {
        "employee code": sampleRssm.empCode,
        name: `${sampleRssm.name} Updated`,
        mobile: "9844445566",
        role: "RSSM",
        region: sampleRssm.region,
        area: "New Area",
        reportsTo: sampleRssm.reportsTo,
      },
    ]);

    const parsed = parseUploadBuffer(buf, "Participants", initialUsers);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.newUsersCount).toBe(0);
    expect(parsed.updatedUsersCount).toBe(1);

    const applied = applyParsedUpload({
      parseResult: parsed,
      fileName: "update.xlsx",
      fileSizeLabel: "8 KB",
      uploadedBy: "HO Admin",
      dateLabel: "30 Dec 2026, 17:05",
      users: initialUsers,
      ledger: initialLedger,
      monthlyData: initialMonthlyData,
    });

    expect(applied.addedCount).toBe(0);
    expect(applied.updatedCount).toBe(1);
    const updated = applied.nextUsers.find((u) => u.empCode === sampleRssm.empCode)!;
    expect(updated.name).toBe(`${sampleRssm.name} Updated`);
    expect(updated.mobile).toBe("9844445566");
    expect(updated.territory).toBe("New Area");
  });
});
