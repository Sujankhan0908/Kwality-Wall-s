import { describe, expect, it } from "vitest";

import {
  calculatePlacementScoops,
  formatCompact,
  formatScoopRate,
  rupeesToScoops,
  scoopsToRupees,
} from "@/lib/format";

describe("Scoops conversion", () => {
  it("values 1 Scoop at ₹1 by default and scales rupees by Scoop value", () => {
    expect(scoopsToRupees(1)).toBe(1);
    expect(rupeesToScoops(500)).toBe(500);
    expect(formatScoopRate()).toBe("1 Scoop = ₹1");
    expect(scoopsToRupees(10, 2)).toBe(20);
    expect(rupeesToScoops(20, 2)).toBe(10);
    expect(formatScoopRate(2)).toBe("1 Scoop = ₹2");
  });

  it("shows large amounts in lakh and crore", () => {
    expect(formatCompact(18_600_000)).toBe("1.86 Cr");
    expect(formatCompact(3_650_000)).toBe("36.5 L");
  });

  it("calculates placement Scoops with floor rounding", () => {
    expect(calculatePlacementScoops(100, 1)).toBe(100);
    expect(calculatePlacementScoops(300, 3)).toBe(100);
    expect(calculatePlacementScoops(10, 3)).toBe(3);
    expect(calculatePlacementScoops(0, 3)).toBe(0);
  });
});
