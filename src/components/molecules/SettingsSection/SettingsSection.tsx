import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface SettingsSectionProps {
  /** Prefix for the heading's id, which labels the section. */
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
  /** Actions along the bottom edge, e.g. the save button and its status. */
  footer?: ReactNode;
  className?: string;
}

/**
 * One block of a settings page: a titled card with an optional action footer.
 * Wrap it in the `<form>` when the footer holds a submit button.
 */
const SettingsSection = (props: SettingsSectionProps) => {
  const { id, title, description, children, footer, className } = props;
  const headingId = `${id}-title`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn('bg-card overflow-hidden rounded-xl border border-border', className)}
    >
      <header className="flex flex-col gap-1 border-b border-border px-5 py-4">
        <h2 id={headingId} className="text-base font-semibold">
          {title}
        </h2>
        {description && <p className="text-muted-foreground text-sm">{description}</p>}
      </header>

      <div className="px-5 py-5">{children}</div>

      {footer && (
        <footer className="bg-muted/40 flex flex-wrap items-center justify-end gap-3 border-t border-border px-5 py-3">
          {footer}
        </footer>
      )}
    </section>
  );
};

export default SettingsSection;
