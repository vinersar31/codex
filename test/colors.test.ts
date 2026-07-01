import { describe, expect, it } from "vitest";
import { CATEGORY_ACCENT, communityColor } from "@/lib/colors";

const HEX = /^#[0-9a-f]{6}$/i;

describe("communityColor", () => {
  it("returns a valid hex colour", () => {
    expect(communityColor(0)).toMatch(HEX);
  });

  it("is stable for the same community id", () => {
    expect(communityColor(3)).toBe(communityColor(3));
  });

  it("cycles through the 10-colour palette", () => {
    expect(communityColor(10)).toBe(communityColor(0));
    expect(communityColor(11)).toBe(communityColor(1));
  });

  it("handles negative indices without throwing", () => {
    expect(communityColor(-1)).toMatch(HEX);
    expect(communityColor(-1)).toBe(communityColor(9));
  });

  it("maps every category to a hex accent", () => {
    const accents = Object.values(CATEGORY_ACCENT);
    expect(accents.length).toBeGreaterThan(0);
    for (const accent of accents) {
      expect(accent).toMatch(HEX);
    }
  });
});
