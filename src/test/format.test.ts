import { describe, expect, it } from "vitest";

import { formatCompact, formatScoopRate, rupeesToScoops, scoopsToRupees } from "@/lib/format";

describe("Scoops conversion", () => {
  it("values 1 Scoop at ₹1 by default", () => {
    expect(scoopsToRupees(1)).toBe(1);
    expect(rupeesToScoops(500)).toBe(500);
    expect(formatScoopRate()).toBe("1 Scoop = ₹1");
    expect(scoopsToRupees(10, 2)).toBe(5);
  });

  it("shows large amounts in lakh and crore", () => {
    expect(formatCompact(18_600_000)).toBe("1.86 Cr");
    expect(formatCompact(3_650_000)).toBe("36.5 L");
  });
});
