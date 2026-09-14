type Tone = "neutral" | "red" | "green" | "amber" | "blue" | "navy";

const TONE_CLASSES: Record<Tone, string> = {
  neutral: "bg-[#F1F2F4] text-muted",
  red: "bg-brand-soft text-brand",
  green: "bg-success-soft text-success",
  amber: "bg-warn-soft text-warn",
  blue: "bg-info-soft text-info",
  navy: "bg-navy-soft text-navy",
};

export function Pill({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: Tone;
}) {
  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}
