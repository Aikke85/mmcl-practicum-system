export function Card({
  title,
  action,
  children,
  className = "",
  id,
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <div
      id={id}
      className={`min-w-0 scroll-mt-20 bg-white border border-border rounded-xl p-4 sm:p-6 ${className}`}
    >
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">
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
    <div className="min-w-0 bg-white border border-border rounded-xl p-3.5 sm:p-5">
      <p className="text-xs font-medium text-muted mb-1.5 sm:mb-2">{label}</p>
      <p className="text-lg sm:text-2xl font-semibold text-ink mb-0.5 sm:mb-1">
        {value}
      </p>
      {hint && <p className="text-xs text-muted-light">{hint}</p>}
    </div>
  );
}
