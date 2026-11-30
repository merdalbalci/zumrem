import Link from "next/link";
import { Avatar } from "./Avatar";
import { FollowButton } from "./FollowButton";

export function UserRow({
  user,
  me,
  following,
}: {
  user: { id: string; username: string; displayName: string; avatarUrl: string | null; bio: string };
  me: string | null;
  following: boolean;
}) {
  return (
    <Link href={`/u/${user.username}`} className="flex gap-3 border-b border-line px-4 py-3 hover:bg-hover">
      <Avatar user={user} size={44} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.displayName}</p>
            <p className="truncate text-sm text-muted">@{user.username}</p>
          </div>
          {me !== user.id && <FollowButton userId={user.id} following={following} loggedIn={!!me} small />}
        </div>
        {user.bio && <p className="mt-1 line-clamp-2 text-sm">{user.bio}</p>}
      </div>
    </Link>
  );
}
