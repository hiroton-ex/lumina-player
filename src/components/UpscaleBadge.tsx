interface Props {
  active: boolean;
  notice: string | null;
}

export function UpscaleBadge({ active, notice }: Props) {
  if (!active || !notice) return null;

  const applied = notice.startsWith("超解像 ") && notice.includes("→");

  return (
    <span
      className={`absolute top-4 left-4 z-10 text-xs px-2 py-1 rounded-md max-w-[min(100%,280px)] truncate ${
        applied
          ? "bg-lumina-500/90 text-white"
          : "bg-amber-500/90 text-black"
      }`}
      title={notice}
    >
      {notice}
    </span>
  );
}