'use client';

import { Eye, Lock, SquarePen, Trash2 } from 'lucide-react';
import { Badge } from '@/components/atoms/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/atoms/table';
import ActionMenu, { type ActionMenuItem } from '@molecules/ActionMenu/ActionMenu';
import type { RoleSummary } from '@modules/role/role.model';

export interface RoleTableProps {
  roles: RoleSummary[];
  /** Size of the permission catalog, for "6 of 14". */
  permissionCount: number;
  /** Opens the role editor (read-only for a locked role). */
  onEdit?: (role: RoleSummary) => void;
  /** Asks to delete a custom role. Built-in roles never offer it. */
  onDelete?: (role: RoleSummary) => void;
}

/** Settings › Roles: every role, what it grants and how many people hold it. */
const RoleTable = ({ roles, permissionCount, onEdit, onDelete }: RoleTableProps) => {
  const hasActions = !!onEdit || !!onDelete;

  const actionsFor = (role: RoleSummary): ActionMenuItem[] => [
    ...(onEdit
      ? [
          {
            label: role.locked ? 'View role' : 'Edit role',
            icon: role.locked ? Eye : SquarePen,
            onSelect: () => onEdit(role),
            testId: `role-edit-${role.name}`,
          },
        ]
      : []),
    ...(onDelete && !role.builtIn
      ? [
          {
            label: 'Delete role',
            icon: Trash2,
            variant: 'destructive' as const,
            onSelect: () => onDelete(role),
            testId: `role-delete-${role.name}`,
          },
        ]
      : []),
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <Table data-testid="roles-table">
        <TableHeader className="bg-muted/40">
          <TableRow>
            <TableHead className="px-4">Role</TableHead>
            <TableHead>Permissions</TableHead>
            <TableHead className="hidden sm:table-cell">Users</TableHead>
            {hasActions && (
              <TableHead className="w-0 px-4">
                <span className="sr-only">Actions</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {roles.map((role) => (
            <TableRow key={role.id} data-testid={`role-row-${role.name}`}>
              <TableCell className="px-4 py-3 whitespace-normal">
                <div className="flex flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{role.name}</span>
                    {role.builtIn && <Badge variant="secondary">Built-in</Badge>}
                    {role.locked && (
                      <Badge variant="outline" className="text-muted-foreground font-normal">
                        <Lock aria-hidden="true" />
                        Read-only
                      </Badge>
                    )}
                  </span>
                  {role.description && (
                    <span className="text-muted-foreground max-w-prose text-xs">
                      {role.description}
                    </span>
                  )}
                </div>
              </TableCell>

              <TableCell className="text-sm tabular-nums">
                {role.permissions.length === permissionCount
                  ? 'All'
                  : `${role.permissions.length} of ${permissionCount}`}
              </TableCell>

              <TableCell className="text-muted-foreground hidden text-sm tabular-nums sm:table-cell">
                {role.userCount === 1 ? '1 user' : `${role.userCount} users`}
              </TableCell>

              {hasActions && (
                <TableCell className="px-4 text-right">
                  <ActionMenu
                    label={`Actions for ${role.name}`}
                    items={actionsFor(role)}
                    testId={`role-actions-${role.name}`}
                  />
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default RoleTable;
