'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Typography from '@atoms/Typography/Typography';
import Pagination from '@molecules/Pagination/Pagination';
import SearchForm from '@molecules/SearchForm/SearchForm';
import SettingsPageHeader from '@molecules/SettingsPageHeader/SettingsPageHeader';
import UserAccessSheet from '@organisms/UserAccessSheet/UserAccessSheet';
import UserTable from '@organisms/UserTable/UserTable';
import { ROUTES } from '@lib/constants/routes';
import type { ActionResult } from '@/lib/form-errors';
import type { Page } from '@molecules/Pagination/paging';
import type { SearchAction } from '@/lib/search';
import type { PermissionInfo } from '@modules/permission/permission.model';
import type { RoleOption } from '@modules/role/role.model';
import type { UpdateUserAccessData } from '@modules/user/user.dto';
import type { UserAccount } from '@modules/user/user.model';

export interface UserSettingsTemplateProps {
  /** The current page of users matching `query`. */
  users: Page<UserAccount>;
  /** The search, `?q=`. Empty for all users. */
  query: string;
  /** Finds roles for the access editor. */
  searchRolesAction: SearchAction<RoleOption>;
  /** Finds permissions for the access editor. */
  searchPermissionsAction: SearchAction<PermissionInfo>;
  /** Tags the signed-in user's row. */
  currentUserId?: string;
  /** Omit to show the list read-only, e.g. for someone who may view but not change access. */
  updateUserAccessAction?: (data: UpdateUserAccessData) => Promise<ActionResult>;
  /** Set instead of data when loading failed. Rendered, not thrown, so the tabs stay usable. */
  error?: string;
}

/** URL of a page of results, keeping the search. */
function usersHref(query: string, page: number): string {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (page > 1) params.set('page', String(page));
  const search = params.toString();
  return search ? `${ROUTES.ADMIN.SETTINGS.USERS}?${search}` : ROUTES.ADMIN.SETTINGS.USERS;
}

/**
 * Settings › Users. Owns the access editor and its write; the page stays a
 * Server Component that reads the search and page from the URL.
 */
const UserSettingsTemplate = (props: UserSettingsTemplateProps) => {
  const {
    users,
    query,
    searchRolesAction,
    searchPermissionsAction,
    currentUserId,
    updateUserAccessAction,
    error,
  } = props;
  const router = useRouter();
  const [editing, setEditing] = useState<UserAccount | null>(null);
  const [open, setOpen] = useState(false);
  // A new key per opening, so the editor always starts from the saved access.
  const [session, setSession] = useState(0);

  const manage = (user: UserAccount) => {
    setEditing(user);
    setSession((count) => count + 1);
    setOpen(true);
  };

  return (
    <section className="flex flex-col gap-5" aria-labelledby="settings-users-heading">
      <SettingsPageHeader
        id="settings-users-heading"
        title="Users"
        description="Give people roles, or grant a single permission on top of their roles."
      />

      {error ? (
        <Typography
          as="p"
          role="alert"
          className="text-destructive rounded-lg border border-destructive/40 p-4 text-sm"
          text={error}
        />
      ) : (
        <>
          <SearchForm
            action={ROUTES.ADMIN.SETTINGS.USERS}
            defaultValue={query}
            label="Search users"
            placeholder="Search by email or name"
            testId="users-search"
          />

          <UserTable
            users={users.items}
            query={query}
            currentUserId={currentUserId}
            onManage={updateUserAccessAction ? manage : undefined}
          />

          <Pagination
            total={users.total}
            page={users.page}
            pageSize={users.pageSize}
            hrefForPage={(page) => usersHref(query, page)}
            noun="users"
            testId="users-pagination"
          />
        </>
      )}

      {updateUserAccessAction && (
        <UserAccessSheet
          key={session}
          user={editing}
          searchRoles={searchRolesAction}
          searchPermissions={searchPermissionsAction}
          open={open}
          onOpenChange={setOpen}
          saveAccess={updateUserAccessAction}
          // Re-fetch the list the action revalidated.
          onSaved={() => router.refresh()}
        />
      )}
    </section>
  );
};

export default UserSettingsTemplate;
