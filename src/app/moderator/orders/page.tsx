
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Package, Clock, CheckCircle2, XCircle, Search,
  RefreshCw, MapPin, Phone, User, CalendarDays,
  Filter, AlertCircle, Loader2, ArrowRight, Plane
} from "lucide-react";

type OrderStatus =
  | "Тексерілуде"
  | "Қабылданды"
  | "Жеткізілуде"
  | "Жеткізілді"
  | "Аяқталды"
  | "Қабылданбады"
  | "Болдырылмады";

type Order = {
  id: string;
  order_number: string;
  customer_name: string | null;
  customer_phone: string | null;
  item_name: string | null;
  item_description: string | null;
  category: string | null;
  package_type: string | null;
  weight_kg: number | null;
  length_cm: number | null;
  width_cm: number | null;
  height_cm: number | null;
  pickup_address: string | null;
  delivery_address: string | null;
  status: OrderStatus;
  rejection_reason: string | null;
  drone_id: string | null;
  created_at: string;
  flight_started_at: string | null;
  delivered_at: string | null;
};

type Drone = {
  id: string;
  drone_number: string;
  battery_percent: number;
};

const statuses: OrderStatus[] = [
  "Тексерілуде",
  "Қабылданды",
  "Жеткізілуде",
  "Жеткізілді",
  "Аяқталды",
  "Қабылданбады",
  "Болдырылмады",
];

const statusStyles: Record<OrderStatus, string> = {
  "Тексерілуде": "bg-amber-500/10 text-amber-400 border-amber-500/20",
  "Қабылданды": "bg-blue-500/10 text-blue-400 border-blue-500/20",
  "Жеткізілуде": "bg-violet-500/10 text-violet-400 border-violet-500/20",
  "Жеткізілді": "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
  "Аяқталды": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  "Қабылданбады": "bg-red-500/10 text-red-400 border-red-500/20",
  "Болдырылмады": "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
};

export default function ModeratorOrdersPage() {
  const supabase = useMemo(() => createClient(), []);

  const [orders, setOrders] = useState<Order[]>([]);
  const [drones, setDrones] = useState<Drone[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Барлығы");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [showReject, setShowReject] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    const [ordersResult, dronesResult] = await Promise.all([
      supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("drones")
        .select("id, drone_number, battery_percent")
        .order("drone_number", { ascending: true }),
    ]);

    if (ordersResult.error) {
      setError("Тапсырыстарды жүктеу қатесі: " + ordersResult.error.message);
    } else {
      const newOrders = (ordersResult.data || []) as Order[];
      setOrders(newOrders);

      setSelectedOrder((current) => {
        if (!current) return null;
        return newOrders.find((o) => o.id === current.id) || null;
      });
    }

    if (dronesResult.error) {
      setError("Дрондарды жүктеу қатесі: " + dronesResult.error.message);
    } else {
      setDrones((dronesResult.data || []) as Drone[]);
    }

    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadData();

    const ordersChannel = supabase
      .channel("moderator-orders-page")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => loadData()
      )
      .subscribe();

    const dronesChannel = supabase
      .channel("moderator-orders-drones")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "drones" },
        () => loadData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(ordersChannel);
      supabase.removeChannel(dronesChannel);
    };
  }, [loadData, supabase]);

  useEffect(() => {
    let active = true;
    let checking = false;

    const processStatuses = async () => {
      if (!active || checking) return;
      checking = true;

      try {
        const { data, error: fetchError } = await supabase
          .from("orders")
          .select("id, status, flight_started_at, delivered_at, drone_id")
          .in("status", ["Жеткізілуде", "Жеткізілді"]);

        if (fetchError) {
          console.error(fetchError.message);
          return;
        }

        const now = Date.now();

        for (const order of data || []) {
          if (!active) break;

          if (order.status === "Жеткізілуде" && order.flight_started_at) {
            const start = new Date(order.flight_started_at).getTime();

            if (Number.isFinite(start) && now >= start + 60_000) {
              await supabase
                .from("orders")
                .update({
                  status: "Жеткізілді",
                  delivered_at: new Date(start + 60_000).toISOString(),
                  updated_at: new Date().toISOString(),
                })
                .eq("id", order.id)
                .eq("status", "Жеткізілуде");
            }
          }

          if (order.status === "Жеткізілді" && order.delivered_at) {
            const delivered = new Date(order.delivered_at).getTime();

            if (Number.isFinite(delivered) && now >= delivered + 30_000) {
              const { data: updated, error: updateError } = await supabase
                .from("orders")
                .update({
                  status: "Аяқталды",
                  updated_at: new Date().toISOString(),
                })
                .eq("id", order.id)
                .eq("status", "Жеткізілді")
                .select("id")
                .maybeSingle();

              if (!updateError && updated && order.drone_id) {
                const { data: drone } = await supabase
                  .from("drones")
                  .select("battery_percent")
                  .eq("id", order.drone_id)
                  .maybeSingle();

                if (drone) {
                  await supabase
                    .from("drones")
                    .update({
                      status: drone.battery_percent <= 20
                        ? "Зарядталуда"
                        : "Бос",
                      updated_at: new Date().toISOString(),
                    })
                    .eq("id", order.drone_id)
                    .eq("status", "Ұшуда");
                }
              }
            }
          }
        }
      } finally {
        checking = false;
      }
    };

    processStatuses();
    const timer = window.setInterval(processStatuses, 1000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [supabase]);

  const launchOrder = async (order: Order) => {
    setUpdatingId(order.id);
    setError("");
    setSuccess("");

    const { data, error: rpcError } = await supabase.rpc(
      "launch_qfly_order",
      { p_order_id: order.id }
    );

    if (rpcError) {
      setError("Дронды тағайындау қатесі: " + rpcError.message);
      setUpdatingId(null);
      return;
    }

    const result = Array.isArray(data) ? data[0] : data;

    if (!result?.success) {
      setError(result?.message || "Дронды тағайындау мүмкін болмады.");
      setUpdatingId(null);
      await loadData();
      return;
    }

    setSuccess(
      `${result.assigned_drone} нөмірлі дрон ${order.order_number} тапсырысына бекітілді.`
    );

    setSelectedOrder(null);
    setUpdatingId(null);
    await loadData();
  };

  const updateStatus = async (
    order: Order,
    newStatus: OrderStatus,
    reason?: string
  ) => {
    setUpdatingId(order.id);
    setError("");
    setSuccess("");

    const { data, error: updateError } = await supabase
      .from("orders")
      .update({
        status: newStatus,
        rejection_reason: newStatus === "Қабылданбады" ? reason || null : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id)
      .eq("status", order.status)
      .select("id")
      .maybeSingle();

    if (updateError || !data) {
      setError(
        updateError
          ? "Мәртебені өзгерту қатесі: " + updateError.message
          : "Тапсырыс мәртебесі өзгеріп кеткен. Жаңартып көріңіз."
      );
      setUpdatingId(null);
      await loadData();
      return;
    }

    setSelectedOrder(null);
    setShowReject(false);
    setRejectReason("");
    setUpdatingId(null);
    await loadData();
  };

  const handleReject = async () => {
    if (!selectedOrder) return;

    if (!rejectReason.trim()) {
      setError("Бас тарту себебін енгізіңіз.");
      return;
    }

    await updateStatus(
      selectedOrder,
      "Қабылданбады",
      rejectReason.trim()
    );
  };

  const filteredOrders = orders.filter((order) => {
    const text = search.toLowerCase();

    const matchesSearch =
      (order.order_number || "").toLowerCase().includes(text) ||
      (order.customer_name || "").toLowerCase().includes(text) ||
      (order.customer_phone || "").toLowerCase().includes(text) ||
      (order.item_name || "").toLowerCase().includes(text);

    const matchesFilter =
      filter === "Барлығы" || order.status === filter;

    return matchesSearch && matchesFilter;
  });

  const pending = orders.filter((o) => o.status === "Тексерілуде").length;
  const delivered = orders.filter((o) => o.status === "Жеткізілді").length;
  const delivering = orders.filter((o) => o.status === "Жеткізілуде").length;
  const completed = orders.filter((o) => o.status === "Аяқталды").length;

  const unknownOrders = orders.filter(
    (o) =>
      (o.category || "").toLowerCase() === "иное" &&
      o.status === "Тексерілуде"
  ).length;

  const formatDate = (date: string) =>
    new Date(date).toLocaleString("kk-KZ", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div className="p-5 md:p-8">
      <div className="mb-8">
        <h3 className="text-lg font-semibold">Тапсырыстарды өңдеу</h3>
        <p className="mt-1 text-sm text-slate-500">
          Клиенттердің тапсырыстарын осы жерден басқара аласыз.
        </p>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
          <CheckCircle2 size={19} />
          <p>{success}</p>
        </div>
      )}

      <div className="mb-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { title: "Тексерілуде", value: pending, icon: Clock, color: "text-amber-400", bg: "bg-amber-500/10" },
          { title: "Жеткізілді", value: delivered, icon: CheckCircle2, color: "text-cyan-400", bg: "bg-cyan-500/10" },
          { title: "Жеткізілуде", value: delivering, icon: Plane, color: "text-violet-400", bg: "bg-violet-500/10" },
          { title: "Аяқталды", value: completed, icon: Package, color: "text-emerald-400", bg: "bg-emerald-500/10" },
        ].map((item) => (
          <div key={item.title} className="rounded-2xl border border-white/[0.07] bg-[#111827] p-5">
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

      {unknownOrders > 0 && (
        <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-orange-500/20 bg-orange-500/[0.07] p-5">
          <div className="flex items-center gap-3">
            <AlertCircle size={22} className="text-orange-400" />
            <div>
              <p className="font-semibold text-orange-300">
                Тексеруді қажет ететін белгісіз заттар
              </p>
              <p className="mt-1 text-xs text-slate-400">
                «Иное» санатындағы жаңа өтінімдер
              </p>
            </div>
          </div>
          <span className="text-2xl font-bold text-orange-400">{unknownOrders}</span>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111827]">
        <div className="border-b border-white/[0.07] p-5 md:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">Барлық тапсырыстар</h3>
              <p className="mt-1 text-xs text-slate-500">
                Табылған тапсырыстар: {filteredOrders.length}
              </p>
            </div>

            <button
              onClick={loadData}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-slate-300 hover:bg-white/10"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Жаңарту
            </button>
          </div>

          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Нөмірі, клиент немесе телефон..."
                className="w-full rounded-xl border border-white/10 bg-[#090d16] py-3 pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-600 focus:border-blue-500/50"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#090d16] px-4 py-3 text-sm text-slate-300 outline-none focus:border-blue-500/50"
            >
              <option value="Барлығы">Барлық мәртебелер</option>
              {statuses.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-slate-400">
            <Loader2 size={22} className="animate-spin" />
            Тапсырыстар жүктелуде...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
            <Package size={38} className="mb-4 text-slate-600" />
            <p className="font-medium text-slate-300">Тапсырыстар табылмады</p>
            <p className="mt-2 text-sm text-slate-500">
              Іздеу немесе сүзгі параметрлерін өзгертіп көріңіз.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {filteredOrders.map((order) => {
              const assignedDrone = drones.find((d) => d.id === order.drone_id);

              return (
                <div key={order.id} className="p-5 transition hover:bg-white/[0.02] md:px-6">
                  <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white">{order.order_number}</span>
                        <span className={`rounded-full border px-3 py-1 text-[11px] font-medium ${statusStyles[order.status] || statusStyles["Тексерілуде"]}`}>
                          {order.status}
                        </span>

                        {(order.category || "").toLowerCase() === "иное" && (
                          <span className="rounded-full border border-orange-500/20 bg-orange-500/10 px-3 py-1 text-[11px] text-orange-400">
                            Белгісіз зат
                          </span>
                        )}

                        {assignedDrone && (
                          <span className="rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-[11px] text-violet-300">
                            Дрон {assignedDrone.drone_number}
                          </span>
                        )}
                      </div>

                      <div className="grid gap-3 text-sm text-slate-400 sm:grid-cols-2 xl:grid-cols-3">
                        <div className="flex items-center gap-2">
                          <User size={15} className="shrink-0 text-slate-500" />
                          <span className="truncate">{order.customer_name || "Клиент көрсетілмеген"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone size={15} className="shrink-0 text-slate-500" />
                          <span>{order.customer_phone || "—"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Package size={15} className="shrink-0 text-slate-500" />
                          <span>{order.item_name || "Зат көрсетілмеген"} · {order.weight_kg ?? "—"} кг</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin size={15} className="shrink-0 text-slate-500" />
                          <span className="truncate">{order.pickup_address || "Мекенжай жоқ"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <ArrowRight size={15} className="shrink-0 text-slate-500" />
                          <span className="truncate">{order.delivery_address || "Мекенжай жоқ"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CalendarDays size={15} className="shrink-0 text-slate-500" />
                          <span>{formatDate(order.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setSelectedOrder(order);
                        setShowReject(false);
                        setRejectReason("");
                        setError("");
                        setSuccess("");
                      }}
                      className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-blue-500/20 bg-blue-500/10 px-5 py-3 text-sm font-medium text-blue-400 transition hover:bg-blue-500/20"
                    >
                      Толығырақ
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="mt-6 text-xs text-slate-600">
        Q'Fly Moderator System
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-white/10 bg-[#111827] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.07] p-5 md:p-6">
              <div>
                <p className="text-xs text-slate-500">Тапсырыс нөмірі</p>
                <h3 className="mt-1 text-xl font-bold">{selectedOrder.order_number}</h3>
              </div>
              <button
                onClick={() => {
                  setSelectedOrder(null);
                  setShowReject(false);
                  setRejectReason("");
                }}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <XCircle size={22} />
              </button>
            </div>

            <div className="space-y-5 p-5 md:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  ["Клиент", selectedOrder.customer_name],
                  ["Телефон", selectedOrder.customer_phone],
                  ["Зат атауы", selectedOrder.item_name],
                  ["Санат", selectedOrder.category],
                  ["Салмағы", selectedOrder.weight_kg != null ? `${selectedOrder.weight_kg} кг` : "—"],
                  ["Қаптама", selectedOrder.package_type],
                  ["Ұзындығы", selectedOrder.length_cm != null ? `${selectedOrder.length_cm} см` : "—"],
                  ["Ені", selectedOrder.width_cm != null ? `${selectedOrder.width_cm} см` : "—"],
                  ["Биіктігі", selectedOrder.height_cm != null ? `${selectedOrder.height_cm} см` : "—"],
                  ["Жасалған уақыты", formatDate(selectedOrder.created_at)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-white/[0.06] bg-[#090d16] p-4">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-2 text-sm font-medium text-slate-200">{value || "—"}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-white/[0.06] bg-[#090d16] p-4">
                <p className="mb-2 text-xs text-slate-500">Зат сипаттамасы</p>
                <p className="text-sm text-slate-300">
                  {selectedOrder.item_description || "Сипаттама енгізілмеген"}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/[0.06] bg-[#090d16] p-4">
                  <p className="mb-2 text-xs text-slate-500">Алып кету мекенжайы</p>
                  <p className="text-sm text-slate-300">{selectedOrder.pickup_address || "—"}</p>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-[#090d16] p-4">
                  <p className="mb-2 text-xs text-slate-500">Жеткізу мекенжайы</p>
                  <p className="text-sm text-slate-300">{selectedOrder.delivery_address || "—"}</p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs text-slate-500">Ағымдағы мәртебе</p>
                <span className={`inline-flex rounded-full border px-3 py-1.5 text-xs ${statusStyles[selectedOrder.status] || statusStyles["Тексерілуде"]}`}>
                  {selectedOrder.status}
                </span>
              </div>

              {selectedOrder.drone_id && (
                <div className="rounded-xl border border-violet-500/20 bg-violet-500/10 p-4">
                  <p className="text-sm font-semibold text-violet-300">
                    Бекітілген дрон:{" "}
                    {drones.find((d) => d.id === selectedOrder.drone_id)?.drone_number || "—"}
                  </p>
                </div>
              )}

              {selectedOrder.rejection_reason && (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4">
                  <p className="text-xs text-red-400">Бас тарту себебі</p>
                  <p className="mt-2 text-sm text-slate-300">{selectedOrder.rejection_reason}</p>
                </div>
              )}

              {showReject && selectedOrder.status === "Тексерілуде" && (
                <div className="rounded-xl border border-red-500/20 bg-red-500/[0.05] p-4">
                  <label className="mb-2 block text-sm font-medium text-red-300">
                    Бас тарту себебін көрсетіңіз
                  </label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    rows={3}
                    placeholder="Мысалы: зат дронмен тасымалдауға жарамсыз..."
                    className="w-full resize-none rounded-xl border border-white/10 bg-[#090d16] p-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-red-500/50"
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      onClick={handleReject}
                      disabled={!!updatingId || !rejectReason.trim()}
                      className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                    >
                      {updatingId ? "Сақталуда..." : "Бас тартуды растау"}
                    </button>
                    <button
                      onClick={() => setShowReject(false)}
                      className="rounded-xl border border-white/10 px-5 py-2.5 text-sm text-slate-300 hover:bg-white/5"
                    >
                      Артқа
                    </button>
                  </div>
                </div>
              )}

              {!showReject && selectedOrder.status === "Тексерілуде" && (
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    onClick={() => launchOrder(selectedOrder)}
                    disabled={!!updatingId}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {updatingId ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <Plane size={18} />
                    )}
                    Қабылдау және дронды ұшыру
                  </button>
                  <button
                    onClick={() => setShowReject(true)}
                    disabled={!!updatingId}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-5 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/20 disabled:opacity-50"
                  >
                    <XCircle size={18} />
                    Қабылдамау
                  </button>
                </div>
              )}

              {selectedOrder.status === "Жеткізілуде" && (
                <div className="rounded-xl border border-violet-500/20 bg-violet-500/10 p-4">
                  <div className="flex items-center gap-3">
                    <Plane className="text-violet-400" size={22} />
                    <div>
                      <p className="font-semibold text-violet-300">Дрон жолда</p>
                      <p className="mt-1 text-xs text-slate-400">
                        60 секундтан кейін жеткізілді мәртебесіне өтеді.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {selectedOrder.status === "Жеткізілді" && (
                <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-4">
                  <p className="font-semibold text-cyan-300">Дрон межелі мекенжайға жетті</p>
                  <p className="mt-1 text-xs text-slate-400">
                    30 секундтан кейін тапсырыс автоматты түрде аяқталады.
                  </p>
                </div>
              )}

              {selectedOrder.status === "Аяқталды" && (
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                  <p className="font-semibold text-emerald-300">Тапсырыс сәтті аяқталды</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Дрон бос дрондар қатарына қайтарылады.
                  </p>
                </div>
              )}

              {updatingId && (
                <p className="flex items-center justify-center gap-2 text-xs text-slate-400">
                  <Loader2 size={15} className="animate-spin" />
                  Өзгерістер сақталуда...
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
