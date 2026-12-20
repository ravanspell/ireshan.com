'use client';

import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, Lock } from 'lucide-react';
import Input from '@atoms/Input/Input';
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
  permissionKeyOption,
  permissionOption,
  useOptionSearch,
  type PermissionPickerOption,
} from '@molecules/SearchPicker/options';
import { applyActionErrors, type ActionResult } from '@/lib/form-errors';
import type { SearchAction } from '@/lib/search';
import type { PermissionInfo } from '@modules/permission/permission.model';
import { createRoleSchema, type CreateRoleData, type UpdateRoleData } from '@modules/role/role.dto';
import type { RoleSummary } from '@modules/role/role.model';

export interface RoleSheetProps {
  /** The role to edit, or null for a new one. Re-mount (change `key`) to start from its saved state. */
  role: RoleSummary | null;
  /** Finds permissions to add. The catalog is never loaded whole. */
  searchPermissions: SearchAction<PermissionInfo>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  createRole: (data: CreateRoleData) => Promise<ActionResult>;
  updateRole: (data: UpdateRoleData) => Promise<ActionResult>;
  /** After a successful save, e.g. to refresh the list. */
  onSaved?: () => void;
  /** Shows the role without letting it change, for someone who may view roles but not edit them. */
  readOnly?: boolean;
}

/**
 * Side panel to create a role or edit one: name, description and the
 * permissions it grants. A built-in role keeps its name; a locked one is
 * shown read-only.
 */
const RoleSheet = (props: RoleSheetProps) => {
  const { role, searchPermissions, open, onOpenChange, createRole, updateRole, onSaved } = props;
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

  const close = (next: boolean) => {
    // Stay open while saving, so the outcome has somewhere to show.
    if (!next && isSubmitting) return;
    onOpenChange(next);
  };

  const onSubmit = async (data: CreateRoleData) => {
    setFormError(null);

    const result = role ? await updateRole({ ...data, id: role.id }) : await createRole(data);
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

    onOpenChange(false);
    onSaved?.();
  };

  const title = isNew ? 'New role' : readOnly ? role.name : `Edit ${role.name}`;
  const description = isNew
    ? 'A named set of permissions you can give to users.'
    : role.userCount === 1
      ? '1 user holds this role. Changes apply from their next request.'
      : `${role.userCount} users hold this role. Changes apply from their next request.`;

  return (
    <Sheet open={open} onOpenChange={close}>
      <SheetContent className="w-full gap-0 sm:max-w-lg" data-testid="role-sheet">
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
          aria-label={title}
        >
          <SheetHeader className="border-b border-border pr-12">
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>{description}</SheetDescription>
          </SheetHeader>

          <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 py-5">
            {locked && (
              <p
                className="bg-muted/40 text-muted-foreground flex items-start gap-2 rounded-lg border border-border p-3 text-sm"
                data-testid="role-locked-notice"
              >
                <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                This role always holds every permission, and each deploy restores it, so it
                can&apos;t be changed here.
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
          </div>

          <SheetFooter className="flex-row flex-wrap items-center justify-end gap-2 border-t border-border">
            <FormStatus error={formError} className="mr-auto" testId="role-status" />
            {readOnly ? (
              <Button type="button" variant="outline" onClick={() => close(false)}>
                Close
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => close(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={(!isNew && !isDirty) || isSubmitting}
                  data-testid="role-save"
                >
                  {isSubmitting ? 'Saving…' : isNew ? 'Create role' : 'Save role'}
                </Button>
              </>
            )}
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
};

export default RoleSheet;
