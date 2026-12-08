import { postController } from '@lib/composition';
import { redirect } from 'next/navigation';
import AdminDraftsTemplate from '@templates/AdminDrafts/AdminDraftsTemplate';
import { ROUTES } from '@lib/constants/routes';

export const metadata = {
  title: 'Drafts',
};

/** Lists unpublished posts. */
export default async function AdminDraftsPage() {
  const result = await postController.getDraftPosts();

  if (!result.success) {
    // Signed out: send to login.
    if (result.code === 'UNAUTHORIZED') {
      redirect(ROUTES.LOGIN);
    }

    return <AdminDraftsTemplate drafts={[]} error={result.error ?? 'Failed to load drafts.'} />;
  }

  return <AdminDraftsTemplate drafts={result.data} />;
}
