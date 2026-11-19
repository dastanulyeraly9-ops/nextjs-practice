
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Users,
  ShieldCheck,
  ShoppingBag,
  Wallet,
  Plane,
  Battery,
  RefreshCw,
  TrendingUp,
  CalendarDays,
  Package,
  UserRound,
  AlertCircle,
  CheckCircle2,
  BarChart3,
  Loader2,
  Database,
  CircleDollarSign,
} from "lucide-react";

type ProfileRecord = {
  role: string | null;
  created_at: string | null;
};

type OrderRecord = {
  created_at: string | null;
  status: string | null;
  price: number | string | null;
};

type DroneRecord = {
  status: string | null;
  battery_percent: number | null;
};

type AnalyticsData = {
  metrics: {
    users: number;
    moderators: number;
    admins: number;
    orders: number;
    drones: number;
    totalOrderValue: number;
    averageOrderValue: number;
    pricedOrders: number;
    averageBattery: number | null;
  };
  profiles: ProfileRecord[];
  orders: OrderRecord[];
  drones: DroneRecord[];
  generatedAt: string;
};

type MonthlyStat = {
  key: string;
  label: string;
  orders: number;
  users: number;
  value: number;
};

const numberFormat = new Intl.NumberFormat("kk-KZ");

function formatNumber(value: number) {
  return numberFormat.format(Math.round(value));
}

function formatMoney(value: number) {
  return `${formatNumber(value)} ₸`;
}

function getMonthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getLastSixMonths(
  orders: OrderRecord[],
  profiles: ProfileRecord[]
): MonthlyStat[] {
  const now = new Date();
  const months: MonthlyStat[] = [];

  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);

    months.push({
      key: getMonthKey(date),
      label: date.toLocaleDateString("kk-KZ", { month: "short" }),
      orders: 0,
      users: 0,
      value: 0,
    });
  }

  const monthMap = new Map(months.map((month) => [month.key, month]));

  orders.forEach((order) => {
    if (!order.created_at) return;

    const month = monthMap.get(getMonthKey(new Date(order.created_at)));
    if (!month) return;

    month.orders += 1;

    const price = Number(order.price);
    if (Number.isFinite(price) && price > 0) {
      month.value += price;
    }
  });

  profiles.forEach((profile) => {
    if (!profile.created_at) return;

    const month = monthMap.get(getMonthKey(new Date(profile.created_at)));
    if (month) month.users += 1;
  });

  return months;
}

function getCounts(items: string[]) {
  const counts = new Map<string, number>();

  items.forEach((item) => {
    const label = item?.trim() || "Мәртебесі көрсетілмеген";
    counts.set(label, (counts.get(label) || 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

function percentage(value: number, total: number) {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

function Panel({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-700/60 bg-[#101c2e] p-5 shadow-xl shadow-black/10 sm:p-7">
      {children}
    </section>
  );
}

function SectionTitle({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: typeof Activity;
}) {
  return (
    <div className="mb-6 flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/10 bg-cyan-400/10 text-cyan-400">
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-white sm:text-lg">
          {title}
        </h2>
        <p className="mt-1 text-xs leading-5 text-slate-400">
          {description}
        </p>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  accent,
}: {
  title: string;
  value: string;
  description: string;
  icon: typeof Users;
  accent: string;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-700/60 bg-[#101c2e] p-5 transition duration-200 hover:border-cyan-400/30 hover:bg-[#132238]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-400">{title}</p>
          <p className="mt-3 break-words text-3xl font-bold tracking-tight text-white">
            {value}
          </p>
        </div>
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${accent}`}>
          <Icon size={22} />
        </div>
      </div>
      <p className="mt-4 text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-700 bg-[#0b1524] p-6 text-center text-sm text-slate-500">
      {text}
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await fetch("/api/admin/analytics", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Аналитиканы жүктеу мүмкін болмады.");
      }

      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Белгісіз қате пайда болды."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const monthlyStats = useMemo(() => {
    if (!data) return [];
    return getLastSixMonths(data.orders, data.profiles);
  }, [data]);

  const orderStatuses = useMemo(() => {
    if (!data) return [];
    return getCounts(data.orders.map((order) => order.status || ""));
  }, [data]);

  const droneStatuses = useMemo(() => {
    if (!data) return [];
    return getCounts(data.drones.map((drone) => drone.status || ""));
  }, [data]);

  const maxOrders = Math.max(1, ...monthlyStats.map((month) => month.orders));
  const maxUsers = Math.max(1, ...monthlyStats.map((month) => month.users));
  const maxMonthlyValue = Math.max(
    1,
    ...monthlyStats.map((month) => month.value)
  );

  const lastUpdated = data?.generatedAt
    ? new Date(data.generatedAt).toLocaleString("kk-KZ", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center rounded-2xl bg-[#080f1c] text-white">
        <div className="text-center">
          <Loader2 size={38} className="mx-auto animate-spin text-cyan-400" />
          <p className="mt-4 text-sm text-slate-400">
            Аналитика деректері жүктелуде...
          </p>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-red-400/20 bg-[#101c2e] p-7 text-white">
        <div className="flex items-center gap-3 text-red-400">
          <AlertCircle size={24} />
          <h2 className="font-semibold">Деректерді жүктеу қатесі</h2>
        </div>
        <p className="mt-4 text-sm leading-6 text-slate-300">{error}</p>
        <button
          onClick={() => loadAnalytics()}
          className="mt-6 flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-[#07111e] transition hover:bg-cyan-400"
        >
          <RefreshCw size={16} />
          Қайта жүктеу
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { metrics } = data;

  return (
    <div className="w-full min-w-0 space-y-8 overflow-x-hidden rounded-2xl bg-[#080f1c] p-4 text-white sm:p-6 lg:p-8">
      <header className="flex min-w-0 flex-col justify-between gap-5 xl:flex-row xl:items-end">
        <div className="min-w-0">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
            <BarChart3 size={16} />
            Q'Fly әкімшілік панелі
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Аналитика
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
            Жүйедегі пайдаланушылар, тапсырыстар, қаржы және дрондар туралы
            нақты статистика.
          </p>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {lastUpdated && (
            <div className="flex items-center gap-2 rounded-xl border border-slate-700/60 bg-[#101c2e] px-3 py-3 text-xs text-slate-400">
              <CalendarDays size={15} className="text-cyan-400" />
              {lastUpdated}
            </div>
          )}
          <button
            onClick={() => loadAnalytics(true)}
            disabled={refreshing}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#101c2e] px-4 py-3 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Жаңарту
          </button>
        </div>
      </header>

      {error && (
        <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <section className="min-w-0">
        <div className="mb-4 flex items-center gap-2">
          <Activity size={19} className="text-cyan-400" />
          <h2 className="font-semibold text-white">
            Жүйенің негізгі көрсеткіштері
          </h2>
        </div>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Пайдаланушылар"
            value={formatNumber(metrics.users)}
            description="USER рөліндегі аккаунттар"
            icon={Users}
            accent="bg-cyan-400/10 text-cyan-400"
          />
          <MetricCard
            title="Модераторлар"
            value={formatNumber(metrics.moderators)}
            description="MODERATOR рөліндегі аккаунттар"
            icon={ShieldCheck}
            accent="bg-violet-400/10 text-violet-400"
          />
          <MetricCard
            title="Барлық тапсырыстар"
            value={formatNumber(metrics.orders)}
            description="Базадағы тапсырыстардың нақты саны"
            icon={ShoppingBag}
            accent="bg-amber-400/10 text-amber-400"
          />
          <MetricCard
            title="Дрондар"
            value={formatNumber(metrics.drones)}
            description="Базада тіркелген дрондар"
            icon={Plane}
            accent="bg-emerald-400/10 text-emerald-400"
          />
        </div>
      </section>

      <Panel>
        <SectionTitle
          title="Тапсырыстар динамикасы"
          description="Соңғы 6 айдағы тапсырыстар мен тіркелген пайдаланушылар"
          icon={TrendingUp}
        />

        <div className="grid min-w-0 gap-8 lg:grid-cols-2">
          <div className="min-w-0">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-300">
                Айлар бойынша тапсырыстар
              </p>
              <span className="text-xs text-slate-500">Саны</span>
            </div>

            <div className="flex h-56 items-end justify-between gap-3 border-b border-slate-700 pb-2">
              {monthlyStats.map((month) => (
                <div key={month.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-xs font-medium text-slate-300">{month.orders}</span>
                  <div className="flex h-36 w-full items-end justify-center">
                    <div
                      className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-cyan-700 to-cyan-300 transition-all"
                      style={{
                        height: `${month.orders > 0 ? Math.max(5, (month.orders / maxOrders) * 100) : 0}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs capitalize text-slate-500">{month.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-300">Жаңа пайдаланушылар</p>
              <span className="text-xs text-slate-500">Тіркелу саны</span>
            </div>

            <div className="flex h-56 items-end justify-between gap-3 border-b border-slate-700 pb-2">
              {monthlyStats.map((month) => (
                <div key={month.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-xs font-medium text-slate-300">{month.users}</span>
                  <div className="flex h-36 w-full items-end justify-center">
                    <div
                      className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-violet-700 to-violet-300 transition-all"
                      style={{
                        height: `${month.users > 0 ? Math.max(5, (month.users / maxUsers) * 100) : 0}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs capitalize text-slate-500">{month.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-5 text-xs leading-5 text-slate-500">
          Графиктер profiles және orders кестелеріндегі created_at өрісі бойынша есептеледі.
        </p>
      </Panel>

      <Panel>
        <SectionTitle
          title="Тапсырыстар мәртебесі"
          description="Базада сақталған мәртебелер бойынша бөлініс"
          icon={Package}
        />

        {orderStatuses.length === 0 ? (
          <EmptyState text="Әзірге тапсырыс жоқ." />
        ) : (
          <div className="space-y-5">
            <div className="flex h-4 overflow-hidden rounded-full bg-[#0b1524]">
              {orderStatuses.map((status, index) => {
                const colors = [
                  "bg-cyan-400",
                  "bg-emerald-400",
                  "bg-amber-400",
                  "bg-violet-400",
                  "bg-rose-400",
                  "bg-blue-400",
                  "bg-orange-400",
                ];
                return (
                  <div
                    key={status.label}
                    className={colors[index % colors.length]}
                    style={{ width: `${percentage(status.count, metrics.orders)}%` }}
                    title={`${status.label}: ${status.count}`}
                  />
                );
              })}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {orderStatuses.map((status, index) => {
                const colors = [
                  "bg-cyan-400",
                  "bg-emerald-400",
                  "bg-amber-400",
                  "bg-violet-400",
                  "bg-rose-400",
                  "bg-blue-400",
                  "bg-orange-400",
                ];
                return (
                  <div key={status.label} className="flex min-w-0 items-center justify-between rounded-xl border border-slate-700/50 bg-[#0b1524] p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`h-3 w-3 shrink-0 rounded-full ${colors[index % colors.length]}`} />
                      <span className="truncate text-sm text-slate-300">{status.label}</span>
                    </div>
                    <div className="ml-3 text-right">
                      <p className="font-semibold text-white">{status.count}</p>
                      <p className="text-xs text-slate-500">{percentage(status.count, metrics.orders)}%</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Panel>

      <Panel>
        <SectionTitle
          title="Қаржылық аналитика"
          description="Тапсырыстардағы price бағаны бойынша есеп"
          icon={Wallet}
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-xl border border-cyan-400/15 bg-cyan-400/[0.05] p-5">
            <CircleDollarSign size={22} className="text-cyan-400" />
            <p className="mt-4 text-sm text-slate-400">Тапсырыстардың есептелген құны</p>
            <p className="mt-3 text-2xl font-bold text-cyan-300">{formatMoney(metrics.totalOrderValue)}</p>
            <p className="mt-2 text-xs text-slate-500">Бағасы сақталған тапсырыстардың қосындысы</p>
          </div>

          <div className="rounded-xl border border-violet-400/15 bg-violet-400/[0.05] p-5">
            <Wallet size={22} className="text-violet-400" />
            <p className="mt-4 text-sm text-slate-400">Орташа тапсырыс бағасы</p>
            <p className="mt-3 text-2xl font-bold text-violet-300">{formatMoney(metrics.averageOrderValue)}</p>
            <p className="mt-2 text-xs text-slate-500">Бағасы бар тапсырыстар бойынша</p>
          </div>

          <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.05] p-5">
            <ShoppingBag size={22} className="text-emerald-400" />
            <p className="mt-4 text-sm text-slate-400">Бағасы сақталған тапсырыстар</p>
            <p className="mt-3 text-2xl font-bold text-emerald-300">{formatNumber(metrics.pricedOrders)}</p>
            <p className="mt-2 text-xs text-slate-500">price мәні бос емес тапсырыстар</p>
          </div>
        </div>

        <div className="mt-8">
          <p className="mb-5 text-sm font-medium text-slate-300">Айлар бойынша тапсырыс құны</p>
          <div className="space-y-4">
            {monthlyStats.map((month) => (
              <div key={month.key}>
                <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                  <span className="capitalize text-slate-400">{month.label}</span>
                  <span className="font-medium text-slate-200">{formatMoney(month.value)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#0b1524]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-600 to-cyan-300 transition-all"
                    style={{ width: `${(month.value / maxMonthlyValue) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-7 flex gap-3 rounded-xl border border-amber-400/15 bg-amber-400/[0.04] p-4">
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-400" />
          <p className="text-xs leading-6 text-slate-400">
            Бұл көрсеткіштер сақталған тапсырыс бағаларын көрсетеді.
            Нақты төленген ақша ретінде есептелмейді. Бағасы NULL болған
            бұрынғы тапсырыстар қосындыға кірмейді.
          </p>
        </div>
      </Panel>

      <Panel>
        <SectionTitle
          title="Дрондар аналитикасы"
          description="Дрондардың базадағы мәртебелері мен батарея деңгейі"
          icon={Plane}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-700/50 bg-[#0b1524] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">Барлық дрон</p>
              <Plane size={21} className="text-cyan-400" />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">{formatNumber(metrics.drones)}</p>
            <p className="mt-2 text-xs text-slate-500">drones кестесіндегі нақты саны</p>
          </div>

          <div className="rounded-xl border border-slate-700/50 bg-[#0b1524] p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">Орташа батарея</p>
              <Battery size={21} className="text-emerald-400" />
            </div>
            <p className="mt-3 text-3xl font-bold text-white">
              {metrics.averageBattery === null ? "—" : `${Math.round(metrics.averageBattery)}%`}
            </p>
            <p className="mt-2 text-xs text-slate-500">Батарея мәні бар дрондар бойынша</p>
          </div>
        </div>

        <div className="mt-7">
          <h3 className="mb-4 text-sm font-medium text-slate-300">Дрондардың мәртебелері</h3>
          {droneStatuses.length === 0 ? (
            <EmptyState text="Әзірге дрон тіркелмеген." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {droneStatuses.map((status, index) => {
                const colors = [
                  "text-cyan-400",
                  "text-emerald-400",
                  "text-amber-400",
                  "text-violet-400",
                  "text-rose-400",
                ];
                return (
                  <div key={status.label} className="rounded-xl border border-slate-700/50 bg-[#0b1524] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-slate-400">{status.label}</span>
                      <span className={`text-xl font-bold ${colors[index % colors.length]}`}>{status.count}</span>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${colors[index % colors.length].replace("text-", "bg-")}`}
                        style={{ width: `${percentage(status.count, metrics.drones)}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      {percentage(status.count, metrics.drones)}% барлық дроннан
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Panel>

      <Panel>
        <SectionTitle
          title="Пайдаланушылар аналитикасы"
          description="Аккаунттардың рөлдері мен тіркелу статистикасы"
          icon={UserRound}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-cyan-400/15 bg-[#0b1524] p-5">
            <Users size={21} className="text-cyan-400" />
            <p className="mt-4 text-2xl font-bold text-white">{formatNumber(metrics.users)}</p>
            <p className="mt-1 text-sm text-slate-400">Пайдаланушылар</p>
          </div>
          <div className="rounded-xl border border-violet-400/15 bg-[#0b1524] p-5">
            <ShieldCheck size={21} className="text-violet-400" />
            <p className="mt-4 text-2xl font-bold text-white">{formatNumber(metrics.moderators)}</p>
            <p className="mt-1 text-sm text-slate-400">Модераторлар</p>
          </div>
          <div className="rounded-xl border border-amber-400/15 bg-[#0b1524] p-5">
            <CheckCircle2 size={21} className="text-amber-400" />
            <p className="mt-4 text-2xl font-bold text-white">{formatNumber(metrics.admins)}</p>
            <p className="mt-1 text-sm text-slate-400">Әкімшілер</p>
          </div>
        </div>

        <div className="mt-8">
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays size={17} className="text-cyan-400" />
            <h3 className="text-sm font-medium text-slate-300">Соңғы 6 айдағы тіркелулер</h3>
          </div>

          <div className="space-y-4">
            {monthlyStats.map((month) => (
              <div key={month.key}>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="capitalize text-slate-400">{month.label}</span>
                  <span className="font-medium text-white">{month.users} пайдаланушы</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#0b1524]">
                  <div
                    className="h-full rounded-full bg-violet-400 transition-all"
                    style={{ width: `${(month.users / maxUsers) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-700/60 bg-[#0b1524] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <Database size={20} className="mt-0.5 shrink-0 text-emerald-400" />
          <div>
            <p className="text-sm font-medium text-slate-200">
              Деректер Supabase базасынан алынды
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Негізгі сандар API қайтарған нақты есептерге негізделген.
              Диаграммалар API жіберген жазбалар бойынша жасалады.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500">
          <Activity size={15} />
          Жаңартылған кездегі дерек
        </div>
      </div>
    </div>
  );
}
