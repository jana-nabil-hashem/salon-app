import { describe, expect, it } from "vitest";
import { assignStaff } from "../../src/utils/group";

describe("assignStaff", () => {
  it("gives each guest a different stylist", () => {
    expect(assignStaff([["a", "b"], ["a"]])).toEqual(["b", "a"]);
  });

  it("finds none when two guests need the only free stylist", () => {
    expect(assignStaff([["a"], ["a"]])).toBeNull();
  });

  it("keeps each guest's order of preference when it can", () => {
    expect(assignStaff([["a", "b", "c"], ["b", "c"], ["c"]])).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
});
