import type { ReactNode } from 'react';
import Typography from '@atoms/Typography/Typography';
import SettingsNav from '@molecules/SettingsNav/SettingsNav';

export interface SettingsLayoutTemplateProps {
  children: ReactNode;
  /** Tabs to show (hrefs), for hiding the ones the user can't open. Omit to show all. */
  allowedHrefs?: readonly string[];
}

/** Frame shared by every settings page: the heading and the tabs above the active tab. */
const SettingsLayoutTemplate = ({ children, allowedHrefs }: SettingsLayoutTemplateProps) => (
  <section className="flex flex-col gap-6" aria-labelledby="settings-heading">
    <header className="flex flex-col gap-1">
      <Typography
        variant="h1"
        as="h1"
        id="settings-heading"
        className="text-2xl font-bold"
        text="Settings"
      />
      <Typography
        as="p"
        className="text-muted-foreground text-sm"
        text="Your account, and who can do what in the admin."
      />
    </header>

    <SettingsNav allowedHrefs={allowedHrefs} />

    <div>{children}</div>
  </section>
);

export default SettingsLayoutTemplate;
