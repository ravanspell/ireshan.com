import {
  Pagination as PaginationRoot,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/atoms/pagination';
import { pageWindow } from './paging';
import { cn } from '@/lib/utils';

export interface PaginationProps {
  /** Current page, counting from 1. */
  page: number;
  /** Number of pages. Renders nothing when there is only one. */
  pageCount: number;
  /** URL of a given page, keeping the rest of the query (search, filters). */
  hrefForPage: (page: number) => string;
  /** Pages shown on each side of the current one before an ellipsis. */
  siblings?: number;
  className?: string;
  testId?: string;
}

/** Disabled look for Previous on the first page and Next on the last: a link with nowhere to go. */
const DISABLED_LINK = 'pointer-events-none opacity-50';

/**
 * Previous, page numbers and Next, e.g. < 1 2 3 ... 10 > The first and last
 * pages always show. Links, not buttons, so each page has its own URL and the
 * server renders it.
 */
const Pagination = (props: PaginationProps) => {
  const { page, pageCount, hrefForPage, siblings = 1, className, testId } = props;
  if (pageCount <= 1) return null;

  const isFirst = page <= 1;
  const isLast = page >= pageCount;

  return (
    <PaginationRoot className={cn('mx-0 w-auto', className)} data-testid={testId}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href={isFirst ? undefined : hrefForPage(page - 1)}
            aria-disabled={isFirst}
            className={isFirst ? DISABLED_LINK : undefined}
            rel="prev"
          />
        </PaginationItem>
        {pageWindow(page, pageCount, siblings).map((item, index) => (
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
  );
};

export default Pagination;
