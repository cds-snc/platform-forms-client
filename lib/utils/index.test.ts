import { describe, expect, it } from "vitest";
import { chunkMap } from "./index";

describe("chunkMap", () => {
  it("yields no chunks for an empty map", () => {
    expect(Array.from(chunkMap(new Map<string, number>(), 2))).toEqual([]);
  });

  it("preserves insertion order and includes a final partial chunk", () => {
    const map = new Map([
      [3, "three"],
      [1, "one"],
      [2, "two"],
    ]);

    expect(Array.from(chunkMap(map, 2))).toEqual([
      [
        [3, "three"],
        [1, "one"],
      ],
      [[2, "two"]],
    ]);
  });

  it("does not append an empty chunk at an exact boundary", () => {
    const map = new Map([
      ["a", 1],
      ["b", 2],
      ["c", 3],
      ["d", 4],
    ]);

    expect(Array.from(chunkMap(map, 2))).toEqual([
      [
        ["a", 1],
        ["b", 2],
      ],
      [
        ["c", 3],
        ["d", 4],
      ],
    ]);
  });
});
