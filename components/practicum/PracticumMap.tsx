"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { MapPin as PinIcon } from "lucide-react";
import { Empty } from "@/components/ui/Form";
import type { LegendRow, MapPin } from "@/lib/map";
import type { AssignOptions } from "@/components/practicum/LeafletMap";

// Leaflet needs `window`, so the map itself loads in the browser only.
const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-xl bg-surface" />,
});

type View = { key: string; label: string; pins: MapPin[] };

/**
 * The company map (docs/system-definition.md 4.4). Each role passes its own views:
 * coordinator (assignments + plain), adviser (visits + plain), student (plain only).
 * Under the map, a text list of the same pins for keyboard and screen-reader users.
 */
export function PracticumMap({
  views,
  legend,
  unlocated = [],
  assign,
  emptyText,
  height = 360,
}: {
  views: View[];
  legend?: LegendRow[];
  unlocated?: string[];
  assign?: AssignOptions;
  emptyText: string;
  height?: number;
}) {
  const [active, setActive] = useState(views[0]?.key);
  const index = Math.max(0, views.findIndex((v) => v.key === active));
  const view = views[index];
  const first = index === 0;
  const adviserNames = useMemo(
    () => new Map((legend ?? []).filter((r) => r.adviserId).map((r) => [r.adviserId!, r.name])),
    [legend],
  );

  return (
    <div className="space-y-3">
      {views.length > 1 && (
        <div role="group" aria-label="Map view" className="inline-flex rounded-lg border border-border p-0.5">
          {views.map((v) => (
            <button
              key={v.key}
              type="button"
              aria-pressed={v.key === view.key}
              onClick={() => setActive(v.key)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${v.key === view.key ? "bg-action text-white" : "text-ink hover:bg-surface"}`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}

      {view.pins.length === 0 ? (
        <Empty>{emptyText}</Empty>
      ) : (
        <div style={{ height }}>
          <LeafletMap viewKey={view.key} pins={view.pins} height={height} adviserNames={adviserNames} assign={first ? assign : undefined} />
        </div>
      )}

      {first && legend && legend.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-semibold text-ink">Advisers</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" data-testid="map-legend">
            {legend.map((r) => (
              <li key={r.adviserId ?? "none"} className="flex items-center gap-1.5" data-adviser={r.adviserId ?? ""}>
                <span aria-hidden className="inline-block h-3 w-3 rounded-full" style={{ background: r.color }} />
                <span className="text-ink">{r.name}</span>
                <span data-count>{r.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {first && unlocated.length > 0 && (
        <p className="text-xs text-muted">
          {unlocated.length} compan{unlocated.length === 1 ? "y has" : "ies have"} no location yet: {unlocated.join(", ")}
        </p>
      )}

      {view.pins.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2" aria-label="Companies on the map">
          {view.pins.map((p) => (
            <li key={p.companyId} className="flex items-center gap-2 text-xs">
              <PinIcon size={12} aria-hidden className="shrink-0 text-action" />
              {p.href ? (
                <a href={p.href} className="font-medium text-action hover:underline">
                  {p.name}
                </a>
              ) : (
                <span className="font-medium text-ink">{p.name}</span>
              )}
              <span className="text-muted-light">{p.city}</span>
              {p.students.length > 0 && <span className="text-muted">· {p.students.length} student{p.students.length === 1 ? "" : "s"}</span>}
              {p.visit && <span className="text-muted">· {p.visit === "visited" ? "Visited" : p.visit === "partly" ? "Partly visited" : "Not yet visited"}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
