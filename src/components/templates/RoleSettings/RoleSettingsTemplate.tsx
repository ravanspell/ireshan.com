'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button } from '@/components/atoms/button';
import Typography from '@atoms/Typography/Typography';
import AlertDialog from '@molecules/AlertDialog/AlertDialog';
import Pagination from '@molecules/Pagination/Pagination';
import SearchForm from '@molecules/SearchForm/SearchForm';
import SettingsPageHeader from '@molecules/SettingsPageHeader/SettingsPageHeader';
import RoleSheet from '@organisms/RoleSheet/RoleSheet';
import RoleTable from '@organisms/RoleTable/RoleTable';
import { ROUTES } from '@lib/constants/routes';
import type { ControllerResult } from '@lib/core/base.controller';
import type { ActionResult } from '@/lib/form-errors';
import type { Page } from '@lib/pagination';
import type { SearchAction } from '@/lib/search';
import type { PermissionInfo } from '@modules/permission/permission.model';
import type { CreateRoleData, UpdateRoleData } from '@modules/role/role.dto';
import type { RoleDetail, RoleSummary } from '@modules/role/role.model';

export interface RoleSettingsTemplateProps {
  /** The current page of roles matching `query`. */
  roles: Page<RoleSummary>;
  /** The search, `?q=`. Empty for all roles. */
  query: string;
  /** Loads a role's permissions when the editor opens it. */
  getRoleAction: (id: string) => Promise<ControllerResult<RoleDetail>>;
  /** Size of the permission catalog, for "6 of 14" in the table. */
  permissionCount: number;
  /** Finds permissions for the role editor. */
  searchPermissionsAction: SearchAction<PermissionInfo>;
  /** Omit the write actions the user may not use; their buttons and menu items go too. */
  createRoleAction?: (data: CreateRoleData) => Promise<ActionResult>;
  updateRoleAction?: (data: UpdateRoleData) => Promise<ActionResult>;
  deleteRoleAction?: (id: string) => Promise<ActionResult>;
  /** Set instead of data when loading failed. Rendered, not thrown, so the tabs stay usable. */
  error?: string;
}

/** Never reached: without the matching action the sheet is read-only or can't be opened. */
const unavailable = async (): Promise<ActionResult> => ({
  success: false,
  error: 'You don’t have permission to do this.',
});

/** URL of a page of results, keeping the search. */
function rolesHref(query: string, page: number): string {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (page > 1) params.set('page', String(page));
  const search = params.toString();
  return search ? `${ROUTES.ADMIN.SETTINGS.ROLES}?${search}` : ROUTES.ADMIN.SETTINGS.ROLES;
}

/**
 * Settings › Roles. Owns the role editor, the delete confirmation and their
 * writes; the page stays a Server Component that reads the search and page
 * from the URL.
 */
const RoleSettingsTemplate = (props: RoleSettingsTemplateProps) => {
  const {
    roles,
    query,
    getRoleAction,
    permissionCount,
    searchPermissionsAction,
    createRoleAction,
    updateRoleAction,
    deleteRoleAction,
    error,
  } = props;
  const router = useRouter();

  const [editing, setEditing] = useState<RoleSummary | null>(null);
  const [open, setOpen] = useState(false);
  // A new key per opening, so the editor always starts from the saved role.
  const [session, setSession] = useState(0);

  const [pendingDelete, setPendingDelete] = useState<RoleSummary | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const openEditor = (role: RoleSummary | null) => {
    setEditing(role);
    setSession((count) => count + 1);
    setOpen(true);
  };

  const closeDeleteDialog = (next: boolean) => {
    // Stay open while deleting, so the result has somewhere to show.
    if (next || isDeleting) return;
    setPendingDelete(null);
    setDeleteError(null);
  };

  const confirmDelete = () => {
    if (!pendingDelete || !deleteRoleAction) return;
    setDeleteError(null);

    startDelete(async () => {
      const result = await deleteRoleAction(pendingDelete.id);
      if (!result.success) {
        setDeleteError(result.error ?? 'This role could not be deleted.');
        return;
      }
      setPendingDelete(null);
      // Re-fetch the list the action revalidated.
      router.refresh();
    });
  };

  const holders = pendingDelete?.userCount ?? 0;
  const deleteDescription =
    holders === 0
      ? `"${pendingDelete?.name}" isn't held by anyone. This can't be undone.`
      : `${holders === 1 ? '1 user loses' : `${holders} users lose`} the permissions "${pendingDelete?.name}" gives them, unless another role or a direct grant gives the same ones. This can't be undone.`;

  return (
    <section className="flex flex-col gap-5" aria-labelledby="settings-roles-heading">
      <SettingsPageHeader
        id="settings-roles-heading"
        title="Roles"
        description="A role is a named set of permissions. Give it to users on the Users tab."
        action={
          createRoleAction &&
          !error && (
            <Button onClick={() => openEditor(null)} data-testid="roles-new">
              <Plus aria-hidden="true" />
              New role
            </Button>
          )
        }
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
            action={ROUTES.ADMIN.SETTINGS.ROLES}
            defaultValue={query}
            label="Search roles"
            placeholder="Search by name or description"
            testId="roles-search"
          />

          <RoleTable
            roles={roles.items}
            query={query}
            permissionCount={permissionCount}
            // Viewing needs no write access: a locked role, or a read-only visitor, opens read-only.
            onEdit={openEditor}
            onDelete={deleteRoleAction ? setPendingDelete : undefined}
          />

          <Pagination
            total={roles.total}
            page={roles.page}
            pageSize={roles.pageSize}
            hrefForPage={(page) => rolesHref(query, page)}
            noun="roles"
            testId="roles-pagination"
          />
        </>
      )}

      <RoleSheet
        key={session}
        role={editing}
        loadRole={getRoleAction}
        searchPermissions={searchPermissionsAction}
        open={open}
        onOpenChange={setOpen}
        createRole={createRoleAction ?? unavailable}
        updateRole={updateRoleAction ?? unavailable}
        onSaved={() => router.refresh()}
        readOnly={editing ? !updateRoleAction : !createRoleAction}
      />

      <AlertDialog
        open={pendingDelete !== null}
        title={`Delete the "${pendingDelete?.name ?? ''}" role?`}
        description={deleteDescription}
        confirmLabel="Delete role"
        pendingLabel="Deleting..."
        confirmVariant="destructive"
        isPending={isDeleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onOpenChange={closeDeleteDialog}
        testId="delete-role-dialog"
      />
    </section>
  );
};

export default RoleSettingsTemplate;
