const COLORS = ["#0ea5e9", "#8b5cf6", "#ec4899", "#f97316", "#10b981", "#eab308", "#ef4444", "#6366f1"];

export function Avatar({
  user,
  size = 40,
}: {
  user: { displayName: string; username: string; avatarUrl: string | null };
  size?: number;
}) {
  const style = { width: size, height: size, fontSize: size * 0.42 };
  if (user.avatarUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.avatarUrl} alt="" style={style} className="shrink-0 rounded-full object-cover" />;
  }
  const color = COLORS[[...user.username].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
  return (
    <div
      style={{ ...style, background: color }}
      className="flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white"
      aria-hidden
    >
      {(user.displayName || user.username).charAt(0).toLocaleUpperCase("tr-TR")}
    </div>
  );
}
