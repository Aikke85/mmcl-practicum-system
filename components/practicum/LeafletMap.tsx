"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { Button, Select } from "@/components/ui/Form";
import { assignAdviser } from "@/app/coordinator/actions";
import { MOA_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/time";
import { GROUP_SIZE, UNASSIGNED_COLOR, assignableAdvisers, groupClosePins, type MapPin } from "@/lib/map";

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

/** Bigger with more students: hotspots. */
function pinSize(pin: MapPin) {
  const n = pin.students.length;
  return n > 0 ? Math.min(24 + 2 * n, 44) : 18;
}

/** A round badge drawn with HTML (no image files). */
function icon(pin: MapPin) {
  const n = pin.students.length;
  const size = pinSize(pin);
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

/** Companies too close to tell apart at this zoom: a white badge with how many are there. */
function groupIcon(n: number) {
  return L.divIcon({
    className: "practicum-group",
    iconSize: [GROUP_SIZE, GROUP_SIZE],
    iconAnchor: [GROUP_SIZE / 2, GROUP_SIZE / 2],
    popupAnchor: [0, -GROUP_SIZE / 2],
    html: `<span aria-hidden="true" data-count="${n}" style="display:flex;align-items:center;justify-content:center;width:${GROUP_SIZE}px;height:${GROUP_SIZE}px;border-radius:9999px;background:#fff;border:3px solid ${PLAIN_COLOR};box-shadow:0 1px 3px rgba(0,0,0,.4);color:${PLAIN_COLOR};font:700 13px/1 system-ui,sans-serif">${n}</span>`,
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

/**
 * Leaflet focuses the map on the first click, which made the portal's scrolling area jump to the map:
 * the pin moved from under the mouse and the click was lost. Focus without scrolling instead.
 */
function FocusInPlace() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    el.focus = () => HTMLElement.prototype.focus.call(el, { preventScroll: true });
  }, [map]);
  return null;
}

function PinPopup({ pin, adviserNames, assign }: { pin: MapPin; adviserNames: Map<string, string>; assign?: AssignOptions }) {
  const unassigned = pin.students.filter((s) => !s.adviserId);
  const offer = assign ? assignableAdvisers(pin, assign.advisers) : [];
  return (
    <div className="min-w-[200px] space-y-1 text-xs">
      <p className="text-sm font-semibold text-ink">
        {pin.href ? (
          <a href={pin.href} className="text-action underline">
            {pin.name}
          </a>
        ) : (
          pin.name
        )}
      </p>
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

/**
 * The pins at the current zoom. Pins whose badges would touch are drawn as one group badge
 * (WCAG 2.5.8: every badge stays a whole tap target); selecting it zooms in until they part.
 * At the closest zoom a group that is still together lists its companies in one popup.
 */
function Pins({
  viewKey,
  pins,
  adviserNames,
  assign,
}: {
  viewKey: string;
  pins: MapPin[];
  adviserNames: Map<string, string>;
  assign?: AssignOptions;
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const icons = useMemo(() => new Map(pins.map((p) => [p.companyId, icon(p)])), [pins]);
  const groups = useMemo(() => {
    const byId = new Map(pins.map((p) => [p.companyId, p]));
    const screen = pins.map((p) => {
      const at = map.project([p.lat, p.lng], zoom);
      return { id: p.companyId, x: at.x, y: at.y, size: pinSize(p) };
    });
    return groupClosePins(screen).map((ids) => ids.map((id) => byId.get(id)!));
  }, [map, pins, zoom]);
  const closest = zoom >= map.getMaxZoom();

  return groups.map((group) => {
    if (group.length === 1) {
      const pin = group[0];
      return (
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
      );
    }
    const names = group.map((p) => p.name).join(", ");
    const lat = group.reduce((n, p) => n + p.lat, 0) / group.length;
    const lng = group.reduce((n, p) => n + p.lng, 0) / group.length;
    return (
      <Marker
        key={`${viewKey}:group:${closest}:${group.map((p) => p.companyId).join(",")}`}
        position={[lat, lng]}
        icon={groupIcon(group.length)}
        keyboard
        title={`${group.length} companies close together: ${names}. ${closest ? "Select to list them" : "Select to zoom in"}`}
        eventHandlers={
          closest
            ? undefined
            : { click: () => map.fitBounds(L.latLngBounds(group.map((p) => [p.lat, p.lng] as [number, number])), { padding: [60, 60] }) }
        }
      >
        {closest && (
          <Popup>
            <div className="max-h-72 space-y-3 overflow-y-auto">
              {group.map((pin) => (
                <PinPopup key={pin.companyId} pin={pin} adviserNames={adviserNames} assign={assign} />
              ))}
            </div>
          </Popup>
        )}
      </Marker>
    );
  });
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
  return (
    <MapContainer
      center={[pins[0].lat, pins[0].lng]}
      zoom={13}
      scrollWheelZoom={false}
      style={{ height }}
      className="z-0 w-full rounded-xl border border-border"
    >
      <FocusInPlace />
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      />
      <FitBounds pins={pins} />
      <Pins viewKey={viewKey} pins={pins} adviserNames={adviserNames} assign={assign} />
    </MapContainer>
  );
}
