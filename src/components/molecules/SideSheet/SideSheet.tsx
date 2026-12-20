'use client';

import type { ComponentProps, ReactNode } from 'react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/atoms/sheet';
import { cn } from '@/lib/utils';

export interface SideSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Shown under the title, e.g. the person the panel is about. */
  headerContent?: ReactNode;
  /**
   * Ignores requests to close (Escape, the overlay, the close button) while
   * true, e.g. while saving, so the outcome has somewhere to show.
   */
  busy?: boolean;
  /**
   * A `SideSheetBody` and a `SideSheetFooter`. A form wraps both itself,
   * so the footer's button can submit it.
   */
  children: ReactNode;
  className?: string;
  testId?: string;
}

/**
 * A panel that slides in from the right, for editing one thing without
 * leaving the page: a bordered header, a scrolling body and a footer for the
 * buttons. Built on the shadcn `Sheet` atom.
 *
 * @example
 * ```tsx
 * <SideSheet open={open} onOpenChange={setOpen} title="Edit role" busy={saving}>
 *   <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
 *     <SideSheetBody>…fields…</SideSheetBody>
 *     <SideSheetFooter><Button type="submit">Save</Button></SideSheetFooter>
 *   </form>
 * </SideSheet>
 * ```
 */
const SideSheet = (props: SideSheetProps) => {
  const {
    open,
    onOpenChange,
    title,
    description,
    headerContent,
    busy = false,
    children,
    className,
    testId,
  } = props;

  const changeOpen = (next: boolean) => {
    if (!next && busy) return;
    onOpenChange(next);
  };

  return (
    <Sheet open={open} onOpenChange={changeOpen}>
      <SheetContent className={cn('w-full gap-0 sm:max-w-lg', className)} data-testid={testId}>
        <SheetHeader className="gap-3 border-b border-border">
          {/* Room on the right for the close button. */}
          <div className="flex flex-col gap-1.5 pr-8">
            <SheetTitle>{title}</SheetTitle>
            {description && <SheetDescription>{description}</SheetDescription>}
          </div>
          {headerContent}
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  );
};

/** The scrolling middle of a `SideSheet`. */
export const SideSheetBody = ({ className, ...props }: ComponentProps<'div'>) => (
  <div
    className={cn('flex flex-1 flex-col gap-6 overflow-y-auto px-4 py-5', className)}
    {...props}
  />
);

/** The `SideSheet`'s button bar. */
export const SideSheetFooter = ({ className, ...props }: ComponentProps<'div'>) => (
  <SheetFooter
    className={cn(
      'flex-row flex-wrap items-center justify-end gap-2 border-t border-border',
      className,
    )}
    {...props}
  />
);

export default SideSheet;
