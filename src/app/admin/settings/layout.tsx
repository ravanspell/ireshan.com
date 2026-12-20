import SettingsLayoutTemplate from '@templates/SettingsLayout/SettingsLayoutTemplate';

/** Heading and tabs shared by every settings page. */
export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  // TODO(settings-backend): pass `allowedHrefs` from the user's permissions, so
  // Users and Roles only show for people who can open them.
  return <SettingsLayoutTemplate>{children}</SettingsLayoutTemplate>;
}
