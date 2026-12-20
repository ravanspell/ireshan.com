'use client';

import { KeyRound, UserCog } from 'lucide-react';
import { Badge } from '@/components/atoms/badge';
import { Button } from '@/components/atoms/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/atoms/table';
import Typography from '@atoms/Typography/Typography';
import UserIdentity from '@molecules/UserIdentity/UserIdentity';
import { formatDate } from '@lib/date';
import type { UserAccount } from '@modules/user/user.model';

export interface UserTableProps {
  users: UserAccount[];
  /** The search that produced `users`, for the empty state. */
  query?: string;
  /** Tags the signed-in user's row with "You". */
  currentUserId?: string;
  /** Opens the access editor. Omit for a read-only table. */
  onManage?: (user: UserAccount) => void;
}

/** Settings › Users: who has access, and through which roles and grants. */
const UserTable = ({ users, query, currentUserId, onManage }: UserTableProps) => {
  if (users.length === 0) {
    return (
      <div
        data-testid="users-empty"
        className="flex flex-col items-start gap-2 rounded-lg border border-dashed border-border p-8"
      >
        <Typography
          variant="h3"
          as="h3"
          className="text-base font-semibold"
          text={query ? `No users match “${query}”` : 'No users yet'}
        />
        <Typography
          as="p"
          className="text-muted-foreground text-sm"
          text={
            query
              ? 'Try part of their email address or name.'
              : 'People appear here once they have signed up.'
          }
        />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <Table data-testid="users-table">
        <TableHeader className="bg-muted/40">
          <TableRow>
            <TableHead className="px-4">User</TableHead>
            <TableHead>Roles</TableHead>
            <TableHead className="hidden md:table-cell">Direct permissions</TableHead>
            <TableHead className="hidden lg:table-cell">Last sign-in</TableHead>
            {onManage && (
              <TableHead className="w-0 px-4">
                <span className="sr-only">Actions</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
              <TableCell className="max-w-72 px-4 py-3">
                <UserIdentity
                  name={user.name}
                  email={user.email}
                  avatarUrl={user.avatarUrl}
                  tag={user.id === currentUserId ? 'You' : undefined}
                />
              </TableCell>

              <TableCell className="whitespace-normal">
                {user.roles.length > 0 ? (
                  <ul className="flex flex-wrap gap-1" aria-label="Roles">
                    {user.roles.map((role) => (
                      <li key={role.id}>
                        <Badge variant="secondary">{role.name}</Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-muted-foreground text-sm">No roles</span>
                )}
              </TableCell>

              <TableCell className="hidden md:table-cell">
                {user.directPermissions.length > 0 ? (
                  <Badge
                    variant="outline"
                    title={user.directPermissions.join(', ')}
                    className="font-normal"
                  >
                    <KeyRound aria-hidden="true" />
                    {user.directPermissions.length}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground text-sm">None</span>
                )}
              </TableCell>

              <TableCell className="text-muted-foreground hidden text-sm lg:table-cell">
                {user.lastSignInAt ? (
                  <time dateTime={user.lastSignInAt.toISOString()}>
                    {formatDate(user.lastSignInAt)}
                  </time>
                ) : (
                  'Never'
                )}
              </TableCell>

              {onManage && (
                <TableCell className="px-4 text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onManage(user)}
                    aria-label={`Manage access for ${user.name || user.email}`}
                    data-testid={`user-manage-${user.id}`}
                  >
                    <UserCog aria-hidden="true" />
                    {/* Icon-only on phones, so the name keeps the room. */}
                    <span className="hidden sm:inline">Manage access</span>
                  </Button>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default UserTable;
