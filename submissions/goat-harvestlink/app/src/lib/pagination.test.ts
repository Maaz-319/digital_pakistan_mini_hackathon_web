import { expect, test } from "vitest";
import { pageRange, pageSchema, readPage } from "./pagination";

test.each([
  ["3", 3],
  ["0", 1],
  ["-2", 1],
  ["1.5", 1],
  ["abc", 1],
  [undefined, 1],
])("page %j in the address means page %d", (value, page) => {
  expect(pageSchema.parse(value)).toBe(page);
});

test("the second page starts after the first 20 rows", () => {
  expect(pageRange(2)).toEqual([20, 39]);
});

test("a page after the last one is empty, but other errors are not hidden", () => {
  const failed = { data: null, count: null };
  expect(readPage({ ...failed, error: { code: "PGRST103" } }).rows).toEqual([]);
  expect(() => readPage({ ...failed, error: { code: "42501" } })).toThrow("42501");
  expect(readPage({ data: [1], count: 21, error: null }).pageCount).toBe(2);
});
