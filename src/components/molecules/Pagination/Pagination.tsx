import {
  Pagination as PaginationRoot,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/atoms/pagination';
import { pageCount, pageRange, pageWindow } from './paging';
import { cn } from '@/lib/utils';

export interface PaginationProps {
  /** Matching items across all pages. */
  total: number;
  /** Current page, counting from 1. */
  page: number;
  pageSize: number;
  /** URL of a given page, keeping the rest of the query (search, filters). */
  hrefForPage: (page: number) => string;
  /** Plural noun for the count, e.g. "users". */
  noun?: string;
  /** Pages shown on each side of the current one before an ellipsis. */
  siblings?: number;
  className?: string;
  testId?: string;
}

/** Disabled look for Previous on the first page and Next on the last: a link with nowhere to go. */
const DISABLED_LINK = 'pointer-events-none opacity-50';

/**
 * "Showing 26–50 of 120 users" with Previous, page numbers and Next, e.g.
 * < 1 2 3 ... 10 >. The first and last pages always show; the links hide when
 * everything fits on one page, and nothing renders when there are no results.
 * Links, not buttons, so each page has its own URL and the server renders it.
 */
const Pagination = (props: PaginationProps) => {
  const {
    total,
    page,
    pageSize,
    hrefForPage,
    noun = 'results',
    siblings = 1,
    className,
    testId,
  } = props;
  // Nothing to count or page through: the list's own empty state says so.
  if (total === 0) return null;

  const pages = pageCount(total, pageSize);
  const { from, to } = pageRange({ total, page, pageSize });
  const isFirst = page <= 1;
  const isLast = page >= pages;

  return (
    <div
      className={cn('flex flex-wrap items-center justify-between gap-3', className)}
      data-testid={testId}
    >
      <p className="text-muted-foreground text-sm" aria-live="polite">
        Showing {from}-{to} of {total} {noun}
      </p>

      {pages > 1 && (
        <PaginationRoot className="mx-0 w-auto">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href={isFirst ? undefined : hrefForPage(page - 1)}
                aria-disabled={isFirst}
                className={isFirst ? DISABLED_LINK : undefined}
                rel="prev"
              />
            </PaginationItem>
            {pageWindow(page, pages, siblings).map((item, index) => (
              <PaginationItem key={item === 'gap' ? `gap-${index}` : item}>
                {item === 'gap' ? (
                  <PaginationEllipsis />
                ) : (
                  <PaginationLink href={hrefForPage(item)} isActive={item === page}>
                    {item}
                  </PaginationLink>
                )}
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                href={isLast ? undefined : hrefForPage(page + 1)}
                aria-disabled={isLast}
                className={isLast ? DISABLED_LINK : undefined}
                rel="next"
              />
            </PaginationItem>
          </PaginationContent>
        </PaginationRoot>
      )}
    </div>
  );
};

export default Pagination;
