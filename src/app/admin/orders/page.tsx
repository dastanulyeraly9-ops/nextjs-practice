
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft,
  Search,
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  Truck,
  RefreshCw,
  Eye,
  X,
  MapPin,
  Phone,
  User,
  CalendarDays,
  Weight,
  Ruler,
  Filter,
} from "lucide-react";

type Order = {
  id: string;
  order_number: string | null;
  user_id: string | null;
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
  status: string;
  rejection_reason: string | null;
  created_at: string;
  flight_started_at: string | null;
  delivered_at: string | null;
};

const filters = [
  "Барлығы",
  "Тексерілуде",
  "Қабылданды",
  "Жеткізілуде",
  "Жеткізілді",
  "Аяқталды",
  "Қабылданбады",
  "Болдырылмады",
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Барлығы");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const supabase = useMemo(() => createClient(), []);

  const loadOrders = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setError("Жүйеге кіру қажет.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || profile?.role !== "ADMIN") {
      setError("Бұл бетке тек әкімші кіре алады.");
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const { data, error: ordersError } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (ordersError) {
      console.error("Admin orders error:", ordersError);
      setError("Тапсырыстарды жүктеу мүмкін болмады. Базаға қолжетімділікті тексеріңіз.");
    } else {
      setOrders((data || []) as Order[]);
    }

    setLoading(false);
    setRefreshing(false);
  }, [supabase]);

  useEffect(() => {
    loadOrders();

    const channel = supabase
      .channel("admin-all-orders")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        () => {
          loadOrders(true);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadOrders, supabase]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesFilter =
        filter === "Барлығы" || order.status === filter;

      const matchesSearch =
        !query ||
        [
          order.order_number,
          order.customer_name,
          order.customer_phone,
          order.item_name,
          order.pickup_address,
          order.delivery_address,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      return matchesFilter && matchesSearch;
    });
  }, [orders, search, filter]);

  const stats = [
    {
      label: "Барлық тапсырыс",
      value: orders.length,
      icon: Package,
      color: "text-cyan-400",
      bg: "bg-cyan-500/10",
    },
    {
      label: "Қарастырылуда",
      value: orders.filter((o) => o.status === "Тексерілуде").length,
      icon: Clock,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
    },
    {
      label: "Жеткізілуде",
      value: orders.filter((o) => o.status === "Жеткізілуде").length,
      icon: Truck,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      label: "Аяқталды",
      value: orders.filter((o) =>
        ["Жеткізілді", "Аяқталды"].includes(o.status)
      ).length,
      icon: CheckCircle2,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
  ];

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "Жеткізілді":
      case "Аяқталды":
        return "border-emerald-500/20 bg-emerald-500/10 text-emerald-400";
      case "Жеткізілуде":
        return "border-blue-500/20 bg-blue-500/10 text-blue-400";
      case "Қабылданды":
        return "border-cyan-500/20 bg-cyan-500/10 text-cyan-400";
      case "Қабылданбады":
      case "Болдырылмады":
        return "border-red-500/20 bg-red-500/10 text-red-400";
      default:
        return "border-amber-500/20 bg-amber-500/10 text-amber-400";
    }
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleString("kk-KZ", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <main className="min-h-screen bg-[#080d18] text-white">
      <header className="border-b border-white/10 bg-[#0c1423]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-gray-400 transition hover:bg-white/5 hover:text-white"
            >
              <ArrowLeft size={19} />
            </Link>

            <div>
              <Link href="/admin" className="text-xl font-black">
                Q<span className="text-cyan-400">'</span>FLY
              </Link>
              <p className="text-xs text-gray-500">Әкімшілік басқару</p>
            </div>
          </div>

          <button
            onClick={() => loadOrders(true)}
            disabled={refreshing}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111c2e] px-4 py-2.5 text-sm font-semibold text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Жаңарту
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-9">
        <div className="mb-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">
            ADMINISTRATION
          </p>
          <h1 className="text-3xl font-black md:text-4xl">
            Тапсырыстарды басқару
          </h1>
          <p className="mt-2 text-sm text-gray-400">
            Жүйедегі барлық пайдаланушылардың тапсырыстарын бақылау.
          </p>
        </div>

        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-[#111c2e] p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-400">{item.label}</p>
                  <div className={`rounded-xl p-2.5 ${item.bg}`}>
                    <Icon size={19} className={item.color} />
                  </div>
                </div>
                <p className="mt-4 text-3xl font-black tabular-nums">
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#111c2e] p-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-md">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Нөмір, клиент, телефон немесе зат..."
              className="w-full rounded-xl border border-white/10 bg-[#080d18] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-cyan-500"
            />
          </div>

          <div className="flex items-center gap-2 text-sm text-gray-400">
            <Filter size={17} />
            <span>Табылды: {filteredOrders.length}</span>
          </div>
        </div>

        <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
          {filters.map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`shrink-0 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                filter === item
                  ? "border-cyan-400 bg-cyan-500/10 text-cyan-400"
                  : "border-white/10 bg-[#111c2e] text-gray-400 hover:text-white"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-[#111c2e] py-20 text-center text-gray-400">
            <RefreshCw className="mx-auto mb-3 animate-spin" size={25} />
            Тапсырыстар жүктелуде...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-8 text-center">
            <XCircle className="mx-auto mb-3 text-red-400" size={30} />
            <p className="text-red-300">{error}</p>
            <button
              onClick={() => loadOrders()}
              className="mt-5 rounded-xl bg-cyan-500 px-5 py-3 font-bold text-black hover:bg-cyan-400"
            >
              Қайта жүктеу
            </button>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#111c2e] px-5 py-20 text-center">
            <Package className="mx-auto mb-4 text-gray-500" size={38} />
            <h2 className="text-lg font-bold">Тапсырыстар табылмады</h2>
            <p className="mt-2 text-sm text-gray-500">
              Іздеу сөзін немесе сүзгіні өзгертіп көріңіз.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111c2e]">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="font-bold">Барлық тапсырыс</h2>
              <span className="text-xs text-gray-500">
                {filteredOrders.length} тапсырыс
              </span>
            </div>

            <div className="divide-y divide-white/5">
              {filteredOrders.map((order) => (
                <article
                  key={order.id}
                  className="p-5 transition hover:bg-white/[0.02] md:px-6"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-3">
                        <span className="font-bold text-white">
                          #{order.order_number || order.id.slice(0, 8)}
                        </span>
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-bold ${getStatusStyle(order.status)}`}
                        >
                          {order.status}
                        </span>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <div className="flex items-center gap-2 text-sm text-gray-300">
                          <User size={16} className="shrink-0 text-gray-500" />
                          <span className="truncate">
                            {order.customer_name || "Аты көрсетілмеген"}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-gray-300">
                          <Phone size={16} className="shrink-0 text-gray-500" />
                          <span>{order.customer_phone || "Нөмір жоқ"}</span>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-gray-300">
                          <Package size={16} className="shrink-0 text-gray-500" />
                          <span className="truncate">
                            {order.item_name || "Зат көрсетілмеген"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1.5">
                          <CalendarDays size={14} />
                          {formatDate(order.created_at)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Weight size={14} />
                          {order.weight_kg ?? "—"} кг
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-4 py-3 text-sm font-bold text-cyan-400 transition hover:bg-cyan-500/20"
                    >
                      <Eye size={16} />
                      Толық ақпарат
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="my-auto w-full max-w-2xl rounded-2xl border border-white/10 bg-[#111c2e] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-white/10 p-5 md:p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                  Тапсырыс туралы толық ақпарат
                </p>
                <h2 className="mt-2 text-xl font-black">
                  #{selectedOrder.order_number || selectedOrder.id.slice(0, 8)}
                </h2>
                <span
                  className={`mt-3 inline-block rounded-full border px-3 py-1 text-xs font-bold ${getStatusStyle(selectedOrder.status)}`}
                >
                  {selectedOrder.status}
                </span>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-xl border border-white/10 p-2 text-gray-400 hover:bg-white/10 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-6 overflow-y-auto p-5 md:p-6">
              <div>
                <h3 className="mb-3 text-sm font-bold text-cyan-400">
                  Клиент туралы ақпарат
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Info label="Аты-жөні" value={selectedOrder.customer_name} />
                  <Info label="Телефон" value={selectedOrder.customer_phone} />
                  <Info label="Пайдаланушы ID" value={selectedOrder.user_id} />
                  <Info label="Тапсырыс күні" value={formatDate(selectedOrder.created_at)} />
                </div>
              </div>

              <div className="border-t border-white/10 pt-5">
                <h3 className="mb-3 text-sm font-bold text-cyan-400">
                  Жеткізілетін зат
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Info label="Зат атауы" value={selectedOrder.item_name} />
                  <Info label="Санаты" value={selectedOrder.category} />
                  <Info label="Қаптама түрі" value={selectedOrder.package_type} />
                  <Info label="Салмағы" value={selectedOrder.weight_kg != null ? `${selectedOrder.weight_kg} кг` : null} />
                  <Info label="Ұзындығы" value={selectedOrder.length_cm != null ? `${selectedOrder.length_cm} см` : null} />
                  <Info label="Ені" value={selectedOrder.width_cm != null ? `${selectedOrder.width_cm} см` : null} />
                  <Info label="Биіктігі" value={selectedOrder.height_cm != null ? `${selectedOrder.height_cm} см` : null} />
                </div>

                {selectedOrder.item_description && (
                  <div className="mt-3 rounded-xl bg-[#080d18] p-4">
                    <p className="mb-1 text-xs text-gray-500">Сипаттамасы</p>
                    <p className="text-sm text-gray-200">
                      {selectedOrder.item_description}
                    </p>
                  </div>
                )}
              </div>

              <div className="border-t border-white/10 pt-5">
                <h3 className="mb-3 text-sm font-bold text-cyan-400">
                  Жеткізу бағыты
                </h3>
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <MapPin className="mt-1 shrink-0 text-cyan-400" size={18} />
                    <div>
                      <p className="text-xs text-gray-500">Алу мекенжайы</p>
                      <p className="mt-1 text-sm text-gray-200">
                        {selectedOrder.pickup_address || "Көрсетілмеген"}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <MapPin className="mt-1 shrink-0 text-amber-400" size={18} />
                    <div>
                      <p className="text-xs text-gray-500">Жеткізу мекенжайы</p>
                      <p className="mt-1 text-sm text-gray-200">
                        {selectedOrder.delivery_address || "Көрсетілмеген"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 pt-5">
                <h3 className="mb-3 text-sm font-bold text-cyan-400">
                  Жеткізу уақыты
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Info
                    label="Ұшу басталған уақыт"
                    value={selectedOrder.flight_started_at ? formatDate(selectedOrder.flight_started_at) : "Әлі басталмаған"}
                  />
                  <Info
                    label="Жеткізілген уақыт"
                    value={selectedOrder.delivered_at ? formatDate(selectedOrder.delivered_at) : "Әлі жеткізілмеген"}
                  />
                </div>
              </div>

              {selectedOrder.rejection_reason && (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4">
                  <p className="text-xs font-bold text-red-400">
                    Бас тарту себебі
                  </p>
                  <p className="mt-2 text-sm text-gray-200">
                    {selectedOrder.rejection_reason}
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-white/10 p-5">
              <button
                onClick={() => setSelectedOrder(null)}
                className="w-full rounded-xl bg-cyan-500 py-3 font-bold text-black transition hover:bg-cyan-400"
              >
                Жабу
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  return (
    <div className="rounded-xl bg-[#080d18] p-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-gray-200">
        {value === null || value === undefined || value === ""
          ? "Көрсетілмеген"
          : value}
      </p>
    </div>
  );
}
