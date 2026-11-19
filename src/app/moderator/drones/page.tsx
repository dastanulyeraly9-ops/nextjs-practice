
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
} from "lucide-react";

type Drone = {
  id: string;
  drone_number: string;
  status: string;
  battery_percent: number;
  current_lat: number | null;
  current_lon: number | null;
  updated_at?: string;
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
  "Істен шыққан": "border-red-500/20 bg-red-500/10 text-red-400",
};

export default function ModeratorDronesPage() {
  const supabase = useMemo(() => createClient(), []);

  const [drones, setDrones] = useState<Drone[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    const [droneResult, orderResult] = await Promise.all([
      supabase
        .from("drones")
        .select("*")
        .order("drone_number", { ascending: true }),
      supabase
        .from("orders")
        .select("id, order_number, drone_id, status, pickup_address, delivery_address")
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
        { event: "*", schema: "public", table: "drones" },
        () => loadData()
      )
      .subscribe();

    const ordersChannel = supabase
      .channel("moderator-drones-orders")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => loadData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(dronesChannel);
      supabase.removeChannel(ordersChannel);
    };
  }, [loadData, supabase]);

  const freeDrones = drones.filter((d) => d.status === "Бос").length;
  const flyingDrones = drones.filter((d) => d.status === "Ұшуда").length;
  const chargingDrones = drones.filter((d) => d.status === "Зарядталуда").length;
  const brokenDrones = drones.filter((d) => d.status === "Істен шыққан").length;

  return (
    <div className="p-5 md:p-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">Дрондарды басқару</h3>
          <p className="mt-1 text-sm text-slate-500">
            Жүйедегі барлық дрондардың жағдайын бақылау.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/10"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Жаңарту
        </button>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <div className="mb-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { title: "Барлық дрон", value: drones.length, color: "text-blue-400", bg: "bg-blue-500/10", icon: Plane },
          { title: "Бос", value: freeDrones, color: "text-emerald-400", bg: "bg-emerald-500/10", icon: Activity },
          { title: "Ұшуда", value: flyingDrones, color: "text-violet-400", bg: "bg-violet-500/10", icon: Plane },
          { title: "Зарядталуда", value: chargingDrones, color: "text-amber-400", bg: "bg-amber-500/10", icon: BatteryCharging },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-white/[0.07] bg-[#111827] p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 sm:text-sm">{item.title}</span>
              <div className={`rounded-xl p-2 ${item.bg}`}>
                <item.icon size={19} className={item.color} />
              </div>
            </div>
            <p className="mt-4 text-3xl font-bold">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-8 grid grid-cols-2 gap-4">
        <div className="rounded-2xl border border-red-500/10 bg-red-500/[0.05] p-5">
          <p className="text-sm text-slate-400">Істен шыққан дрондар</p>
          <p className="mt-2 text-2xl font-bold text-red-400">{brokenDrones}</p>
        </div>
        <div className="rounded-2xl border border-violet-500/10 bg-violet-500/[0.05] p-5">
          <p className="text-sm text-slate-400">Белсенді жеткізулер</p>
          <p className="mt-2 text-2xl font-bold text-violet-400">{orders.length}</p>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111827]">
        <div className="border-b border-white/[0.07] p-5 md:p-6">
          <h3 className="text-lg font-semibold">Дрондар тізімі</h3>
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
            <p className="font-medium text-slate-300">Дрондар табылмады</p>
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

              return (
                <div
                  key={drone.id}
                  className="rounded-2xl border border-white/[0.07] bg-[#090d16] p-5"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                        <Plane size={23} />
                      </div>
                      <div>
                        <p className="font-bold">Дрон {drone.drone_number}</p>
                        <p className="text-xs text-slate-500">Q'Fly Drone</p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1.5 text-[11px] ${
                        droneStyles[drone.status] ||
                        droneStyles["Істен шыққан"]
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
                    <span className="font-bold text-white">{battery}%</span>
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
                      <span className="text-slate-500">Орналасуы</span>
                      <span className="text-slate-300">
                        {drone.current_lat != null && drone.current_lon != null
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
                            <MapPin size={14} className="mt-0.5 shrink-0" />
                            {activeOrder.delivery_address}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3 text-center text-xs text-slate-500">
                        Белсенді тапсырыс жоқ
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
        Q'Fly Moderator System · Дрон деректері Supabase базасынан алынады
      </p>
    </div>
  );
}
