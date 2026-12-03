
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/client";

const OrderTrackingMap = dynamic(
  () => import("@/components/OrderTrackingMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[340px] items-center justify-center rounded-2xl border border-white/10 bg-[#111c2e] text-sm text-gray-400">
        Карта жүктелуде...
      </div>
    ),
  }
);

type Order = {
  id: string;
  order_number: string;
  item_name: string;
  category: string;
  item_description: string;
  package_type: string;
  weight_kg: number;
  length_cm: number;
  width_cm: number;
  height_cm: number;
  pickup_address: string;
  delivery_address: string;
  status: string;
  rejection_reason: string | null;
  created_at: string;
  flight_started_at: string | null;
  delivered_at: string | null;
};

const normalizeStatus = (status: string) =>
  (status || "").trim().toLowerCase();

const WAITING_STATUSES = [
  "тексерілуде",
  "күтілуде",
  "қабылданды",
];

const DELIVERING_STATUSES = ["жеткізілуде"];

const COMPLETED_STATUSES = [
  "жеткізілді",
  "аяқталды",
];

const CANCELLED_STATUSES = [
  "бас тартылды",
  "қабылданбады",
  "болдырылмады",
];

const TRACKING_STATUSES = [
  "қабылданды",
  "жеткізілуде",
  "жеткізілді",
];

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("Барлығы");

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let isMounted = true;

    async function loadOrders() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!isMounted) return;

      if (authError || !user) {
        setError("Тапсырыстарды көру үшін жүйеге кіріңіз.");
        setLoading(false);
        return;
      }

      const { data, error: ordersError } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!isMounted) return;

      if (ordersError) {
        console.error("Orders loading error:", ordersError);
        setError("Тапсырыстарды жүктеу кезінде қате пайда болды.");
      } else {
        setOrders((data || []) as Order[]);
        setError("");
      }

      setLoading(false);

      if (!channel) {
        channel = supabase
          .channel(`user-orders-${user.id}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "orders",
              filter: `user_id=eq.${user.id}`,
            },
            () => {
              if (isMounted) {
                loadOrders();
              }
            }
          )
          .subscribe();
      }
    }

    loadOrders();

    return () => {
      isMounted = false;

      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  const getStatusStyle = (status: string) => {
    const normalized = normalizeStatus(status);

    if (COMPLETED_STATUSES.includes(normalized)) {
      return "bg-emerald-500/15 text-emerald-400 border-emerald-500/20";
    }

    if (DELIVERING_STATUSES.includes(normalized)) {
      return "bg-cyan-500/15 text-cyan-400 border-cyan-500/20";
    }

    if (CANCELLED_STATUSES.includes(normalized)) {
      return "bg-red-500/15 text-red-400 border-red-500/20";
    }

    return "bg-amber-500/15 text-amber-400 border-amber-500/20";
  };

  const filteredOrders = orders.filter((order) => {
    const status = normalizeStatus(order.status);

    if (filter === "Барлығы") return true;

    if (filter === "Күтілуде") {
      return WAITING_STATUSES.includes(status);
    }

    if (filter === "Жеткізілуде") {
      return DELIVERING_STATUSES.includes(status);
    }

    if (filter === "Аяқталды") {
      return COMPLETED_STATUSES.includes(status);
    }

    if (filter === "Бас тартылды") {
      return CANCELLED_STATUSES.includes(status);
    }

    return true;
  });

  // Карта тек аяқталмаған, бақылауға болатын тапсырысқа көрсетіледі.
  const trackingOrder = orders.find((order) =>
    TRACKING_STATUSES.includes(normalizeStatus(order.status))
  );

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
          <Link href="/" className="text-2xl font-black tracking-tight">
            Q<span className="text-cyan-400">'</span>FLY
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              href="/delivery"
              className="rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-black transition hover:bg-cyan-400"
            >
              + Тапсырыс беру
            </Link>

            <Link
              href="/profile"
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300 transition hover:bg-white/5"
            >
              Профиль
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">
            Q'FLY DELIVERY
          </p>

          <h1 className="text-3xl font-black md:text-4xl">
            Тапсырыстар тарихы
          </h1>

          <p className="mt-3 text-gray-400">
            Барлық тапсырыстарыңызды осы жерден бақылай аласыз.
          </p>
        </div>

        {/* Статистика */}
        <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            {
              label: "Барлық тапсырыс",
              value: orders.length,
            },
            {
              label: "Күтілуде",
              value: orders.filter((o) =>
                WAITING_STATUSES.includes(normalizeStatus(o.status))
              ).length,
            },
            {
              label: "Жеткізілуде",
              value: orders.filter((o) =>
                DELIVERING_STATUSES.includes(normalizeStatus(o.status))
              ).length,
            },
            {
              label: "Аяқталды",
              value: orders.filter((o) =>
                COMPLETED_STATUSES.includes(normalizeStatus(o.status))
              ).length,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-white/10 bg-[#111c2e] p-5"
            >
              <p className="text-sm text-gray-400">{item.label}</p>
              <p className="mt-2 text-3xl font-black">{item.value}</p>
            </div>
          ))}
        </div>

        {/* Фильтрлер */}
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            "Барлығы",
            "Күтілуде",
            "Жеткізілуде",
            "Аяқталды",
            "Бас тартылды",
          ].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                filter === item
                  ? "border-cyan-400 bg-cyan-500/15 text-cyan-400"
                  : "border-white/10 bg-[#111c2e] text-gray-400 hover:text-white"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {/* Карта */}
        {!loading && !error && trackingOrder && (
          <div className="mb-8">
            <div className="mb-4">
              <h2 className="text-xl font-bold">
                Тапсырысты картадан бақылау
              </h2>

              <p className="mt-1 text-sm text-gray-400">
                №{trackingOrder.order_number} тапсырысының бағыты
              </p>
            </div>

            <OrderTrackingMap
              pickupAddress={trackingOrder.pickup_address}
              deliveryAddress={trackingOrder.delivery_address}
              status={trackingOrder.status}
              flightStartedAt={trackingOrder.flight_started_at}
            />
          </div>
        )}

        {/* Тапсырыстар */}
        {loading ? (
          <div className="rounded-2xl border border-white/10 bg-[#111c2e] py-20 text-center text-gray-400">
            Тапсырыстар жүктелуде...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-8 text-center">
            <p className="text-red-400">{error}</p>

            <Link
              href="/login"
              className="mt-5 inline-block rounded-xl bg-cyan-500 px-5 py-3 font-bold text-black"
            >
              Жүйеге кіру
            </Link>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#111c2e] px-5 py-16 text-center">
            <h2 className="text-xl font-bold">
              {orders.length === 0
                ? "Әзірге тапсырыстар жоқ"
                : "Бұл санатта тапсырыстар жоқ"}
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              {orders.length === 0
                ? "Алғашқы тапсырысыңызды беріп көріңіз."
                : "Басқа санатты таңдап көріңіз."}
            </p>

            {orders.length === 0 && (
              <Link
                href="/delivery"
                className="mt-6 inline-block rounded-xl bg-cyan-500 px-6 py-3 font-bold text-black transition hover:bg-cyan-400"
              >
                Тапсырыс беру
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {filteredOrders.map((order) => (
              <article
                key={order.id}
                className="rounded-2xl border border-white/10 bg-[#111c2e] p-5 md:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                  <div>
                    <p className="text-xs text-gray-500">
                      Тапсырыс нөмірі
                    </p>

                    <h2 className="mt-1 text-lg font-bold">
                      #{order.order_number || order.id.slice(0, 8)}
                    </h2>

                    <p className="mt-1 text-xs text-gray-500">
                      {formatDate(order.created_at)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full border px-4 py-2 text-xs font-bold ${getStatusStyle(
                      order.status
                    )}`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="grid gap-6 py-6 md:grid-cols-2">
                  <div>
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-cyan-400">
                      Зат туралы ақпарат
                    </p>

                    <h3 className="text-lg font-bold">
                      {order.item_name || "Зат атауы көрсетілмеген"}
                    </h3>

                    <p className="mt-1 text-sm text-gray-400">
                      {order.category}
                    </p>

                    {order.item_description && (
                      <p className="mt-3 text-sm leading-6 text-gray-400">
                        {order.item_description}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-lg bg-white/5 px-3 py-2 text-gray-300">
                        Салмағы: {order.weight_kg} кг
                      </span>

                      <span className="rounded-lg bg-white/5 px-3 py-2 text-gray-300">
                        Қаптама: {order.package_type}
                      </span>

                      <span className="rounded-lg bg-white/5 px-3 py-2 text-gray-300">
                        Өлшемі: {order.length_cm} × {order.width_cm} ×{" "}
                        {order.height_cm} см
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-cyan-400">
                      Жеткізу бағыты
                    </p>

                    <div className="space-y-4">
                      <div className="flex gap-3">
                        <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cyan-500/15 text-xs font-bold text-cyan-400">
                          A
                        </span>

                        <div>
                          <p className="text-xs text-gray-500">
                            Алу мекенжайы
                          </p>

                          <p className="mt-1 text-sm text-gray-200">
                            {order.pickup_address}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-xs font-bold text-amber-400">
                          B
                        </span>

                        <div>
                          <p className="text-xs text-gray-500">
                            Жеткізу мекенжайы
                          </p>

                          <p className="mt-1 text-sm text-gray-200">
                            {order.delivery_address}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {order.rejection_reason && (
                  <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4">
                    <p className="text-xs font-bold text-red-400">
                      Бас тарту себебі
                    </p>

                    <p className="mt-1 text-sm text-gray-300">
                      {order.rejection_reason}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
