"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { Map as LeafletMap, LayerGroup } from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Plane,
  Battery,
  MapPin,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Send,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type DroneStatus =
  | "Бос"
  | "Ұшуда"
  | "Зарядталуда"
  | "Техникалық жұмыс жүргізілуде"
  | "Ақау анықталды"
  | "Толық техникалық жарамсыз";

type Drone = {
  id: string;
  drone_number: string;
  status: DroneStatus;
  battery_percent: number;
  current_lat: number | null;
  current_lon: number | null;
  unavailable_reason: string | null;
  admin_message: string | null;
  admin_message_at: string | null;
};

type Order = {
  id: string;
  order_number: string;
  delivery_address: string;
  pickup_address: string;
  status: string;
  drone_id: string | null;
  flight_started_at: string | null;
};

type DroneStats = {
  drone_id: string;
  total_orders: number | null;
  completed_flights: number | null;
  active_flights: number | null;
  cancelled_orders: number | null;
  total_distance_km: number | string | null;
  average_duration_seconds: number | null;
};

function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(Number(seconds))) {
    return "Әзірге жоқ";
  }

  const totalSeconds = Math.max(0, Math.round(Number(seconds)));
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;

  if (minutes === 0) return `${remainingSeconds} сек.`;
  if (remainingSeconds === 0) return `${minutes} мин.`;
  return `${minutes} мин. ${remainingSeconds} сек.`;
}

type Point = {
  lat: number;
  lon: number;
};

const HUB_ADDRESS = "Жиембет жырау 2, Астана, Қазақстан";

const statusStyles: Record<DroneStatus, string> = {
  Бос: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  Ұшуда: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
  Зарядталуда: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  "Техникалық жұмыс жүргізілуде":
    "bg-blue-500/10 text-blue-400 border-blue-500/20",
  "Ақау анықталды":
    "bg-orange-500/10 text-orange-400 border-orange-500/20",
  "Толық техникалық жарамсыз":
    "bg-red-500/10 text-red-400 border-red-500/20",
};

async function findAddress(address: string): Promise<Point | null> {
  try {
    const response = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(address)}&limit=5`
    );

    if (!response.ok) return null;

    const data = await response.json();
    const coordinates = data.features?.[0]?.geometry?.coordinates;

    if (!coordinates) return null;

    return {
      lat: coordinates[1],
      lon: coordinates[0],
    };
  } catch {
    return null;
  }
}

export default function AdminDronesPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<LayerGroup | null>(null);

  const [drones, setDrones] = useState<Drone[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [droneStats, setDroneStats] = useState<Record<string, DroneStats>>({});
  const [hub, setHub] = useState<Point | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [mapError, setMapError] = useState("");
  const [highlightedDroneId, setHighlightedDroneId] = useState<string | null>(
    null
  );

  const loadData = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || profile?.role !== "ADMIN") {
      router.replace("/");
      return;
    }

    const [droneResult, orderResult, statsResult] = await Promise.all([
      supabase
        .from("drones")
        .select("*")
        .order("drone_number", { ascending: true }),

      supabase
        .from("orders")
        .select(
          "id, order_number, delivery_address, pickup_address, status, drone_id, flight_started_at"
        )
        .eq("status", "Жеткізілуде"),

      supabase
        .from("drone_statistics")
        .select(
          "drone_id, total_orders, completed_flights, active_flights, cancelled_orders, total_distance_km, average_duration_seconds"
        ),
    ]);

    if (droneResult.error) {
      setNotice("Дрондарды жүктеу қатесі: " + droneResult.error.message);
    } else {
      setDrones((droneResult.data || []) as Drone[]);
    }

    if (!orderResult.error) {
      setOrders((orderResult.data || []) as Order[]);
    }

    if (statsResult.error) {
      setNotice("Дрон статистикасын жүктеу қатесі: " + statsResult.error.message);
    } else {
      const statsMap = (statsResult.data || []).reduce(
  (result: Record<string, DroneStats>, item: DroneStats) => {
    result[item.drone_id] = item;
    return result;
  },
  {} as Record<string, DroneStats>
  );

      setDroneStats(statsMap);
    }

    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    loadData();

    const channel = supabase
      .channel("admin-drones-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "drones",
        },
        () => loadData()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        () => loadData()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "drone_flight_logs",
        },
        () => loadData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadData, supabase]);

  // Қоңыраудан келген дронды белгілеу және оған айналдыру
  useEffect(() => {
    if (loading || drones.length === 0) return;

    const targetId = new URLSearchParams(window.location.search).get("drone");

    if (!targetId) return;

    const targetDrone = drones.find((drone) => drone.id === targetId);

    if (!targetDrone) return;

    setHighlightedDroneId(targetId);

    const timer = window.setTimeout(() => {
      document
        .getElementById(`drone-${targetId}`)
        ?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [drones, loading]);

  // Картаны браузерде ғана іске қосу
  useEffect(() => {
    if (loading) return;

    let cancelled = false;
    let createdMap: LeafletMap | null = null;

    async function initializeMap() {
      const container = mapElementRef.current;

      if (!container) return;

      try {
        const leafletModule = await import("leaflet");
        const L = leafletModule.default;

        if (cancelled) return;

        const point = await findAddress(HUB_ADDRESS);

        if (cancelled) return;

        if (!point) {
          setMapError(
            "Q'Fly хабының мекенжайын картадан табу мүмкін болмады."
          );
          return;
        }

        setHub(point);

        if (mapRef.current) return;

        const map = L.map(container, {
          center: [point.lat, point.lon],
          zoom: 14,
          scrollWheelZoom: true,
          zoomControl: true,
        });

        createdMap = map;
        mapRef.current = map;

        L.tileLayer(
          "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
          {
            attribution: "&copy; OpenStreetMap contributors",
            maxZoom: 19,
          }
        ).addTo(map);

        markersRef.current = L.layerGroup().addTo(map);

        window.setTimeout(() => {
          if (!cancelled) {
            map.invalidateSize();
          }
        }, 400);

        setMapError("");
      } catch (error) {
        console.error("Map initialization error:", error);
        setMapError("Картаны іске қосу мүмкін болмады.");
      }
    }

    initializeMap();

    return () => {
      cancelled = true;

      if (createdMap) {
        createdMap.remove();

        if (mapRef.current === createdMap) {
          mapRef.current = null;
          markersRef.current = null;
        }
      }
    };
  }, [loading]);

  // Дрондарды картада көрсету
  useEffect(() => {
    let cancelled = false;

    async function updateMarkers() {
      if (!hub || !markersRef.current || !mapRef.current) return;

      try {
        const leafletModule = await import("leaflet");
        const L = leafletModule.default;

        if (cancelled || !markersRef.current) return;

        markersRef.current.clearLayers();

        drones.forEach((drone) => {
          let point: Point | null = null;

          if (
            drone.status === "Бос" ||
            drone.status === "Зарядталуда"
          ) {
            point = hub;
          } else if (
            drone.current_lat !== null &&
            drone.current_lon !== null
          ) {
            point = {
              lat: drone.current_lat,
              lon: drone.current_lon,
            };
          }

          if (!point) return;

          const color =
            drone.status === "Ұшуда"
              ? "#0891b2"
              : drone.status === "Бос"
                ? "#059669"
                : drone.status === "Ақау анықталды" ||
                    drone.status === "Толық техникалық жарамсыз"
                  ? "#ea580c"
                  : drone.status === "Техникалық жұмыс жүргізілуде"
                    ? "#2563eb"
                    : "#d97706";

          const icon = L.divIcon({
            className: "",
            html: `
              <div style="
                width:38px;
                height:38px;
                border-radius:50%;
                background:${color};
                border:3px solid white;
                box-shadow:0 2px 12px #0006;
                display:flex;
                align-items:center;
                justify-content:center;
                color:white;
                font-weight:800;
                font-size:12px;
              ">${drone.drone_number}</div>
            `,
            iconSize: [38, 38],
            iconAnchor: [19, 19],
          });

          const marker = L.marker([point.lat, point.lon], { icon });

          const order = orders.find(
            (item) => item.drone_id === drone.id
          );

          marker.bindTooltip(
            `Дрон ${drone.drone_number} — ${drone.status}${
              order ? ` | ${order.order_number}` : ""
            }`
          );

          marker.addTo(markersRef.current!);
        });
      } catch (error) {
        console.error("Drone markers error:", error);
      }
    }

    updateMarkers();

    return () => {
      cancelled = true;
    };
  }, [drones, orders, hub]);

  // Дронның күйін өзгерту
  const updateDrone = async (
    drone: Drone,
    status: DroneStatus,
    message: string
  ) => {
    setSavingId(drone.id);
    setNotice("");

    const { error } = await supabase
      .from("drones")
      .update({
        status,
        admin_message: message,
        admin_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", drone.id);

    if (error) {
      setNotice("Өзгерісті сақтау мүмкін болмады: " + error.message);
    } else {
      setNotice(`Дрон ${drone.drone_number} бойынша өзгеріс сақталды.`);
      await loadData();
    }

    setSavingId(null);
  };

  // Әкімші дронды ақаулы деп белгілейді
  const markDroneFaulty = async (drone: Drone) => {
    const reason = window.prompt(
      `Дрон ${drone.drone_number} ақауының себебін жазыңыз:`
    );

    if (reason === null) return;

    if (!reason.trim()) {
      setNotice("Ақау себебін енгізу қажет.");
      return;
    }

    setSavingId(drone.id);
    setNotice("");

    const { data, error } = await supabase
      .from("drones")
      .update({
        status: "Ақау анықталды",
        unavailable_reason: reason.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", drone.id)
      .in("status", ["Бос", "Зарядталуда"])
      .select("id");

    if (error) {
      setNotice("Ақауды белгілеу мүмкін болмады: " + error.message);
    } else if (!data || data.length === 0) {
      setNotice("Дронның күйі өзгерген. Бетті жаңартып көріңіз.");
    } else {
      setNotice(`Дрон ${drone.drone_number} ақаулы деп белгіленді.`);
      await loadData();
    }

    setSavingId(null);
  };

  // Ақау жойылған соң дронды бос күйге қайтару
  const resolveDroneFault = async (drone: Drone) => {
    setSavingId(drone.id);
    setNotice("");

    const { error } = await supabase
      .from("drones")
      .update({
        status: "Бос",
        unavailable_reason: null,
        admin_message: "Ақау жойылды. Дрон қайтадан пайдалануға дайын.",
        admin_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", drone.id)
      .in("status", [
        "Ақау анықталды",
        "Толық техникалық жарамсыз",
        "Техникалық жұмыс жүргізілуде",
      ]);

    if (error) {
      setNotice("Дрон күйін өзгерту мүмкін болмады: " + error.message);
    } else {
      setNotice(
        `Дрон ${drone.drone_number} қайтадан бос дрондар қатарына қосылды.`
      );
      setHighlightedDroneId(null);
      await loadData();
    }

    setSavingId(null);
  };

  // Модераторға хабарлама жіберу
  const sendMessage = async (drone: Drone) => {
    const message = (drafts[drone.id] || "").trim();

    if (!message) {
      setNotice("Алдымен модераторға хабарлама жазыңыз.");
      return;
    }

    setSavingId(drone.id);
    setNotice("");

    const { error } = await supabase
      .from("drones")
      .update({
        admin_message: message,
        admin_message_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", drone.id);

    if (error) {
      setNotice("Хабарлама жіберілмеді: " + error.message);
    } else {
      setNotice(`Дрон ${drone.drone_number}: хабарлама жіберілді.`);

      setDrafts((previous) => ({
        ...previous,
        [drone.id]: "",
      }));

      await loadData();
    }

    setSavingId(null);
  };

  const flyingCount = drones.filter(
    (drone) => drone.status === "Ұшуда"
  ).length;

  const freeCount = drones.filter(
    (drone) => drone.status === "Бос"
  ).length;

  const repairCount = drones.filter(
    (drone) =>
      drone.status === "Ақау анықталды" ||
      drone.status === "Толық техникалық жарамсыз" ||
      drone.status === "Техникалық жұмыс жүргізілуде"
  ).length;

  if (loading) {
    return (
      <div className="flex min-h-[50vh] w-full items-center justify-center text-gray-300">
        <Loader2 className="mr-3 animate-spin" size={22} />
        Дрондар жүктелуде...
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-8 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-cyan-400">
            Q&apos;Fly / Әкімші
          </p>

          <h2 className="mt-2 text-3xl font-black">
            Дрондарды басқару
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Дрондардың орналасуы, күйі және техникалық жағдайы
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-[#111c2e] px-4 py-3 text-sm text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw size={17} />
          Жаңарту
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-4 text-sm text-cyan-300">
          {notice}
        </div>
      )}

      <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Барлық дрон",
            value: drones.length,
            icon: Plane,
            color: "text-cyan-400",
          },
          {
            label: "Бос дрондар",
            value: freeCount,
            icon: CheckCircle2,
            color: "text-emerald-400",
          },
          {
            label: "Ұшуда",
            value: flyingCount,
            icon: MapPin,
            color: "text-blue-400",
          },
          {
            label: "Жөндеу / ақау",
            value: repairCount,
            icon: Wrench,
            color: "text-orange-400",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="min-w-0 rounded-2xl border border-white/10 bg-[#111c2e] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-gray-400">{item.label}</p>
                <Icon className={item.color} size={21} />
              </div>

              <p className="mt-4 text-3xl font-black">{item.value}</p>
            </div>
          );
        })}
      </div>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#111c2e]">
        <div className="border-b border-white/10 p-5">
          <h3 className="text-lg font-bold">Дрондардың картасы</h3>

          <p className="mt-1 text-xs text-gray-400">
            Бос дрондар хабта, ал ұшудағы және басқа күйдегі дрондар координаталары бойынша көрсетіледі
          </p>
        </div>

        {mapError && (
          <div className="border-b border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
            {mapError}
          </div>
        )}

        <div
          ref={mapElementRef}
          className="h-[430px] w-full bg-gray-200"
          style={{ minHeight: "430px" }}
        />

        <div className="flex flex-wrap gap-5 border-t border-white/10 p-4 text-xs text-gray-400">
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-emerald-500" />
            Бос / хаб
          </span>

          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-cyan-500" />
            Ұшуда
          </span>

          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-orange-500" />
            Ақаулы
          </span>

          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-blue-500" />
            Жөндеуде
          </span>
        </div>
      </section>

      <section className="min-w-0">
        <div className="mb-4">
          <h3 className="text-xl font-bold">Дрондар тізімі</h3>

          <p className="mt-1 text-sm text-gray-400">
            Модератор белгілеген ақауларды осы жерден басқарасыз
          </p>
        </div>

        <div className="grid min-w-0 gap-4 xl:grid-cols-2">
          {drones.map((drone) => {
            const order = orders.find(
              (item) => item.drone_id === drone.id
            );

            const needsRepair =
              drone.status === "Ақау анықталды" ||
              drone.status === "Толық техникалық жарамсыз";

            const canMarkFaulty =
              drone.status === "Бос" || drone.status === "Зарядталуда";

            const isUnderRepair =
              drone.status === "Техникалық жұмыс жүргізілуде";

            const isFaulty =
              needsRepair || isUnderRepair;

            return (
              <article
                id={`drone-${drone.id}`}
                key={drone.id}
                className={`min-w-0 rounded-2xl border p-5 transition ${
                  highlightedDroneId === drone.id
                    ? "border-orange-400 ring-2 ring-orange-400/30 bg-orange-500/[0.06]"
                    : "border-white/10 bg-[#111c2e]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="shrink-0 rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
                      <Plane size={23} />
                    </div>

                    <div className="min-w-0">
                      <h4 className="text-lg font-bold">
                        Q&apos;Fly — {drone.drone_number}
                      </h4>

                      <p className="text-xs text-gray-500">
                        Дрон нөмірі: {drone.drone_number}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full border px-3 py-2 text-xs font-bold ${
                      statusStyles[drone.status] ||
                      "border-white/10 bg-white/5 text-gray-400"
                    }`}
                  >
                    {drone.status}
                  </span>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-gray-400">
                      <Battery size={17} />
                      Батарея
                    </span>

                    <span className="font-bold">
                      {drone.battery_percent}%
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full ${
                        drone.battery_percent <= 20
                          ? "bg-red-500"
                          : drone.battery_percent <= 50
                            ? "bg-amber-400"
                            : "bg-emerald-400"
                      }`}
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(100, drone.battery_percent)
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {(() => {
                  const stats = droneStats[drone.id];

                  return (
                    <div className="mt-4 rounded-xl border border-white/10 bg-[#0c1728] p-4">
                      <p className="mb-3 text-sm font-bold text-white">
                        Жалпы статистика
                      </p>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        <div>
                          <p className="text-xs text-gray-500">
                            Барлық тапсырыс
                          </p>
                          <p className="mt-1 text-lg font-bold">
                            {stats?.total_orders ?? 0}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Сәтті жеткізілген
                          </p>
                          <p className="mt-1 text-lg font-bold text-emerald-400">
                            {stats?.completed_flights ?? 0}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Белсенді жеткізу
                          </p>
                          <p className="mt-1 text-lg font-bold text-cyan-400">
                            {stats?.active_flights ?? 0}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Болдырылмаған
                          </p>
                          <p className="mt-1 text-lg font-bold">
                            {stats?.cancelled_orders ?? 0}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Жалпы қашықтық
                          </p>
                          <p className="mt-1 text-lg font-bold">
                            {Number(stats?.total_distance_km ?? 0).toFixed(2)} км
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Орташа жеткізу уақыты
                          </p>
                          <p className="mt-1 text-lg font-bold">
                            {formatDuration(
                              stats?.average_duration_seconds == null
                                ? null
                                : Number(stats.average_duration_seconds)
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {order && (
                  <div className="mt-4 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4">
                    <p className="text-xs font-bold text-cyan-400">
                      Қазіргі тапсырыс: {order.order_number}
                    </p>

                    <p className="mt-2 text-xs text-gray-400">
                      Жеткізу мекенжайы:
                    </p>

                    <p className="mt-1 text-sm text-white">
                      {order.delivery_address}
                    </p>
                  </div>
                )}

                {drone.unavailable_reason && (
                  <div className="mt-4 flex gap-2 rounded-xl border border-orange-500/20 bg-orange-500/5 p-3 text-sm text-orange-300">
                    <AlertTriangle size={18} className="shrink-0" />
                    <div>
                      <p className="mb-1 font-semibold">Ақау себебі</p>
                      {drone.unavailable_reason}
                    </div>
                  </div>
                )}

                {drone.admin_message && (
                  <div className="mt-4 rounded-xl border border-blue-500/20 bg-blue-500/5 p-3">
                    <p className="text-xs font-bold text-blue-400">
                      Соңғы хабарлама
                    </p>

                    <p className="mt-2 text-sm text-gray-300">
                      {drone.admin_message}
                    </p>

                    {drone.admin_message_at && (
                      <p className="mt-2 text-[11px] text-gray-500">
                        {new Date(
                          drone.admin_message_at
                        ).toLocaleString("kk-KZ")}
                      </p>
                    )}
                  </div>
                )}

                {canMarkFaulty && (
                  <button
                    disabled={savingId === drone.id}
                    onClick={() => markDroneFaulty(drone)}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-bold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                  >
                    <AlertTriangle size={17} />
                    {savingId === drone.id
                      ? "Сақталуда..."
                      : "Ақаулы деп белгілеу"}
                  </button>
                )}

                {needsRepair && (
                  <button
                    disabled={savingId === drone.id}
                    onClick={() =>
                      updateDrone(
                        drone,
                        "Техникалық жұмыс жүргізілуде",
                        "Админ дронды жөндеуге қабылдады. Жөндеу аяқталған соң дрон қайтадан бос күйге ауыстырылады."
                      )
                    }
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-500 disabled:opacity-50"
                  >
                    <Wrench size={17} />
                    {savingId === drone.id
                      ? "Сақталуда..."
                      : "Жөндеуге қабылдау"}
                  </button>
                )}

                {isUnderRepair && (
                  <div className="mt-4 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                    <p className="mb-2 text-sm font-bold text-blue-300">
                      Модераторға хабарлама
                    </p>

                    <textarea
                      value={drafts[drone.id] || ""}
                      onChange={(event) =>
                        setDrafts((previous) => ({
                          ...previous,
                          [drone.id]: event.target.value,
                        }))
                      }
                      placeholder="Мысалы: Дрон жөнделіп жатыр."
                      rows={3}
                      className="w-full resize-none rounded-xl border border-white/10 bg-[#0c1728] p-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-cyan-500"
                    />

                    <button
                      disabled={savingId === drone.id}
                      onClick={() => sendMessage(drone)}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-cyan-500 disabled:opacity-50"
                    >
                      <Send size={16} />
                      {savingId === drone.id
                        ? "Жіберілуде..."
                        : "Модераторға жіберу"}
                    </button>
                  </div>
                )}

                {isFaulty && (
                  <button
                    disabled={savingId === drone.id}
                    onClick={() => resolveDroneFault(drone)}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <CheckCircle2 size={17} />
                    {savingId === drone.id
                      ? "Сақталуда..."
                      : "Ақау жойылды"}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}