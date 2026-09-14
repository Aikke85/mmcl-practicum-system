export function Card({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white border border-border rounded-2xl p-5 sm:p-6 ${className}`}
    >
      {(title || action) && (
        <div className="flex items-center justify-between mb-4 sm:mb-5">
          {title && (
            <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
          )}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="bg-white border border-border rounded-2xl p-4 sm:p-5">
      <p className="text-xs font-medium text-muted mb-2">{label}</p>
      <p className="text-xl sm:text-2xl font-semibold text-ink mb-1">
        {value}
      </p>
      {hint && <p className="text-xs text-muted-light">{hint}</p>}
    </div>
  );
}
