export function UnreadBadge({ count }: { count: number }) {
  if (count === 0) return null;

  return (
    <span className="absolute -top-2 left-2.5 min-w-4.5 rounded-full bg-destructive px-1 text-center text-[0.6875rem] leading-4.5 font-semibold text-white">
      {count > 9 ? "9+" : count}
      <span className="sr-only"> belum dibaca</span>
    </span>
  );
}