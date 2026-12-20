/** One page of a longer list. `page` counts from 1. */
export interface Page<T> {
  items: T[];
  /** Matching items across all pages. */
  total: number;
  page: number;
  pageSize: number;
}

/** Pages needed to show `total` items, never less than 1 so an empty list still has a page. */
export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

/** 1-based positions of the first and last item on the page, e.g. `{ from: 26, to: 50 }`. */
export function pageRange({ total, page, pageSize }: Omit<Page<unknown>, 'items'>) {
  if (total === 0) return { from: 0, to: 0 };
  const from = (page - 1) * pageSize + 1;
  return { from, to: Math.min(total, from + pageSize - 1) };
}

/**
 * Page numbers to show around the current one, with `'gap'` where pages are
 * left out, e.g. `[1, 'gap', 4, 5, 6, 'gap', 20]`. First and last always show.
 */
export function pageWindow(page: number, pages: number, around = 1): (number | 'gap')[] {
  const shown = new Set([1, pages]);
  for (let p = page - around; p <= page + around; p++) {
    if (p >= 1 && p <= pages) shown.add(p);
  }
  const sorted = [...shown].sort((a, b) => a - b);
  const result: (number | 'gap')[] = [];
  sorted.forEach((p, i) => {
    const previous = sorted[i - 1];
    // Fill a single missing page instead of hiding it behind an ellipsis.
    if (previous !== undefined && p - previous === 2) result.push(previous + 1);
    else if (previous !== undefined && p - previous > 2) result.push('gap');
    result.push(p);
  });
  return result;
}
