type Tone = "red" | "green" | "amber" | "navy" | "blue";

const TONE_BG: Record<Tone, string> = {
  red: "bg-brand",
  green: "bg-success",
  amber: "bg-warn",
  navy: "bg-navy",
  blue: "bg-action",
};

export function Bar({
  value,
  tone = "red",
  h = 7,
}: {
  value: number;
  tone?: Tone;
  h?: number;
}) {
  return (
    <div
      style={{ height: h }}
      className="w-full rounded-full overflow-hidden bg-track"
    >
      <div
        style={{ width: `${value}%`, height: h }}
        className={`rounded-full ${TONE_BG[tone]}`}
      />
    </div>
  );
}
