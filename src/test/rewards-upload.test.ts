import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";

import { initialRewards } from "@/lib/mock-data";
import {
  applyParsedRewardsUpload,
  buildRewardsTemplateRows,
  parseRewardsUploadBuffer,
} from "@/lib/upload-parser";

function makeWorkbookBuffer(rows: Record<string, unknown>[]): Uint8Array {
  const sheet = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, "Template");
  return XLSX.write(wb, { type: "array", bookType: "xlsx" }) as Uint8Array;
}

describe("Rewards Catalogue bulk upload", () => {
  it("parses and adds valid new rewards from the template and logs an upload record", () => {
    const rows = buildRewardsTemplateRows();
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r["type"])).toEqual(["Voucher", "Physical gift"]);

    const buffer = makeWorkbookBuffer(rows);
    const parsed = parseRewardsUploadBuffer(buffer, initialRewards);

    expect(parsed.missingColumns).toEqual([]);
    expect(parsed.errors).toEqual([]);
    expect(parsed.totalRows).toBe(2);
    expect(parsed.validRows).toHaveLength(2);
    expect(parsed.newRewardsCount).toBe(2);
    expect(parsed.updatedRewardsCount).toBe(0);

    const applied = applyParsedRewardsUpload({
      parseResult: parsed,
      fileName: "rewards-batch.xlsx",
      fileSizeLabel: "14 KB",
      uploadedBy: "HO Admin",
      dateLabel: "Thu, 31 Dec, 12:30",
      rewards: initialRewards,
    });

    expect(applied.addedCount).toBe(2);
    expect(applied.updatedCount).toBe(0);
    expect(applied.nextRewards).toHaveLength(initialRewards.length + 2);
    expect(applied.nextRewards[0]?.name).toBe("Kwality Wall's Insulated Flask");
    expect(applied.nextRewards[1]?.name).toBe("Flipkart Gift Voucher ₹500");
    expect(applied.uploadRecord.type).toBe("Rewards");
    expect(applied.uploadRecord.successfulRecords).toBe(2);
    expect(applied.uploadRecord.status).toBe("Completed");
  });

  it("updates an existing reward when reward ID matches and preserves redeemed count", () => {
    const target = initialRewards.find((r) => r.category === "Physical gift")!;
    const voucherTarget = initialRewards.find((r) => r.category === "Voucher")!;
    const buffer = makeWorkbookBuffer([
      {
        "reward ID": target.id,
        name: `${target.name} Updated`,
        description: "Updated reward description",
        type: target.category,
        "Scoops price": target.scoops + 100,
        stock: 99,
        status: "Inactive",
      },
      {
        "reward ID": voucherTarget.id,
        name: `${voucherTarget.name} Updated`,
        description: "Updated voucher description",
        type: "Voucher",
        "Scoops price": voucherTarget.scoops + 50,
        stock: 9999,
        status: "Active",
      },
    ]);

    const parsed = parseRewardsUploadBuffer(buffer, initialRewards);
    expect(parsed.errors).toEqual([]);
    expect(parsed.newRewardsCount).toBe(0);
    expect(parsed.updatedRewardsCount).toBe(2);

    const applied = applyParsedRewardsUpload({
      parseResult: parsed,
      fileName: "rewards-update.xlsx",
      fileSizeLabel: "8 KB",
      uploadedBy: "HO Admin",
      dateLabel: "Thu, 31 Dec, 12:35",
      rewards: initialRewards,
    });

    expect(applied.addedCount).toBe(0);
    expect(applied.updatedCount).toBe(2);
    const updated = applied.nextRewards.find((r) => r.id === target.id)!;
    expect(updated.name).toBe(`${target.name} Updated`);
    expect(updated.scoops).toBe(target.scoops + 100);
    expect(updated.stock).toBe(99);
    expect(updated.status).toBe("Inactive");
    expect(updated.redeemed).toBe(target.redeemed);

    const updatedVoucher = applied.nextRewards.find((r) => r.id === voucherTarget.id)!;
    expect(updatedVoucher.stock).toBe(voucherTarget.stock);
  });

  it("reports errors for wrong type, negative/zero/decimal price, unknown ID, and duplicate names", () => {
    const buffer = makeWorkbookBuffer([
      {
        "reward ID": "",
        name: "Bad Type Reward",
        description: "Invalid category",
        type: "Electronics",
        "Scoops price": 500,
        stock: 10,
        status: "Active",
      },
      {
        "reward ID": "",
        name: "Negative Price Reward",
        description: "Negative scoops",
        type: "Voucher",
        "Scoops price": -250,
        stock: 10,
        status: "Active",
      },
      {
        "reward ID": "",
        name: "Decimal Price Reward",
        description: "Non-whole price",
        type: "Voucher",
        "Scoops price": 12.5,
        stock: 5,
        status: "Active",
      },
      {
        "reward ID": "RW-9999",
        name: "Unknown ID Reward",
        description: "Missing ID",
        type: "Physical gift",
        "Scoops price": 300,
        stock: 0,
        status: "Active",
      },
      {
        "reward ID": "",
        name: "Valid Reward",
        description: "First valid",
        type: "Voucher",
        "Scoops price": 200,
        stock: 0,
        status: "Active",
      },
      {
        "reward ID": "",
        name: "valid reward",
        description: "Duplicate name",
        type: "Voucher",
        "Scoops price": 250,
        stock: 5,
        status: "Active",
      },
    ]);

    const parsed = parseRewardsUploadBuffer(buffer, initialRewards);
    expect(parsed.totalRows).toBe(6);
    expect(parsed.validRows).toHaveLength(1);
    expect(parsed.validRows[0]?.name).toBe("Valid Reward");
    expect(parsed.errors.some((e) => e.field === "Type")).toBe(true);
    expect(parsed.errors.some((e) => e.field === "Scoops price" && e.row === 3)).toBe(true);
    expect(parsed.errors.some((e) => e.field === "Scoops price" && e.row === 4)).toBe(true);
    expect(parsed.errors.some((e) => e.field === "Reward ID" && e.row === 5)).toBe(true);
    expect(parsed.errors.some((e) => e.field === "Name" && e.row === 7)).toBe(true);
  });
});
