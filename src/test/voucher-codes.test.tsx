import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as XLSX from "xlsx";

import { maskVoucherCode } from "@/lib/format";
import { initialRewards, initialVoucherCodes } from "@/lib/mock-data";
import { StoreProvider, useStore } from "@/lib/store";
import {
  applyParsedVoucherCodesUpload,
  buildVoucherCodesTemplateRows,
  parseVoucherCodesUploadBuffer,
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
  XLSX.utils.book_append_sheet(wb, sheet, "Template");
  return XLSX.write(wb, { type: "array", bookType: "xlsx" }) as Uint8Array;
}

function VoucherRedeemProbe() {
  const { rewards, voucherCodes, users, redeemVoucherReward, voucherRedemptions } = useStore();
  const rw101 = rewards.find((r) => r.id === "RW-101")!;
  const unusedCount = voucherCodes.filter(
    (vc) => vc.rewardId === "RW-101" && vc.status === "Unused",
  ).length;
  const usedCount = voucherCodes.filter(
    (vc) => vc.rewardId === "RW-101" && vc.status === "Used",
  ).length;

  return (
    <div>
      <span data-testid="rw101-stock">{rw101.stock}</span>
      <span data-testid="rw101-unused">{unusedCount}</span>
      <span data-testid="rw101-used">{usedCount}</span>
      <span data-testid="latest-masked">
        {maskVoucherCode(voucherRedemptions[0]?.voucherCode ?? "")}
      </span>
      <button
        type="button"
        onClick={() => {
          const user = users.find((u) => u.role === "RSSM")!;
          redeemVoucherReward({
            userId: user.id,
            rewardId: "RW-101",
            redemptionDate: "2027-01-10",
          });
        }}
      >
        Redeem RW-101
      </button>
    </div>
  );
}

describe("Voucher codes upload, masking & redemption", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("valid file adds codes and raises voucher unused stock", () => {
    const rw107 = initialRewards.find((r) => r.id === "RW-107")!;
    const rows = buildVoucherCodesTemplateRows();
    const buffer = makeWorkbookBuffer(rows);
    const parsed = parseVoucherCodesUploadBuffer(buffer, initialVoucherCodes, "2026-12-31");

    expect(parsed.missingColumns).toEqual([]);
    expect(parsed.errors).toEqual([]);
    expect(parsed.validRows).toHaveLength(2);

    const applied = applyParsedVoucherCodesUpload({
      parseResult: parsed,
      reward: rw107,
      fileName: "rst-codes.xlsx",
      fileSizeLabel: "9 KB",
      uploadedBy: "HO Admin",
      dateLabel: "Thu, 31 Dec, 12:35",
      voucherCodes: initialVoucherCodes,
    });

    expect(applied.addedCount).toBe(2);
    expect(applied.uploadRecord.type).toBe("Voucher Codes");
    const newUnused = applied.nextVoucherCodes.filter(
      (vc) => vc.rewardId === "RW-107" && vc.status === "Unused",
    ).length;
    const oldUnused = initialVoucherCodes.filter(
      (vc) => vc.rewardId === "RW-107" && vc.status === "Unused",
    ).length;
    expect(newUnused).toBe(oldUnused + 2);
  });

  it("rejects duplicate codes (in file or already loaded), blank codes, and expired dates", () => {
    const existingCode = initialVoucherCodes[0]!.code;
    const buffer = makeWorkbookBuffer([
      { code: "", "expiry date": "2027-06-30" },
      { code: "NEW-CODE-82K1", "expiry date": "2027-06-30" },
      { code: "new-code-82k1", "expiry date": "2027-06-30" },
      { code: existingCode, "expiry date": "2027-06-30" },
      { code: "EXP-CODE-9910", "expiry date": "2026-01-01" },
    ]);

    const parsed = parseVoucherCodesUploadBuffer(buffer, initialVoucherCodes, "2026-12-31");
    expect(parsed.totalRows).toBe(5);
    expect(parsed.validRows).toHaveLength(1);
    expect(parsed.validRows[0]?.code).toBe("NEW-CODE-82K1");
    expect(parsed.errors).toHaveLength(4);
    expect(maskVoucherCode("SWG-ABCD-82K1")).toBe("SWG-****-82K1");
  });

  it("redeeming a voucher assigns the next unused code, marks it used, and decreases stock by 1", () => {
    render(
      <StoreProvider>
        <VoucherRedeemProbe />
      </StoreProvider>,
    );

    const beforeStock = Number(screen.getByTestId("rw101-stock").textContent);
    const beforeUsed = Number(screen.getByTestId("rw101-used").textContent);

    fireEvent.click(screen.getByRole("button", { name: "Redeem RW-101" }));

    const afterStock = Number(screen.getByTestId("rw101-stock").textContent);
    const afterUsed = Number(screen.getByTestId("rw101-used").textContent);

    expect(afterStock).toBe(beforeStock - 1);
    expect(afterUsed).toBe(beforeUsed + 1);
    expect(screen.getByTestId("latest-masked").textContent).toMatch(/^AMZ-\*{4}-/);
  });
});
