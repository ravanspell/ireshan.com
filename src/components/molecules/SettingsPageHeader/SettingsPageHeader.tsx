import type { ReactNode } from 'react';
import Typography from '@atoms/Typography/Typography';

export interface SettingsPageHeaderProps {
  /** Id of the heading, for the region it labels. */
  id: string;
  title: string;
  description: string;
  /** The tab's main action, e.g. "New role". */
  action?: ReactNode;
}

/** Title, one-line description and main action of a settings tab. */
const SettingsPageHeader = ({ id, title, description, action }: SettingsPageHeaderProps) => (
  <header className="flex flex-wrap items-start justify-between gap-4">
    <div className="flex flex-col gap-1">
      <Typography variant="h2" as="h2" id={id} className="text-lg font-semibold" text={title} />
      <Typography as="p" className="text-muted-foreground max-w-prose text-sm" text={description} />
    </div>
    {action}
  </header>
);

export default SettingsPageHeader;
