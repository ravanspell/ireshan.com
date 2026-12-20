import { Avatar, AvatarFallback, AvatarImage } from '@/components/atoms/avatar';
import { cn, initials } from '@/lib/utils';

export interface UserIdentityProps {
  /** Display name. Null falls back to the email. */
  name: string | null;
  email: string;
  avatarUrl?: string | null;
  /** Small badge after the name, e.g. "You". */
  tag?: string;
  className?: string;
}

/** Avatar, name and email of one user, for lists and headers. */
const UserIdentity = ({ name, email, avatarUrl, tag, className }: UserIdentityProps) => {
  const displayName = name || email;

  return (
    <div className={cn('flex min-w-0 items-center gap-3', className)}>
      <Avatar className="size-9">
        {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
        <AvatarFallback className="text-xs">{initials(displayName)}</AvatarFallback>
      </Avatar>
      <div className="grid min-w-0 text-sm leading-tight">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium">{displayName}</span>
          {tag && (
            <span className="text-muted-foreground shrink-0 rounded-full border border-border px-1.5 text-[11px] leading-4">
              {tag}
            </span>
          )}
        </span>
        {name && <span className="text-muted-foreground truncate text-xs">{email}</span>}
      </div>
    </div>
  );
};

export default UserIdentity;
