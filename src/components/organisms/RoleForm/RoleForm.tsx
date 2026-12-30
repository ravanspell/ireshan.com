'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, Lock } from 'lucide-react';
import Input from '@atoms/Input/Input';
import { Button } from '@/components/atoms/button';
import FormStatus from '@molecules/FormStatus/FormStatus';
import SearchPicker from '@molecules/SearchPicker/SearchPicker';
import SelectionList from '@molecules/SelectionList/SelectionList';
import SubmitButton from '@molecules/SubmitButton/SubmitButton';
import { SideSheetBody, SideSheetFooter } from '@molecules/SideSheet/SideSheet';
import {
  permissionKeyOption,
  permissionOption,
  useOptionSearch,
  type PermissionPickerOption,
} from '@molecules/SearchPicker/options';
import { applyActionErrors, type ActionResult } from '@/lib/form-errors';
import type { SearchAction } from '@/lib/search';
import type { PermissionInfo } from '@modules/permission/permission.model';
import { createRoleSchema, type CreateRoleData, type UpdateRoleData } from '@modules/role/role.dto';
import type { RoleDetail } from '@modules/role/role.model';

export interface RoleFormProps {
  /** The role to edit with everything it grants, or null for a new one. */
  role: RoleDetail | null;
  /** Names the form for screen readers, e.g. the sheet's title. */
  label: string;
  /** Finds permissions to add. The catalog is never loaded whole. */
  searchPermissions: SearchAction<PermissionInfo>;
  createRole: (data: CreateRoleData) => Promise<ActionResult>;
  updateRole: (data: UpdateRoleData) => Promise<ActionResult>;
  /** After a successful save, e.g. to close the sheet and refresh the list. */
  onSaved: () => void;
  onCancel: () => void;
  /** Called with true when a save starts and false when it ends, e.g. to keep the sheet open. */
  onBusyChange?: (busy: boolean) => void;
  /** Shows the role without letting it change. A locked role is always read-only. */
  readOnly?: boolean;
}

/**
 * A role's name, description and the permissions it grants, laid out as the
 * body and footer of a `SideSheet`. A built-in role keeps its name; a locked
 * one can't be changed at all.
 */
const RoleForm = (props: RoleFormProps) => {
  const {
    role,
    label,
    searchPermissions,
    createRole,
    updateRole,
    onSaved,
    onCancel,
    onBusyChange,
  } = props;
  const isNew = role === null;
  const locked = role?.locked ?? false;
  const readOnly = locked || (props.readOnly ?? false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CreateRoleData>({
    resolver: zodResolver(createRoleSchema),
    defaultValues: {
      name: role?.name ?? '',
      description: role?.description ?? '',
      permissionKeys: role?.permissions.map((permission) => permission.key) ?? [],
    },
  });

  const findPermissions = useOptionSearch(searchPermissions, permissionOption);
  // The form stores keys only. Their descriptions come from the saved role and
  // from search results, so every chosen permission can be shown in words.
  const [known, setKnown] = useState(
    () =>
      new Map<string, PermissionPickerOption>(
        (role?.permissions ?? []).map((permission) => [
          permission.key,
          permissionOption(permission),
        ]),
      ),
  );
  const toOptions = (keys: string[]) =>
    keys.map((key) => known.get(key) ?? permissionKeyOption(key));

  const onSubmit = async (data: CreateRoleData) => {
    setFormError(null);

    onBusyChange?.(true);
    const result = await (role ? updateRole({ ...data, id: role.id }) : createRole(data)).finally(
      () => onBusyChange?.(false),
    );
    if (!result.success) {
      setFormError(
        applyActionErrors(
          result,
          setError,
          ['name', 'description', 'permissionKeys'],
          'This role could not be saved.',
        ),
      );
      return;
    }

    onSaved();
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-label={label}
      // Fills the sheet, so the body scrolls and the footer stays at the bottom.
      className="flex min-h-0 flex-1 flex-col"
    >
      <SideSheetBody>
        {locked && (
          <p
            className="bg-muted/40 text-muted-foreground flex items-start gap-2 rounded-lg border border-border p-3 text-sm"
            data-testid="role-locked-notice"
          >
            <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            This role always holds every permission, and each deploy restores it, so it can&apos;t
            be changed here.
          </p>
        )}

        <Input
          label="Name"
          autoComplete="off"
          spellCheck={false}
          placeholder="e.g. reviewer"
          readOnly={!isNew && role.builtIn}
          disabled={readOnly || isSubmitting}
          error={errors.name?.message}
          hint={
            !isNew && role.builtIn
              ? 'Built-in roles keep their name.'
              : 'Lowercase letters, numbers and hyphens.'
          }
          testId="role-name"
          {...register('name')}
        />
        <Input
          label="Description"
          autoComplete="off"
          placeholder="What people with this role do"
          disabled={readOnly || isSubmitting}
          error={errors.description?.message}
          testId="role-description"
          {...register('description')}
        />

        <Controller
          control={control}
          name="permissionKeys"
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-3">
              <SearchPicker
                id="role-permissions"
                label="Permissions"
                description="Everyone with this role gets all of these."
                value={toOptions(field.value)}
                onChange={(options) => {
                  setKnown((current) => {
                    const next = new Map(current);
                    for (const option of options) {
                      if (option.permission.description) next.set(option.value, option);
                    }
                    return next;
                  });
                  field.onChange(options.map((option) => option.value));
                }}
                search={findPermissions}
                placeholder="Search permissions, e.g. post or publish"
                disabled={readOnly || isSubmitting}
                error={fieldState.error?.message}
                testId="role-permissions"
              />
              <SelectionList
                label="Permissions"
                items={toOptions(field.value)}
                onRemove={(option) =>
                  field.onChange(field.value.filter((key) => key !== option.value))
                }
                disabled={readOnly || isSubmitting}
                empty={{
                  title: 'No permissions yet',
                  description: 'Search above to add some.',
                  icon: KeyRound,
                }}
                testId="role-permissions-selected"
              />
            </div>
          )}
        />
      </SideSheetBody>

      <SideSheetFooter>
        <FormStatus error={formError} className="mr-auto" testId="role-status" />
        {readOnly ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Close
          </Button>
        ) : (
          <>
            <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </Button>
            <SubmitButton
              loading={isSubmitting}
              loadingText="Saving..."
              disabled={!isNew && !isDirty}
              data-testid="role-save"
            >
              {isNew ? 'Create role' : 'Save role'}
            </SubmitButton>
          </>
        )}
      </SideSheetFooter>
    </form>
  );
};

export default RoleForm;
