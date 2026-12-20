import { redirect } from 'next/navigation';
import { ROUTES } from '@lib/constants/routes';

/** `/admin/settings` has no page of its own: it opens on the first tab. */
export default function SettingsIndexPage() {
  redirect(ROUTES.ADMIN.SETTINGS.ACCOUNT);
}
