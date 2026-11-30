export interface DirectoryPage<T> {
  items: T[];
  total: number;
  page: number;
  pageCount: number;
}

export const DIRECTORY_PAGE_SIZE = 24;

export function paginate<T>(items: readonly T[], page = 1, perPage = DIRECTORY_PAGE_SIZE): DirectoryPage<T> {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const start = (current - 1) * perPage;
  return { items: items.slice(start, start + perPage), total, page: current, pageCount };
}

export function filterBySearch<T>(items: readonly T[], query: string, searchText: (item: T) => string): T[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...items];
  return items.filter((item) => searchText(item).toLowerCase().includes(needle));
}
