import { MapPin } from "lucide-react";
import { Empty } from "@/components/ui/Form";
import type { Company } from "@/lib/types";

/**
 * Company location map using the OpenStreetMap embed (no extra dependency).
 * The frame covers every company with coordinates; each listed company links
 * to its exact pin on OpenStreetMap.
 */
export function CompanyMap({ companies, height = 280 }: { companies: Pick<Company, "id" | "name" | "city" | "lat" | "lng">[]; height?: number }) {
  const located = companies.filter((c) => c.lat !== null && c.lng !== null) as (Pick<Company, "id" | "name" | "city"> & { lat: number; lng: number })[];
  if (!located.length) return <Empty>No company coordinates recorded yet.</Empty>;

  const pad = 0.05;
  const minLat = Math.min(...located.map((c) => c.lat)) - pad;
  const maxLat = Math.max(...located.map((c) => c.lat)) + pad;
  const minLng = Math.min(...located.map((c) => c.lng)) - pad;
  const maxLng = Math.max(...located.map((c) => c.lng)) + pad;
  const single = located.length === 1 ? `&marker=${located[0].lat},${located[0].lng}` : "";
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${minLng},${minLat},${maxLng},${maxLat}&layer=mapnik${single}`;

  return (
    <div>
      <iframe title="Company locations" src={src} style={{ height }} className="mb-3 w-full rounded-xl border border-border" loading="lazy" />
      <div className="grid gap-2 sm:grid-cols-2">
        {located.map((c) => (
          <a
            key={c.id}
            href={`https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lng}#map=16/${c.lat}/${c.lng}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 text-xs hover:underline"
          >
            <MapPin size={12} className="shrink-0 text-brand" />
            <span className="font-medium text-ink">{c.name}</span>
            <span className="text-muted-light">{c.city}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
