const borderColors = {
  red: "border-t-status-danger",
  green: "border-t-status-success",
  amber: "border-t-status-warning",
};

export function CrisisColumn({
  number,
  title,
  subtitle,
  hint,
  lines,
  color,
}: {
  number: number;
  title: string;
  subtitle: string;
  hint: string;
  lines: number;
  color: "red" | "green" | "amber";
}) {
  return (
    <div
      className={`rounded-lg border border-foreground/10 border-t-4 ${borderColors[color]} p-4`}
    >
      <div className="flex items-center gap-2">
        <span className="flex size-6 items-center justify-center rounded-full bg-foreground/10 text-xs font-bold">
          {number}
        </span>
        <h2 className="font-heading text-sm font-semibold leading-tight">
          {title}
        </h2>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
      <p className="mt-2 text-2xs italic text-muted-foreground">
        {hint}
      </p>
      <div className="mt-3 space-y-3">
        {Array.from({ length: lines }, (_, i) => (
          <div
            key={`line-${i}`}
            className="h-6 border-b border-dashed border-foreground/25"
          />
        ))}
      </div>
    </div>
  );
}
