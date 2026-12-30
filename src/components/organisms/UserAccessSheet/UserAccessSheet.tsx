'use client';

import { KeyRound, ShieldCheck } from 'lucide-react';
import { useMemo, useState, useTransition, type FormEvent } from 'react';
import { Button } from '@/components/atoms/button';
import FormStatus from '@molecules/FormStatus/FormStatus';
import SearchPicker from '@molecules/SearchPicker/SearchPicker';
import SelectionList from '@molecules/SelectionList/SelectionList';
import SubmitButton from '@molecules/SubmitButton/SubmitButton';
import SideSheet, { SideSheetBody, SideSheetFooter } from '@molecules/SideSheet/SideSheet';
import {
  permissionOption,
  roleOption,
  useOptionSearch,
  type PermissionPickerOption,
  type RolePickerOption,
} from '@molecules/SearchPicker/options';
import UserIdentity from '@molecules/UserIdentity/UserIdentity';
import type { ActionResult } from '@/lib/form-errors';
import type { SearchAction } from '@/lib/search';
import type { PermissionInfo } from '@modules/permission/permission.model';
import type { RoleOption } from '@modules/role/role.model';
import type { UpdateUserAccessData } from '@modules/user/user.dto';
import type { UserAccount } from '@modules/user/user.model';

export interface UserAccessSheetProps {
  /** The user being edited. Re-mount (change `key`) to start from their saved access. */
  user: UserAccount | null;
  /** Finds roles to give. Roles are never loaded whole. */
  searchRoles: SearchAction<RoleOption>;
  /** Finds permissions to grant directly. The catalog is never loaded whole. */
  searchPermissions: SearchAction<PermissionInfo>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saveAccess: (data: UpdateUserAccessData) => Promise<ActionResult>;
  /** After a successful save, e.g. to refresh the list. */
  onSaved?: () => void;
}

function sameSet(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((value) => b.includes(value));
}

/**
 * Side panel to change one user's roles and direct permissions, each picked by
 * searching. A permission a chosen role already gives is marked with that role
 * and can't be added again, so it's clear what a direct grant would add.
 */
const UserAccessSheet = (props: UserAccessSheetProps) => {
  const { user, searchRoles, searchPermissions, open, onOpenChange, saveAccess, onSaved } = props;

  const findRoles = useOptionSearch(searchRoles, roleOption);
  const findPermissions = useOptionSearch(searchPermissions, permissionOption);

  const initialRoleIds = useMemo(() => user?.roles.map((role) => role.id) ?? [], [user]);
  const initialKeys = useMemo(
    () => user?.directPermissions.map((permission) => permission.key) ?? [],
    [user],
  );
  const [roles, setRoles] = useState<RolePickerOption[]>(() => user?.roles.map(roleOption) ?? []);
  const [permissions, setPermissions] = useState<PermissionPickerOption[]>(
    () => user?.directPermissions.map(permissionOption) ?? [],
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSave] = useTransition();

  // Permission key → the first chosen role that grants it.
  const grantedByRole = useMemo(() => {
    const granted = new Map<string, string>();
    for (const { role } of roles) {
      for (const { key } of role.permissions) {
        if (!granted.has(key)) granted.set(key, role.name);
      }
    }
    return granted;
  }, [roles]);

  /** "From editor" for a permission a chosen role already gives. */
  const fromRole = (option: PermissionPickerOption) => {
    const role = grantedByRole.get(option.value);
    return role ? `From ${role}` : undefined;
  };

  const effectiveCount = new Set([...grantedByRole.keys(), ...permissions.map((p) => p.value)])
    .size;

  const roleIds = roles.map((option) => option.value);
  const permissionKeys = permissions.map((option) => option.value);
  const isDirty = !sameSet(roleIds, initialRoleIds) || !sameSet(permissionKeys, initialKeys);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;
    setError(null);

    startSave(async () => {
      const result = await saveAccess({ userId: user.id, roleIds, permissionKeys });
      if (!result.success) {
        setError(
          result.error ??
            Object.values(result.errors ?? {})[0] ??
            'This user’s access could not be saved.',
        );
        return;
      }
      onOpenChange(false);
      onSaved?.();
    });
  };

  return (
    <SideSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Manage access"
      description="Roles give a set of permissions. Grant a single permission directly when a role would give too much."
      headerContent={
        user && (
          <div className="bg-muted/40 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
            <UserIdentity name={user.name} email={user.email} avatarUrl={user.avatarUrl} />
            <span className="text-muted-foreground text-xs tabular-nums" aria-live="polite">
              {effectiveCount === 1 ? '1 permission' : `${effectiveCount} permissions`} in effect
            </span>
          </div>
        )
      }
      busy={isSaving}
      testId="user-access-sheet"
    >
      <form
        onSubmit={save}
        noValidate
        aria-label="Manage access"
        // Fills the sheet, so the body scrolls and the footer stays at the bottom.
        className="flex min-h-0 flex-1 flex-col"
      >
        <SideSheetBody className="gap-8">
          <div className="flex flex-col gap-3">
            <SearchPicker
              id="user-access-roles"
              label="Roles"
              value={roles}
              onChange={setRoles}
              search={findRoles}
              placeholder="Search roles"
              disabled={isSaving}
              testId="user-access-roles"
            />
            <SelectionList
              label="Roles"
              items={roles}
              onRemove={(option) => setRoles(roles.filter((role) => role.value !== option.value))}
              disabled={isSaving}
              empty={{
                title: 'No roles',
                description: 'Search above to give one.',
                icon: ShieldCheck,
              }}
              testId="user-access-roles-selected"
            />
          </div>
          <div className="flex flex-col gap-3">
            <SearchPicker
              id="user-access-permissions"
              label="Direct permissions"
              description="Granted to this user alone, on top of their roles."
              value={permissions}
              onChange={setPermissions}
              search={findPermissions}
              lockedReason={fromRole}
              placeholder="Search permissions, e.g. post or publish"
              disabled={isSaving}
              testId="user-access-permissions"
            />
            <SelectionList
              label="Direct permissions"
              items={permissions}
              onRemove={(option) =>
                setPermissions(
                  permissions.filter((permission) => permission.value !== option.value),
                )
              }
              note={fromRole}
              disabled={isSaving}
              empty={{
                title: 'No direct permissions',
                description: 'Their roles decide what they can do.',
                icon: KeyRound,
              }}
              testId="user-access-permissions-selected"
            />
          </div>
        </SideSheetBody>

        <SideSheetFooter>
          <FormStatus error={error} className="mr-auto" testId="user-access-status" />
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <SubmitButton
            loading={isSaving}
            loadingText="Saving…"
            disabled={!user || !isDirty}
            data-testid="user-access-save"
          >
            Save access
          </SubmitButton>
        </SideSheetFooter>
      </form>
    </SideSheet>
  );
};

export default UserAccessSheet;
