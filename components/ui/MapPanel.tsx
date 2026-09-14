import { MapPin } from "lucide-react";
import { COMPANIES } from "@/lib/data";

export function MapPanel({ small = false }: { small?: boolean }) {
  return (
    <div>
      <div
        className={`relative overflow-hidden rounded-xl bg-[#EEF1F5] mb-3 ${
          small ? "h-36" : "h-48 sm:h-56"
        }`}
      >
        {COMPANIES.map((c, i) => (
          <div
            key={i}
            style={{ left: `${c.pos[0]}%`, top: `${c.pos[1]}%` }}
            className="absolute -translate-x-1/2 -translate-y-full"
          >
            <MapPin
              size={small ? 18 : 24}
              className="text-brand"
              fill="currentColor"
              fillOpacity={0.15}
            />
          </div>
        ))}
      </div>
      <div className={small ? "space-y-1.5" : "grid sm:grid-cols-3 gap-2"}>
        {COMPANIES.map((c) => (
          <div key={c.name} className="flex items-center gap-2 text-xs">
            <MapPin size={12} className="text-brand shrink-0" />
            <span className="font-medium text-ink">{c.name}</span>
            <span className="text-muted-light">— {c.addr}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
