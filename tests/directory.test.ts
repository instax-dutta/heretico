import { describe, expect, it } from "vitest";
import { filterBySearch, paginate } from "@/lib/directory";

const items = Array.from({ length: 55 }, (_, index) => `Family ${index + 1}`);

describe("directory pagination", () => {
  it("caps the first family page at 24 rows", () => {
    const page = paginate(items, 1);
    expect(page.items).toEqual(items.slice(0, 24));
    expect(page.total).toBe(55);
    expect(page.page).toBe(1);
    expect(page.pageCount).toBe(3);
  });

  it("returns the short final page and clamps out-of-range pages", () => {
    expect(paginate(items, 3).items).toEqual(items.slice(48));
    expect(paginate(items, 99).page).toBe(3);
    expect(paginate(items, -4).page).toBe(1);
  });

  it("keeps an empty directory on a valid first page", () => {
    expect(paginate([], 1)).toEqual({ items: [], total: 0, page: 1, pageCount: 1 });
  });
});

describe("directory search", () => {
  it("matches labels case-insensitively and ignores surrounding whitespace", () => {
    expect(filterBySearch(items, "  fAmIlY 54 ", (item) => item)).toEqual(["Family 54"]);
  });

  it("preserves the full ordered list for an empty search", () => {
    expect(filterBySearch(items, "  ", (item) => item)).toEqual(items);
  });
});
