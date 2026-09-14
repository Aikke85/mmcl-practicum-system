export function Logo({ size = 32 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size }}
      className="shrink-0 rounded-md bg-brand flex items-center justify-center"
    >
      <span
        style={{ fontSize: size * 0.5 }}
        className="font-bold leading-none text-white"
      >
        M
      </span>
    </div>
  );
}
