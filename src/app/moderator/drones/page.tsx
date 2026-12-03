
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
  if (!date) return "";

  return new Date(date).toLocaleString("kk-KZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ModeratorDronesPage() {
  const supabase = useMemo(() => createClient(), []);

  const [drones, setDrones] = useState<Drone[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async () => {
    const [droneResult, orderResult] = await Promise.all([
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
    ]);

    if (droneResult.error) {
      setError("Дрондарды жүктеу қатесі: " + droneResult.error.message);
    } else {
      setDrones((droneResult.data || []) as Drone[]);
      setError("");
    }

    if (orderResult.error) {
      setError("Тапсырыстарды жүктеу қатесі: " + orderResult.error.message);
    } else {
      setOrders((orderResult.data || []) as Order[]);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadData();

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
          loadData();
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
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(dronesChannel);
      supabase.removeChannel(ordersChannel);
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
            Дрондардың жағдайын және әкімшіден келген хабарламаларды бақылау.
          </p>
        </div>

        <button
          onClick={loadData}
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
            {orders.length}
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
                (order) => order.drone_id === drone.id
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

                    {canReportFault && (
                      <button
                        onClick={() => reportFault(drone)}
                        disabled={savingId === drone.id}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                      >
                        {savingId === drone.id ? (
                          <Loader2
                            size={17}
                            className="animate-spin"
                          />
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
