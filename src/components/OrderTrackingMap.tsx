
"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type Point = {
  lat: number;
  lon: number;
};

type Props = {
  pickupAddress: string;
  deliveryAddress: string;
  status: string;
  flightStartedAt?: string | null;
};

async function findAddress(address: string): Promise<Point | null> {
  const response = await fetch(
    `https://photon.komoot.io/api/?q=${encodeURIComponent(
      address + ", Astana, Kazakhstan"
    )}&limit=5`
  );

  if (!response.ok) return null;

  const data = await response.json();
  const feature = data.features?.[0];

  if (!feature) return null;

  return {
    lat: feature.geometry.coordinates[1],
    lon: feature.geometry.coordinates[0],
  };
}

const createPointIcon = (letter: string, color: string) =>
  L.divIcon({
    className: "",
    html: `<div style="width:34px;height:34px;border-radius:50%;background:${color};color:white;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;border:3px solid white;box-shadow:0 3px 12px #0006">${letter}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });

const pickupIcon = createPointIcon("A", "#0891b2");
const deliveryIcon = createPointIcon("B", "#d97706");

const droneIcon = L.divIcon({
  className: "",
  html: `<div style="width:46px;height:46px;border-radius:50%;background:#0891b2;border:3px solid white;box-shadow:0 0 20px #06b6d4aa;display:flex;align-items:center;justify-content:center">
    <svg width="29" height="29" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 8v8M8 12h8"/><circle cx="12" cy="12" r="3"/>
      <path d="M9 9 6 6M15 9l3-3M9 15l-3 3M15 15l3 3"/>
      <path d="M3 5h4M17 5h4M3 19h4M17 19h4"/>
    </svg>
  </div>`,
  iconSize: [46, 46],
  iconAnchor: [23, 23],
});

export default function OrderTrackingMap({
  pickupAddress,
  deliveryAddress,
  status,
  flightStartedAt,
}: Props) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const droneMarkerRef = useRef<L.Marker | null>(null);

  const [pickup, setPickup] = useState<Point | null>(null);
  const [delivery, setDelivery] = useState<Point | null>(null);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Мекенжайларды координаталарға айналдыру
  useEffect(() => {
    let cancelled = false;

    async function loadLocations() {
      setLoading(true);
      setError("");
      setPickup(null);
      setDelivery(null);

      try {
        const [a, b] = await Promise.all([
          findAddress(pickupAddress),
          findAddress(deliveryAddress),
        ]);

        if (cancelled) return;

        if (!a || !b) {
          setError("Мекенжайлардың бірі картадан табылмады.");
          return;
        }

        setPickup(a);
        setDelivery(b);
      } catch {
        if (!cancelled) setError("Картаны жүктеу мүмкін болмады.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadLocations();

    return () => {
      cancelled = true;
    };
  }, [pickupAddress, deliveryAddress]);

  // Прогресс flight_started_at уақытына байланысты
  useEffect(() => {
    if (status !== "Жеткізілуде" || !flightStartedAt) {
      setProgress(
        ["Жеткізілді", "Аяқталды"].includes(status) ? 1 : 0
      );
      return;
    }

    const started = new Date(flightStartedAt).getTime();

    const updateProgress = () => {
      const elapsed = Math.max(0, Date.now() - started);
      setProgress(Math.min(elapsed / 60000, 1));
    };

    updateProgress();

    const timer = window.setInterval(updateProgress, 100);

    return () => window.clearInterval(timer);
  }, [status, flightStartedAt]);

  // Leaflet картасын құру
  useEffect(() => {
    const container = mapElementRef.current;

    if (!container || !pickup || !delivery) return;

    let map: L.Map | null = null;
    let resizeTimer: number | undefined;

    try {
      map = L.map(container, {
        center: [pickup.lat, pickup.lon],
        zoom: 12,
        scrollWheelZoom: false,
        zoomControl: true,
      });

      L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 19,
        }
      ).addTo(map);

      L.polyline(
        [
          [pickup.lat, pickup.lon],
          [delivery.lat, delivery.lon],
        ],
        {
          color: "#06b6d4",
          weight: 4,
          dashArray: "9 8",
        }
      ).addTo(map);

      L.marker([pickup.lat, pickup.lon], {
        icon: pickupIcon,
      }).addTo(map);

      L.marker([delivery.lat, delivery.lon], {
        icon: deliveryIcon,
      }).addTo(map);

      const droneLat =
        pickup.lat + (delivery.lat - pickup.lat) * progress;
      const droneLon =
        pickup.lon + (delivery.lon - pickup.lon) * progress;

      droneMarkerRef.current = L.marker(
        [droneLat, droneLon],
        { icon: droneIcon }
      ).addTo(map);

      map.fitBounds(
        [
          [pickup.lat, pickup.lon],
          [delivery.lat, delivery.lon],
        ],
        { padding: [45, 45] }
      );

      resizeTimer = window.setTimeout(() => {
        map?.invalidateSize();
      }, 200);
    } catch (err) {
      console.error("Leaflet map initialization error:", err);
      setError("Картаны іске қосу мүмкін болмады.");
    }

    return () => {
      if (resizeTimer !== undefined) {
        window.clearTimeout(resizeTimer);
      }

      droneMarkerRef.current = null;

      if (map) {
        map.off();
        map.remove();
        map = null;
      }
    };
  }, [pickup, delivery]);

  // Дрон орнын жаңарту
  useEffect(() => {
    if (!pickup || !delivery || !droneMarkerRef.current) return;

    const lat =
      pickup.lat + (delivery.lat - pickup.lat) * progress;
    const lon =
      pickup.lon + (delivery.lon - pickup.lon) * progress;

    droneMarkerRef.current.setLatLng([lat, lon]);
  }, [progress, pickup, delivery]);

  const isMoving = status === "Жеткізілуде";

  if (loading) {
    return (
      <div className="flex h-[340px] items-center justify-center rounded-2xl border border-white/10 bg-[#0c1728] text-sm text-gray-400">
        Карта жүктелуде...
      </div>
    );
  }

  if (error || !pickup || !delivery) {
    return (
      <div className="flex h-[220px] items-center justify-center rounded-2xl border border-white/10 bg-[#0c1728] p-5 text-center text-sm text-gray-400">
        {error || "Карта қолжетімсіз."}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0c1728]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#111c2e] px-5 py-4">
        <div>
          <h3 className="font-bold text-white">
            Тапсырысты бақылау
          </h3>
          <p className="mt-1 text-xs text-gray-400">
            Жеткізу бағыты және дронның орналасуы
          </p>
        </div>

        <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-bold text-cyan-400">
          {status}
        </span>
      </div>

      <div
        ref={mapElementRef}
        className="h-[340px] w-full"
        style={{ minHeight: "340px", background: "#e5e7eb" }}
      />

      <div className="border-t border-white/10 bg-[#111c2e] p-5">
        <div className="mb-3 flex items-center justify-between text-sm">
          <span className="text-gray-400">Жеткізу барысы</span>
          <span className="font-bold text-cyan-400">
            {Math.round(progress * 100)}%
          </span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-cyan-400 transition-all duration-100"
            style={{ width: `${progress * 100}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
          <div>
            <p className="font-bold text-cyan-400">
              A — Алу нүктесі
            </p>
            <p className="mt-1 text-gray-400">{pickupAddress}</p>
          </div>

          <div>
            <p className="font-bold text-amber-400">
              B — Жеткізу нүктесі
            </p>
            <p className="mt-1 text-gray-400">{deliveryAddress}</p>
          </div>
        </div>

        {isMoving && (
          <p className="mt-4 text-xs text-gray-500">
            Дронның ұшу уақыты: 60 секунд.
          </p>
        )}
      </div>
    </div>
  );
}
