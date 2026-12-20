'use client';

import { KeyRound, ShieldCheck } from 'lucide-react';
import { useMemo, useState, useTransition } from 'react';
import { Button } from '@/components/atoms/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/atoms/sheet';
import FormStatus from '@molecules/FormStatus/FormStatus';
import SearchPicker from '@molecules/SearchPicker/SearchPicker';
import SelectionList from '@molecules/SelectionList/SelectionList';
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

  const close = (next: boolean) => {
    // Stay open while saving, so the outcome has somewhere to show.
    if (!next && isSaving) return;
    onOpenChange(next);
  };

  const save = () => {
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
    <Sheet open={open} onOpenChange={close}>
      <SheetContent className="w-full gap-0 sm:max-w-lg" data-testid="user-access-sheet">
        <SheetHeader className="gap-3 border-b border-border">
          <div className="flex flex-col gap-1.5 pr-8">
            <SheetTitle>Manage access</SheetTitle>
            <SheetDescription>
              Roles give a set of permissions. Grant a single permission directly when a role would
              give too much.
            </SheetDescription>
          </div>
          {user && (
            <div className="bg-muted/40 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
              <UserIdentity name={user.name} email={user.email} avatarUrl={user.avatarUrl} />
              <span className="text-muted-foreground text-xs tabular-nums" aria-live="polite">
                {effectiveCount === 1 ? '1 permission' : `${effectiveCount} permissions`} in effect
              </span>
            </div>
          )}
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-8 overflow-y-auto px-4 py-5">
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
        </div>

        <SheetFooter className="flex-row flex-wrap items-center justify-end gap-2 border-t border-border">
          <FormStatus error={error} className="mr-auto" testId="user-access-status" />
          <Button variant="outline" onClick={() => close(false)} disabled={isSaving}>
            Cancel
          </Button>
          <Button
            onClick={save}
            disabled={!user || !isDirty || isSaving}
            data-testid="user-access-save"
          >
            {isSaving ? 'Saving…' : 'Save access'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export default UserAccessSheet;
