function normalizePath(path: string): string {
  if (path === "/") return "/";
  return path.replace(/\/+$/, "");
}

/** Match a navigation section without activating sibling paths such as /models-archive. */
export function isActiveRoute(pathname: string, href: string): boolean {
  const path = normalizePath(pathname);
  const target = normalizePath(href);
  return target === "/" ? path === "/" : path === target || path.startsWith(`${target}/`);
}
