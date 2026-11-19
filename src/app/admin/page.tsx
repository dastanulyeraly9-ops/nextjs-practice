
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Users,
  ShoppingBag,
  Plane,
  UserCog,
  RefreshCw,
  Package,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type DashboardStats = {
  users: number;
  moderators: number;
  orders: number;
  drones: number;
  freeDrones: number;
  flyingDrones: number;
  pendingOrders: number;
  completedOrders: number;
};

const menuItems = [
  { title: "Пайдаланушылар", description: "Тіркелген пайдаланушылар", href: "/admin/users", icon: Users },
  { title: "Тапсырыстар", description: "Барлық тапсырыстарды басқару", href: "/admin/orders", icon: ShoppingBag },
  { title: "Дрондар", description: "Дрондардың жағдайын бақылау", href: "/admin/drones", icon: Plane },
  { title: "Модераторлар", description: "Модераторларды басқару", href: "/admin/moderators", icon: UserCog },
];

export default function AdminPage() {
  const supabase = createClient();

  const [stats, setStats] = useState<DashboardStats>({
    users: 0,
    moderators: 0,
    orders: 0,
    drones: 0,
    freeDrones: 0,
    flyingDrones: 0,
    pendingOrders: 0,
    completedOrders: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const results = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "USER"),
        supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "MODERATOR"),
        supabase.from("orders").select("*", { count: "exact", head: true }),
        supabase.from("drones").select("*", { count: "exact", head: true }),
        supabase.from("drones").select("*", { count: "exact", head: true }).eq("status", "Бос"),
        supabase.from("drones").select("*", { count: "exact", head: true }).eq("status", "Ұшуда"),
        supabase.from("orders").select("*", { count: "exact", head: true }).in("status", ["Тексерілуде", "Қабылданды"]),
        supabase.from("orders").select("*", { count: "exact", head: true }).in("status", ["Жеткізілді", "Аяқталды"]),
      ]);

      const failed = results.find((result) => result.error);
      if (failed?.error) throw failed.error;

      const [
        users,
        moderators,
        orders,
        drones,
        freeDrones,
        flyingDrones,
        pendingOrders,
        completedOrders,
      ] = results;

      setStats({
        users: users.count ?? 0,
        moderators: moderators.count ?? 0,
        orders: orders.count ?? 0,
        drones: drones.count ?? 0,
        freeDrones: freeDrones.count ?? 0,
        flyingDrones: flyingDrones.count ?? 0,
        pendingOrders: pendingOrders.count ?? 0,
        completedOrders: completedOrders.count ?? 0,
      });
    } catch (err) {
      console.error("Dashboard error:", err);
      setError("Мәліметтерді жүктеу кезінде қате пайда болды.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const statCards = [
    {
      title: "Пайдаланушылар",
      value: stats.users,
      description: "Тіркелген пайдаланушылар",
      icon: Users,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
    {
      title: "Модераторлар",
      value: stats.moderators,
      description: "Жүйені басқаратын қызметкерлер",
      icon: UserCog,
      color: "text-violet-400",
      bg: "bg-violet-500/10",
    },
    {
      title: "Барлық тапсырыстар",
      value: stats.orders,
      description: "Жүйедегі тапсырыстар саны",
      icon: ShoppingBag,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
    },
    {
      title: "Дрондар",
      value: stats.drones,
      description: "Жүйедегі барлық дрон",
      icon: Plane,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
    },
  ];

  return (
    <div className="min-w-0 space-y-8 pb-10 text-white">
      <div className="rounded-3xl border border-blue-400/20 bg-gradient-to-r from-blue-950 via-[#12264a] to-[#102039] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="mb-2 text-sm font-medium text-blue-300">
              Q&apos;Fly Administration
            </p>
            <h1 className="text-2xl font-bold sm:text-3xl">
              Қош келдіңіз!
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
              Бұл панель арқылы пайдаланушыларды, тапсырыстарды,
              модераторларды және дрондарды басқара аласыз.
            </p>
          </div>
          <div className="hidden h-24 w-24 items-center justify-center rounded-3xl border border-blue-300/20 bg-blue-400/10 sm:flex">
            <ShieldCheck size={48} className="text-blue-300" />
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={19} />
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">Жалпы статистика</h2>
          <p className="mt-1 text-sm text-slate-500">
            Supabase базасынан алынған мәліметтер
          </p>
        </div>
        <button
          onClick={loadDashboard}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Жаңарту
        </button>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="rounded-2xl border border-white/10 bg-[#111b2c] p-5 transition hover:-translate-y-1 hover:border-blue-400/30"
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-xl p-3 ${card.bg}`}>
                  <Icon size={22} className={card.color} />
                </div>
                <ArrowUpRight size={18} className="text-slate-600" />
              </div>
              <p className="mt-5 text-sm text-slate-400">{card.title}</p>
              <p className="mt-1 text-3xl font-bold">
                {loading ? "..." : card.value.toLocaleString("kk-KZ")}
              </p>
              <p className="mt-2 text-xs text-slate-500">{card.description}</p>
            </div>
          );
        })}
      </div>

      <div>
        <h2 className="text-lg font-bold">Жүйенің ағымдағы жағдайы</h2>
        <p className="mt-1 text-sm text-slate-500">
          Тапсырыстар мен дрондардың жұмыс көрсеткіштері
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { title: "Бос дрондар", value: stats.freeDrones, icon: CheckCircle2, color: "text-emerald-400" },
          { title: "Ұшудағы дрондар", value: stats.flyingDrones, icon: Plane, color: "text-blue-400" },
          { title: "Күтудегі тапсырыстар", value: stats.pendingOrders, icon: Clock, color: "text-amber-400" },
          { title: "Аяқталған тапсырыстар", value: stats.completedOrders, icon: Package, color: "text-violet-400" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-white/10 bg-[#111b2c] p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white/5 p-3">
                  <Icon className={item.color} size={21} />
                </div>
                <div>
                  <p className="text-sm text-slate-400">{item.title}</p>
                  <p className="text-2xl font-bold">{loading ? "..." : item.value}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <h2 className="text-lg font-bold">Әкімшілік бөлімдер</h2>
        <p className="mt-1 text-sm text-slate-500">
          Басқару үшін қажетті бөлімді таңдаңыз
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-[#111b2c] p-5 transition hover:border-blue-400/40 hover:bg-[#16243a]"
            >
              <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400 transition group-hover:bg-blue-500/20">
                <Icon size={23} />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold">{item.title}</h3>
                <p className="mt-1 text-xs text-slate-500">{item.description}</p>
              </div>
              <ArrowUpRight size={19} className="text-slate-600 transition group-hover:text-blue-400" />
            </Link>
          );
        })}
        <Link
          href="/admin/analytics"
          className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-[#111b2c] p-5 transition hover:border-blue-400/40 hover:bg-[#16243a]"
        >
          <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
            <ShoppingBag size={23} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold">Аналитика</h3>
            <p className="mt-1 text-xs text-slate-500">Жүйе статистикасы</p>
          </div>
          <ArrowUpRight size={19} className="text-slate-600" />
        </Link>
      </div>
    </div>
  );
}
