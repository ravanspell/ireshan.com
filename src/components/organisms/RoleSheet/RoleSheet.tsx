'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { Button } from '@/components/atoms/button';
import { Skeleton } from '@/components/atoms/skeleton';
import FormStatus from '@molecules/FormStatus/FormStatus';
import SideSheet, { SideSheetBody, SideSheetFooter } from '@molecules/SideSheet/SideSheet';
import RoleForm, { type RoleFormProps } from '@organisms/RoleForm/RoleForm';
import type { ControllerResult } from '@lib/core/base.controller';
import type { RoleDetail, RoleSummary } from '@modules/role/role.model';

export interface RoleSheetProps extends Pick<
  RoleFormProps,
  'searchPermissions' | 'createRole' | 'updateRole' | 'readOnly'
> {
  /**
   * The role to edit, as the table lists it, or null for a new one. Its
   * permissions are loaded with `loadRole` when the sheet mounts: re-mount
   * (change `key`) to start from the saved role.
   */
  role: RoleSummary | null;
  /** Loads the role's permissions. */
  loadRole: (id: string) => Promise<ControllerResult<RoleDetail>>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** After a successful save, e.g. to refresh the list. */
  onSaved?: () => void;
}

/** The role being edited, once loaded; `null` for a new role. */
type Loaded = { role: RoleDetail | null } | { error: string };

/**
 * Side panel to create a role or edit one. An existing role's permissions
 * load when it opens; `RoleForm` takes over once they have.
 */
const RoleSheet = (props: RoleSheetProps) => {
  const { role, loadRole, open, onOpenChange, onSaved, ...formProps } = props;
  const isNew = role === null;
  const readOnly = (role?.locked ?? false) || (props.readOnly ?? false);
  // A new role has nothing to load.
  const [loaded, setLoaded] = useState<Loaded | null>(isNew ? { role: null } : null);
  const [busy, setBusy] = useState(false);

  // An effect event, so a new `loadRole` from a page refresh doesn't load again.
  const fetchRole = useEffectEvent((id: string) => loadRole(id));

  useEffect(() => {
    if (!role) return;
    let current = true;
    void fetchRole(role.id).then((result) => {
      if (!current) return;
      setLoaded(
        result.success
          ? { role: result.data }
          : { error: result.error ?? 'This role couldn’t be loaded.' },
      );
    });
    return () => {
      current = false;
    };
  }, [role]);

  const close = () => onOpenChange(false);

  const title = isNew ? 'New role' : readOnly ? role.name : `Edit ${role.name}`;
  const description = isNew
    ? 'A named set of permissions you can give to users.'
    : role.userCount === 1
      ? '1 user holds this role. Changes apply from their next request.'
      : `${role.userCount} users hold this role. Changes apply from their next request.`;

  return (
    <SideSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      busy={busy}
      testId="role-sheet"
    >
      {loaded && 'role' in loaded ? (
        <RoleForm
          {...formProps}
          role={loaded.role}
          label={title}
          onSaved={() => {
            close();
            onSaved?.();
          }}
          onCancel={close}
          onBusyChange={setBusy}
        />
      ) : (
        <>
          <SideSheetBody>
            {loaded ? (
              <FormStatus error={loaded.error} testId="role-load-error" />
            ) : (
              <div
                className="flex flex-col gap-6"
                role="status"
                aria-label="Loading role"
                data-testid="role-loading"
              >
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            )}
          </SideSheetBody>
          <SideSheetFooter>
            <Button type="button" variant="outline" onClick={close}>
              Close
            </Button>
          </SideSheetFooter>
        </>
      )}
    </SideSheet>
  );
};

export default RoleSheet;
