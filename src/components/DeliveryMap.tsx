
"use client";

import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type Point = {
  lat: number;
  lon: number;
};

type Props = {
  pickup: Point | null;
  delivery: Point | null;
  onPickupChange: (point: Point) => void;
  onDeliveryChange: (point: Point) => void;
};

const createIcon = (letter: string, color: string) =>
  L.divIcon({
    className: "",
    html: `<div style="
      width:30px;height:30px;border-radius:50%;
      background:${color};color:white;
      display:flex;align-items:center;justify-content:center;
      font-weight:700;border:3px solid white;
      box-shadow:0 2px 8px #0006
    ">${letter}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

const pickupIcon = createIcon("A", "#06b6d4");
const deliveryIcon = createIcon("B", "#f59e0b");

function MapUpdater({
  pickup,
  delivery,
}: {
  pickup: Point | null;
  delivery: Point | null;
}) {
  const map = useMap();

  useEffect(() => {
    const points = [pickup, delivery].filter(
      (point): point is Point => point !== null
    );

    if (points.length === 2) {
      map.fitBounds(
        points.map(
          (point) => [point.lat, point.lon] as [number, number]
        ),
        { padding: [35, 35] }
      );
    } else if (points.length === 1) {
      map.setView([points[0].lat, points[0].lon], 14);
    }
  }, [pickup, delivery, map]);

  return null;
}

function MapClickHandler({
  onPickupChange,
  onDeliveryChange,
}: {
  onPickupChange: (point: Point) => void;
  onDeliveryChange: (point: Point) => void;
}) {
  useMapEvents({
    click(event) {
      const point = {
        lat: event.latlng.lat,
        lon: event.latlng.lng,
      };

      onPickupChange(point);
    },
  });

  return null;
}

export default function DeliveryMap({
  pickup,
  delivery,
  onPickupChange,
  onDeliveryChange,
}: Props) {
  const center: [number, number] = [51.1282, 71.4304];

  return (
    <div className="h-[260px] w-full overflow-hidden rounded-2xl border border-white/10">
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler
          onPickupChange={onPickupChange}
          onDeliveryChange={onDeliveryChange}
        />

        {pickup && (
          <Marker
            position={[pickup.lat, pickup.lon]}
            icon={pickupIcon}
          />
        )}

        {delivery && (
          <Marker
            position={[delivery.lat, delivery.lon]}
            icon={deliveryIcon}
          />
        )}

        {pickup && delivery && (
          <Polyline
            positions={[
              [pickup.lat, pickup.lon],
              [delivery.lat, delivery.lon],
            ]}
            pathOptions={{
              color: "#06b6d4",
              weight: 4,
            }}
          />
        )}

        <MapUpdater pickup={pickup} delivery={delivery} />
      </MapContainer>
    </div>
  );
}
