import { describe, expect, it } from "vitest";

import { formatCompact, rupeesToScoops, scoopsToRupees } from "@/lib/format";

describe("Scoops conversion", () => {
  it("values 2 Scoops at ₹1", () => {
    expect(scoopsToRupees(2)).toBe(1);
    expect(rupeesToScoops(500)).toBe(1000);
  });

  it("shows large amounts in lakh and crore", () => {
    expect(formatCompact(18_600_000)).toBe("1.86 Cr");
    expect(formatCompact(3_650_000)).toBe("36.5 L");
  });
});
