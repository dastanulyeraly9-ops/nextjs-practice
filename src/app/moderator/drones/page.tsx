
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Plane,
  Battery,
  BatteryCharging,
  RefreshCw,
  Loader2,
  AlertCircle,
  MapPin,
  Package,
  Activity,
  Wrench,
  MessageSquare,
  Clock,
  CheckCircle2,
  XCircle,
  Route,
  Timer,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

type Drone = {
  id: string;
  drone_number: string;
  status: string;
  battery_percent: number;
  current_lat: number | null;
  current_lon: number | null;
  updated_at?: string;
  unavailable_reason?: string | null;
  admin_message?: string | null;
  admin_message_at?: string | null;
};

type Order = {
  id: string;
  order_number: string;
  drone_id: string | null;
  status: string;
  pickup_address: string | null;
  delivery_address: string | null;
};

type DroneStats = {
  drone_id: string;
  drone_number: string;
  drone_status: string;
  battery_percent: number;
  total_flights: number;
  completed_flights: number;
  active_flights: number;
  total_distance_km: number | string | null;
  last_flight_at: string | null;
  cancelled_orders: number;
  total_orders: number;
  average_duration_seconds: number | null;
};

type FlightDetail = {
  flight_id: string;
  drone_id: string;
  drone_number: string;
  order_id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  item_name: string | null;
  price: number | null;
  departure_address: string | null;
  destination_address: string | null;
  started_at: string | null;
  completed_at: string | null;
  distance_km: number | string | null;
  duration_seconds: number | null;
  flight_status: string | null;
  order_status: string | null;
};

const droneStyles: Record<string, string> = {
  "Бос": "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  "Ұшуда": "border-violet-500/20 bg-violet-500/10 text-violet-400",
  "Зарядталуда": "border-amber-500/20 bg-amber-500/10 text-amber-400",
  "Ақау анықталды": "border-orange-500/20 bg-orange-500/10 text-orange-400",
  "Техникалық жұмыс жүргізілуде":
    "border-blue-500/20 bg-blue-500/10 text-blue-400",
  "Толық техникалық жарамсыз":
    "border-red-500/20 bg-red-500/10 text-red-400",
};

function formatDate(date: string | null | undefined) {
  if (!date) return "Мәлімет жоқ";

  return new Date(date).toLocaleString("kk-KZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(seconds: number | null | undefined) {
  if (seconds == null || !Number.isFinite(Number(seconds))) {
    return "Мәлімет жоқ";
  }

  const totalSeconds = Math.max(0, Math.round(Number(seconds)));
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;

  if (minutes === 0) {
    return `${remainingSeconds} сек.`;
  }

  if (remainingSeconds === 0) {
    return `${minutes} мин.`;
  }

  return `${minutes} мин. ${remainingSeconds} сек.`;
}

function formatDistance(distance: number | string | null | undefined) {
  if (distance == null || !Number.isFinite(Number(distance))) {
    return "Мәлімет жоқ";
  }

  return `${Number(distance).toFixed(2)} км`;
}

function StatItem({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
}) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
      <div className="mb-2 flex items-center gap-2 text-slate-500">
        <Icon size={15} />
        <span className="text-xs">{label}</span>
      </div>
      <p className="text-lg font-bold text-white">{value}</p>
    </div>
  );
}

export default function ModeratorDronesPage() {
  const supabase = useMemo(() => createClient(), []);

  const [drones, setDrones] = useState<Drone[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<DroneStats[]>([]);
  const [flights, setFlights] = useState<FlightDetail[]>([]);
  const [expandedDrone, setExpandedDrone] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    const [
      droneResult,
      orderResult,
      statsResult,
      flightsResult,
    ] = await Promise.all([
      supabase
        .from("drones")
        .select("*")
        .order("drone_number", { ascending: true }),

      supabase
        .from("orders")
        .select(
          "id, order_number, drone_id, status, pickup_address, delivery_address"
        )
        .in("status", ["Жеткізілуде", "Жеткізілді"]),

      supabase
        .from("drone_statistics")
        .select("*")
        .order("drone_number", { ascending: true }),

      supabase
        .from("drone_flight_details")
        .select("*")
        .order("started_at", { ascending: false }),
    ]);

    if (droneResult.error) {
      setError("Дрондарды жүктеу қатесі: " + droneResult.error.message);
    } else {
      setDrones((droneResult.data || []) as Drone[]);
    }

    if (orderResult.error) {
      setError("Тапсырыстарды жүктеу қатесі: " + orderResult.error.message);
    } else {
      setOrders((orderResult.data || []) as Order[]);
    }

    if (statsResult.error) {
      setError("Статистиканы жүктеу қатесі: " + statsResult.error.message);
    } else {
      setStats((statsResult.data || []) as DroneStats[]);
    }

    if (flightsResult.error) {
      setError("Ұшу тарихын жүктеу қатесі: " + flightsResult.error.message);
    } else {
      setFlights((flightsResult.data || []) as FlightDetail[]);
    }

    if (
      !droneResult.error &&
      !orderResult.error &&
      !statsResult.error &&
      !flightsResult.error
    ) {
      setError("");
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    void loadData();

    const dronesChannel = supabase
      .channel("moderator-drones-page")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "drones",
        },
        () => {
          void loadData();
        }
      )
      .subscribe();

    const ordersChannel = supabase
      .channel("moderator-drones-orders")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        () => {
          void loadData();
        }
      )
      .subscribe();

    const flightsChannel = supabase
      .channel("moderator-drones-flights")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "drone_flight_logs",
        },
        () => {
          void loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(dronesChannel);
      supabase.removeChannel(ordersChannel);
      supabase.removeChannel(flightsChannel);
    };
  }, [loadData, supabase]);

  const reportFault = async (drone: Drone) => {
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
    setError("");

    const { data, error: updateError } = await supabase
      .from("drones")
      .update({
        status: "Ақау анықталды",
        unavailable_reason: reason.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", drone.id)
      .eq("status", drone.status)
      .select("*")
      .maybeSingle();

    if (updateError) {
      setError("Күйді өзгерту қатесі: " + updateError.message);
    } else if (!data) {
      setError(
        "Дронның күйі өзгермеді. Supabase RLS саясатын тексеріңіз."
      );
    } else {
      setDrones((previous) =>
        previous.map((item) =>
          item.id === drone.id ? (data as Drone) : item
        )
      );

      setNotice(
        `Дрон ${drone.drone_number} — Ақау анықталды. Бос дрондар қатарынан шығарылды.`
      );

      await loadData();
    }

    setSavingId(null);
  };

  const freeDrones = drones.filter((d) => d.status === "Бос").length;

  const flyingDrones = drones.filter(
    (d) => d.status === "Ұшуда"
  ).length;

  const chargingDrones = drones.filter(
    (d) => d.status === "Зарядталуда"
  ).length;

  const brokenDrones = drones.filter(
    (d) =>
      d.status === "Ақау анықталды" ||
      d.status === "Толық техникалық жарамсыз" ||
      d.status === "Техникалық жұмыс жүргізілуде"
  ).length;

  return (
    <div className="p-5 md:p-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">
            Дрондарды басқару
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Дрондардың жағдайын, статистикасын және әкімшіден келген хабарламаларды бақылау.
          </p>
        </div>

        <button
          onClick={() => void loadData()}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Жаңарту
        </button>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {notice && (
        <div className="mb-5 rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-4 text-sm text-cyan-300">
          {notice}
        </div>
      )}

      <div className="mb-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          {
            title: "Барлық дрон",
            value: drones.length,
            color: "text-blue-400",
            bg: "bg-blue-500/10",
            icon: Plane,
          },
          {
            title: "Бос",
            value: freeDrones,
            color: "text-emerald-400",
            bg: "bg-emerald-500/10",
            icon: Activity,
          },
          {
            title: "Ұшуда",
            value: flyingDrones,
            color: "text-violet-400",
            bg: "bg-violet-500/10",
            icon: Plane,
          },
          {
            title: "Зарядталуда",
            value: chargingDrones,
            color: "text-amber-400",
            bg: "bg-amber-500/10",
            icon: BatteryCharging,
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-white/[0.07] bg-[#111827] p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 sm:text-sm">
                {item.title}
              </span>
              <div className={`rounded-xl p-2 ${item.bg}`}>
                <item.icon size={19} className={item.color} />
              </div>
            </div>
            <p className="mt-4 text-3xl font-bold">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="mb-8 grid grid-cols-2 gap-4">
        <div className="rounded-2xl border border-orange-500/10 bg-orange-500/[0.05] p-5">
          <p className="text-sm text-slate-400">
            Ақаулы / жөндеудегі дрондар
          </p>
          <p className="mt-2 text-2xl font-bold text-orange-400">
            {brokenDrones}
          </p>
        </div>

        <div className="rounded-2xl border border-violet-500/10 bg-violet-500/[0.05] p-5">
          <p className="text-sm text-slate-400">
            Белсенді жеткізулер
          </p>
          <p className="mt-2 text-2xl font-bold text-violet-400">
            {orders.filter((order) => order.status === "Жеткізілуде").length}
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111827]">
        <div className="border-b border-white/[0.07] p-5 md:p-6">
          <h3 className="text-lg font-semibold">
            Дрондар тізімі
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Барлығы: {drones.length} дрон
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-slate-400">
            <Loader2 size={22} className="animate-spin" />
            Дрондар жүктелуде...
          </div>
        ) : drones.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
            <Plane size={40} className="mb-4 text-slate-600" />
            <p className="font-medium text-slate-300">
              Дрондар табылмады
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Supabase ішіндегі drones кестесін тексеріңіз.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            {drones.map((drone) => {
              const activeOrder = orders.find(
                (order) => order.drone_id === drone.id &&
                  order.status === "Жеткізілуде"
              );

              const droneStat = stats.find(
                (stat) => stat.drone_id === drone.id
              );

              const droneFlights = flights.filter(
                (flight) => flight.drone_id === drone.id
              );

              const battery = Math.max(
                0,
                Math.min(100, Number(drone.battery_percent) || 0)
              );

              const canReportFault =
                drone.status === "Бос" ||
                drone.status === "Зарядталуда";

              const isFaulty =
                drone.status === "Ақау анықталды" ||
                drone.status === "Толық техникалық жарамсыз" ||
                drone.status === "Техникалық жұмыс жүргізілуде";

              const isExpanded = expandedDrone === drone.id;

              return (
                <div
                  key={drone.id}
                  className="rounded-2xl border border-white/[0.07] bg-[#090d16] p-5"
                >
                  <div className="mb-5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                        <Plane size={23} />
                      </div>

                      <div>
                        <p className="font-bold">
                          Дрон {drone.drone_number}
                        </p>
                        <p className="text-xs text-slate-500">
                          Q&apos;Fly Drone
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1.5 text-[11px] ${
                        droneStyles[drone.status] ||
                        "border-white/10 bg-white/5 text-slate-400"
                      }`}
                    >
                      {drone.status}
                    </span>
                  </div>

                  <div className="mb-3 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-slate-400">
                      {battery <= 20 ? (
                        <BatteryCharging size={17} />
                      ) : (
                        <Battery size={17} />
                      )}
                      Батарея деңгейі
                    </span>
                    <span className="font-bold text-white">
                      {battery}%
                    </span>
                  </div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full rounded-full transition-all ${
                        battery <= 20
                          ? "bg-red-500"
                          : battery <= 50
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                      }`}
                      style={{ width: `${battery}%` }}
                    />
                  </div>

                  {battery <= 20 && (
                    <p className="mt-2 text-xs text-red-400">
                      Батарея деңгейі төмен. Зарядтау қажет.
                    </p>
                  )}

                  <div className="mt-5 space-y-3 border-t border-white/[0.07] pt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        Орналасуы
                      </span>
                      <span className="text-slate-300">
                        {drone.current_lat != null &&
                        drone.current_lon != null
                          ? `${Number(drone.current_lat).toFixed(4)}, ${Number(drone.current_lon).toFixed(4)}`
                          : "Мәлімет жоқ"}
                      </span>
                    </div>

                    {activeOrder ? (
                      <div className="rounded-xl border border-violet-500/20 bg-violet-500/[0.08] p-3">
                        <div className="mb-2 flex items-center gap-2 text-violet-300">
                          <Package size={16} />
                          <span className="text-xs font-semibold">
                            Белсенді тапсырыс
                          </span>
                        </div>

                        <p className="text-sm font-bold text-white">
                          {activeOrder.order_number}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {activeOrder.status}
                        </p>

                        {activeOrder.delivery_address && (
                          <p className="mt-2 flex items-start gap-2 text-xs text-slate-400">
                            <MapPin
                              size={14}
                              className="mt-0.5 shrink-0"
                            />
                            {activeOrder.delivery_address}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 text-center text-xs text-slate-500">
                        Белсенді тапсырыс жоқ
                      </div>
                    )}

                    {drone.admin_message && (
                      <div className="rounded-xl border border-blue-500/25 bg-blue-500/[0.08] p-4">
                        <div className="mb-3 flex items-center gap-2 text-blue-300">
                          <MessageSquare size={17} />
                          <span className="text-sm font-semibold">
                            Әкімшіден хабарлама
                          </span>
                        </div>

                        <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">
                          {drone.admin_message}
                        </p>

                        {drone.admin_message_at && (
                          <div className="mt-3 flex items-center gap-2 border-t border-blue-500/15 pt-3 text-xs text-slate-500">
                            <Clock size={13} />
                            {formatDate(drone.admin_message_at)}
                          </div>
                        )}
                      </div>
                    )}

                    {drone.unavailable_reason && (
                      <div className="rounded-xl border border-orange-500/20 bg-orange-500/[0.06] p-3 text-xs text-orange-300">
                        <p className="mb-1 font-semibold">
                          Ақау себебі
                        </p>
                        {drone.unavailable_reason}
                      </div>
                    )}

                    {/* Дрон статистикасы */}
                    <div className="border-t border-white/[0.07] pt-4">
                      <div className="mb-3 flex items-center gap-2">
                        <Activity size={17} className="text-cyan-400" />
                        <h4 className="text-sm font-semibold text-white">
                          Дрон статистикасы
                        </h4>
                      </div>

                      {droneStat ? (
                        <div className="grid grid-cols-2 gap-2">
                          <StatItem
                            label="Барлық тапсырыс"
                            value={droneStat.total_orders ?? 0}
                            icon={Package}
                          />
                          <StatItem
                            label="Сәтті жеткізілген"
                            value={droneStat.completed_flights ?? 0}
                            icon={CheckCircle2}
                          />
                          <StatItem
                            label="Белсенді жеткізу"
                            value={droneStat.active_flights ?? 0}
                            icon={Plane}
                          />
                          <StatItem
                            label="Болдырылмаған"
                            value={droneStat.cancelled_orders ?? 0}
                            icon={XCircle}
                          />
                          <StatItem
                            label="Жалпы қашықтық"
                            value={formatDistance(droneStat.total_distance_km)}
                            icon={Route}
                          />
                          <StatItem
                            label="Орташа жеткізу уақыты"
                            value={formatDuration(droneStat.average_duration_seconds)}
                            icon={Timer}
                          />
                        </div>
                      ) : (
                        <p className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 text-center text-xs text-slate-500">
                          Статистика әзірге жоқ
                        </p>
                      )}
                    </div>

                    {/* Ұшу тарихы */}
                    <div className="border-t border-white/[0.07] pt-4">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDrone(isExpanded ? null : drone.id)
                        }
                        className="flex w-full items-center justify-between gap-3 text-left"
                      >
                        <span className="flex items-center gap-2 text-sm font-semibold text-white">
                          <Clock size={17} className="text-cyan-400" />
                          Ұшу және тапсырыс тарихы
                          <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-300">
                            {droneFlights.length}
                          </span>
                        </span>

                        {isExpanded ? (
                          <ChevronUp size={18} className="text-slate-400" />
                        ) : (
                          <ChevronDown size={18} className="text-slate-400" />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="mt-4 space-y-3">
                          {droneFlights.length === 0 ? (
                            <p className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 text-center text-xs text-slate-500">
                              Бұл дронның ұшу тарихы жоқ.
                            </p>
                          ) : (
                            droneFlights.map((flight) => (
                              <div
                                key={flight.flight_id}
                                className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"
                              >
                                <div className="mb-3 flex items-center justify-between gap-2">
                                  <p className="text-sm font-bold text-white">
                                    {flight.order_number || "Тапсырыс"}
                                  </p>

                                  <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-[10px] text-slate-300">
                                    {flight.order_status || flight.flight_status || "Мәлімет жоқ"}
                                  </span>
                                </div>

                                <div className="space-y-3 text-xs">
                                  <div>
                                    <p className="mb-1 text-slate-500">
                                      Клиент
                                    </p>
                                    <p className="text-slate-200">
                                      {flight.customer_name || "Мәлімет жоқ"}
                                    </p>
                                    {flight.customer_phone && (
                                      <p className="mt-1 text-slate-400">
                                        {flight.customer_phone}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex items-start gap-2">
                                    <MapPin size={14} className="mt-0.5 shrink-0 text-emerald-400" />
                                    <div>
                                      <p className="text-slate-500">
                                        Алып кету мекенжайы
                                      </p>
                                      <p className="mt-1 text-slate-200">
                                        {flight.departure_address || "Мәлімет жоқ"}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-start gap-2">
                                    <MapPin size={14} className="mt-0.5 shrink-0 text-cyan-400" />
                                    <div>
                                      <p className="text-slate-500">
                                        Жеткізу мекенжайы
                                      </p>
                                      <p className="mt-1 text-slate-200">
                                        {flight.destination_address || "Мәлімет жоқ"}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-2 gap-2 border-t border-white/[0.07] pt-3">
                                    <div>
                                      <p className="text-slate-500">
                                        Ұшу басталды
                                      </p>
                                      <p className="mt-1 text-slate-200">
                                        {formatDate(flight.started_at)}
                                      </p>
                                    </div>

                                    <div>
                                      <p className="text-slate-500">
                                        Жеткізілді
                                      </p>
                                      <p className="mt-1 text-slate-200">
                                        {formatDate(flight.completed_at)}
                                      </p>
                                    </div>

                                    <div>
                                      <p className="text-slate-500">
                                        Қашықтық
                                      </p>
                                      <p className="mt-1 font-semibold text-white">
                                        {formatDistance(flight.distance_km)}
                                      </p>
                                    </div>

                                    <div>
                                      <p className="text-slate-500">
                                        Ұшу уақыты
                                      </p>
                                      <p className="mt-1 font-semibold text-white">
                                        {formatDuration(flight.duration_seconds)}
                                      </p>
                                    </div>

                                    <div className="col-span-2">
                                      <p className="text-slate-500">
                                        Тапсырыс бағасы
                                      </p>
                                      <p className="mt-1 font-semibold text-cyan-300">
                                        {flight.price != null
                                          ? `${Number(flight.price).toLocaleString("ru-RU")} ₸`
                                          : "Мәлімет жоқ"}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>

                    {canReportFault && (
                      <button
                        type="button"
                        onClick={() => void reportFault(drone)}
                        disabled={savingId === drone.id}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                      >
                        {savingId === drone.id ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <Wrench size={17} />
                        )}

                        {savingId === drone.id
                          ? "Сақталуда..."
                          : "Ақаулы деп белгілеу"}
                      </button>
                    )}

                    {isFaulty && (
                      <div className="rounded-xl border border-orange-500/20 bg-orange-500/[0.06] p-3 text-center text-xs text-orange-300">
                        Бұл дрон тапсырысқа тағайындалмайды. Әкімшінің жөндеуін күтіңіз.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <p className="mt-6 text-xs text-slate-600">
        Q&apos;Fly Moderator System · Дрон деректері Supabase базасынан алынады
      </p>
    </div>
  );
}
