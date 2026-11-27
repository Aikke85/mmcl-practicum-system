"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { Button, Select } from "@/components/ui/Form";
import { assignAdviser } from "@/app/coordinator/actions";
import { MOA_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/time";
import { UNASSIGNED_COLOR, assignableAdvisers, type MapPin } from "@/lib/map";

/** Plain-view pins (no students): the navy of the app's header. */
const PLAIN_COLOR = "#00204E";
const VISIT_COLOR = { visited: "#047857", partly: "#B45309", not_visited: UNASSIGNED_COLOR } as const;

export type AssignOptions = { advisers: { adviserId: string; label: string; programId: string | null }[] };

function fill(pin: MapPin) {
  if (pin.visit) return VISIT_COLOR[pin.visit];
  if (!pin.students.length) return PLAIN_COLOR;
  if (pin.colors.length === 0) return UNASSIGNED_COLOR;
  if (pin.colors.length === 1) return pin.colors[0];
  const step = 100 / pin.colors.length;
  const stops = pin.colors.map((c, i) => `${c} ${i * step}% ${(i + 1) * step}%`).join(", ");
  return `conic-gradient(${stops})`;
}

/** A round badge drawn with HTML (no image files). Bigger with more students: hotspots. */
function icon(pin: MapPin) {
  const n = pin.students.length;
  const size = n > 0 ? Math.min(24 + 2 * n, 44) : 18;
  const label = pin.visit === "visited" ? "✓" : n > 0 ? String(n) : "";
  const visit = pin.visit ? ` data-visit="${pin.visit}"` : "";
  return L.divIcon({
    className: "practicum-pin",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<span aria-hidden="true"${visit} style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${fill(pin)};border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.4);color:#fff;font:600 12px/1 system-ui,sans-serif">${label}</span>`,
  });
}

function pinTitle(pin: MapPin) {
  if (!pin.students.length) return pin.name;
  return `${pin.name}, ${pin.students.length} student${pin.students.length === 1 ? "" : "s"}`;
}

/** Fit the map to the pins whenever the pins change (view toggle, new data). */
function FitBounds({ pins }: { pins: MapPin[] }) {
  const map = useMap();
  useEffect(() => {
    if (pins.length === 1) map.setView([pins[0].lat, pins[0].lng], 15);
    else if (pins.length > 1) map.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng] as [number, number])), { padding: [40, 40] });
  }, [map, pins]);
  return null;
}

function PinPopup({ pin, adviserNames, assign }: { pin: MapPin; adviserNames: Map<string, string>; assign?: AssignOptions }) {
  const unassigned = pin.students.filter((s) => !s.adviserId);
  const offer = assign ? assignableAdvisers(pin, assign.advisers) : [];
  return (
    <div className="min-w-[200px] space-y-1 text-xs">
      <p className="text-sm font-semibold text-ink">{pin.name}</p>
      {(pin.address || pin.city) && <p className="text-muted">{[pin.address, pin.city].filter(Boolean).join(", ")}</p>}
      {pin.industry && <p className="text-muted">{pin.industry}</p>}
      <p className="text-muted">
        {MOA_LABEL[pin.moaStatus]}
        {pin.moaExpiresOn ? `, until ${formatDate(pin.moaExpiresOn)}` : ""}
      </p>
      {pin.postings.length > 0 && (
        <div>
          <p className="font-medium text-ink">Open postings</p>
          <ul className="list-disc pl-4">
            {pin.postings.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
      )}
      {pin.students.length > 0 && (
        <ul className="space-y-0.5 border-t border-border pt-1">
          {pin.students.map((s) => (
            <li key={s.placementId}>
              <span className="font-medium text-ink">{s.name}</span>
              {" · "}
              {pin.visit
                ? s.visited
                  ? "Visited"
                  : "Not yet visited"
                : s.adviserId
                  ? adviserNames.get(s.adviserId) ?? "Adviser"
                  : "No adviser yet"}
            </li>
          ))}
        </ul>
      )}
      {assign && unassigned.length > 0 && offer.length === 0 && (
        <p className="border-t border-border pt-2 text-muted">Assign these students in the form below the map (they are from different programs, or no adviser of their program is active).</p>
      )}
      {assign && unassigned.length > 0 && offer.length > 0 && (
        <form action={assignAdviser} className="space-y-2 border-t border-border pt-2">
          {unassigned.map((s) => (
            <input key={s.placementId} type="hidden" name="placement_id" value={s.placementId} />
          ))}
          <label className="block">
            <span className="mb-1 block font-medium text-ink">Practicum adviser</span>
            <Select name="adviser_id" required defaultValue="">
              <option value="" disabled>
                Choose an adviser
              </option>
              {offer.map((a) => (
                <option key={a.adviserId} value={a.adviserId}>
                  {a.label}
                </option>
              ))}
            </Select>
          </label>
          <Button pendingText="Assigning…">Assign to all unassigned here</Button>
        </form>
      )}
    </div>
  );
}

export default function LeafletMap({
  viewKey,
  pins,
  height,
  adviserNames,
  assign,
}: {
  viewKey: string;
  pins: MapPin[];
  height: number;
  adviserNames: Map<string, string>;
  assign?: AssignOptions;
}) {
  const icons = useMemo(() => new Map(pins.map((p) => [p.companyId, icon(p)])), [pins]);
  return (
    <MapContainer
      center={[pins[0].lat, pins[0].lng]}
      zoom={13}
      scrollWheelZoom={false}
      style={{ height }}
      className="z-0 w-full rounded-xl border border-border"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      />
      <FitBounds pins={pins} />
      {pins.map((pin) => (
        <Marker
          // Leaflet keeps a marker's first title, so each view gets its own markers (review I-2).
          key={`${viewKey}:${pin.companyId}`}
          position={[pin.lat, pin.lng]}
          icon={icons.get(pin.companyId)!}
          keyboard
          title={pinTitle(pin)}
        >
          <Popup>
            <PinPopup pin={pin} adviserNames={adviserNames} assign={assign} />
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
