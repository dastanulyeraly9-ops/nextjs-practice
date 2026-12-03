
"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  Plane,
  UserCog,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  ShieldCheck,
  Loader2,
  Bell,
  AlertTriangle,
  Wrench,
  CheckCircle2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type FaultyDrone = {
  id: string;
  drone_number: string;
  status: string;
  unavailable_reason: string | null;
  fault_read_at: string | null;
};

const menuItems = [
  { title: "Басты бет", href: "/admin", icon: LayoutDashboard },
  { title: "Пайдаланушылар", href: "/admin/users", icon: Users },
  { title: "Тапсырыстар", href: "/admin/orders", icon: ShoppingBag },
  { title: "Дрондар", href: "/admin/drones", icon: Plane },
  { title: "Модераторлар", href: "/admin/moderators", icon: UserCog },
  { title: "Аналитика", href: "/admin/analytics", icon: ChartNoAxesCombined },
  { title: "Баптаулар", href: "/admin/settings", icon: Settings },
];

const faultStatuses = [
  "Ақау анықталды",
  "Толық техникалық жарамсыз",
  "Техникалық жұмыс жүргізілуде",
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = useMemo(() => createClient(), []);

  const [adminName, setAdminName] = useState("Әкімші");
  const [checking, setChecking] = useState(true);
  const [faultyDrones, setFaultyDrones] = useState<FaultyDrone[]>([]);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [readingDroneId, setReadingDroneId] = useState<string | null>(null);

  const unreadCount = faultyDrones.filter(
    (drone) => !drone.fault_read_at
  ).length;

  const currentPage =
    menuItems.find((item) =>
      item.href === "/admin"
        ? pathname === "/admin"
        : pathname === item.href || pathname.startsWith(`${item.href}/`)
    )?.title || "Басқару панелі";

  const loadFaultyDrones = async () => {
    const { data, error } = await supabase
      .from("drones")
      .select(
        "id, drone_number, status, unavailable_reason, fault_read_at"
      )
      .in("status", faultStatuses)
      .order("drone_number", { ascending: true });

    if (!error) {
      setFaultyDrones((data || []) as FaultyDrone[]);
    } else {
      console.error("Хабарламаларды жүктеу қатесі:", error.message);
    }
  };

  useEffect(() => {
    let active = true;

    async function checkAdmin() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      if (error || profile?.role !== "ADMIN") {
        router.replace("/login");
        return;
      }

      if (active) {
        setAdminName(profile.full_name || "Әкімші");
        setChecking(false);
      }
    }

    checkAdmin();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  useEffect(() => {
    loadFaultyDrones();

    const channel = supabase
      .channel("admin-fault-notifications")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "drones",
        },
        () => loadFaultyDrones()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  async function openDroneNotification(drone: FaultyDrone) {
    setReadingDroneId(drone.id);

    if (!drone.fault_read_at) {
      const readAt = new Date().toISOString();

      const { error } = await supabase
        .from("drones")
        .update({ fault_read_at: readAt })
        .eq("id", drone.id);

      if (error) {
        console.error("Хабарламаны оқу қатесі:", error.message);
        setReadingDroneId(null);
        return;
      }

      setFaultyDrones((current) =>
        current.map((item) =>
          item.id === drone.id
            ? { ...item, fault_read_at: readAt }
            : item
        )
      );
    }

    setNotificationOpen(false);
    setReadingDroneId(null);
    router.push(`/admin/drones?drone=${encodeURIComponent(drone.id)}`);
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d18] text-white">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-blue-400" size={36} />
          <p className="mt-4 text-sm text-slate-400">
            Әкімші аккаунты тексерілуде...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-[#080d18] text-white">
      <aside className="hidden w-[260px] shrink-0 flex-col border-r border-white/[0.08] bg-[#0c1423] p-5 lg:flex">
        <Link href="/admin" className="mb-10 flex items-center gap-3 px-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600">
            <Plane size={23} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-wide">Q&apos;Fly</h1>
            <p className="text-xs text-slate-400">Әкімшілік панель</p>
          </div>
        </Link>

        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Негізгі мәзір
        </p>

        <nav className="flex flex-col gap-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 transition ${
                  active
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                    : "text-slate-400 hover:bg-white/[0.05] hover:text-white"
                }`}
              >
                <Icon size={19} />
                <span className="text-sm font-medium">{item.title}</span>
                {active && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-white" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="text-blue-400" size={20} />
            <span className="text-sm font-semibold">Әкімші аккаунты</span>
          </div>

          <p className="truncate text-sm text-slate-300">{adminName}</p>
          <p className="mt-1 text-xs text-slate-500">ADMIN</p>

          <button
            onClick={handleLogout}
            className="mt-4 flex w-full items-center gap-2 rounded-lg border border-white/[0.08] px-3 py-2.5 text-sm text-slate-400 transition hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={16} />
            Жүйеден шығу
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between border-b border-white/[0.08] bg-[#0c1423] px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/15 text-blue-400 lg:hidden">
              <Plane size={21} />
            </div>

            <div className="min-w-0">
              <h2 className="text-lg font-bold sm:text-xl">{currentPage}</h2>
              <p className="mt-1 text-xs text-slate-500">
                Q&apos;Fly / Әкімшілік панель / {currentPage}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative">
              <button
                onClick={() => setNotificationOpen((value) => !value)}
                aria-label="Хабарламалар"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {notificationOpen && (
                <div className="absolute right-0 top-14 z-50 w-[min(360px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-white/10 bg-[#111c2e] shadow-2xl shadow-black/40">
                  <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
                    <div>
                      <p className="font-bold text-white">Хабарламалар</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Дрондардың техникалық жағдайы
                      </p>
                    </div>
                    <span className="rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-400">
                      {unreadCount} оқылмаған
                    </span>
                  </div>

                  {faultyDrones.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <CheckCircle2
                        className="mx-auto mb-2 text-emerald-400"
                        size={25}
                      />
                      <p className="text-sm text-slate-300">
                        Белсенді ақаулар жоқ
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Барлық дрондар қалыпты жағдайда.
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-[360px] overflow-y-auto p-2">
                      {faultyDrones.map((drone) => {
                        const isRead = Boolean(drone.fault_read_at);

                        return (
                          <button
                            key={drone.id}
                            onClick={() => openDroneNotification(drone)}
                            disabled={readingDroneId === drone.id}
                            className={`flex w-full items-start gap-3 rounded-xl p-3 text-left transition hover:bg-white/[0.06] ${
                              isRead ? "opacity-60" : ""
                            }`}
                          >
                            <div className="mt-0.5 rounded-lg bg-orange-500/10 p-2 text-orange-400">
                              {drone.status === "Техникалық жұмыс жүргізілуде" ? (
                                <Wrench size={17} />
                              ) : (
                                <AlertTriangle size={17} />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-white">
                                  Дрон {drone.drone_number}
                                </p>
                                <span
                                  className={`shrink-0 text-[10px] font-medium ${
                                    isRead ? "text-slate-500" : "text-red-400"
                                  }`}
                                >
                                  {readingDroneId === drone.id
                                    ? "Ашылуда..."
                                    : isRead
                                      ? "Оқылды"
                                      : "Жаңа"}
                                </span>
                              </div>

                              <p className="mt-1 text-xs text-orange-300">
                                {drone.status}
                              </p>

                              {drone.unavailable_reason && (
                                <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                                  {drone.unavailable_reason}
                                </p>
                              )}

                              <p className="mt-2 text-[11px] text-cyan-400">
                                Дронды ашу
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-200">{adminName}</p>
              <p className="text-xs text-slate-500">Әкімші</p>
            </div>
          </div>
        </header>

        <div className="border-b border-white/[0.08] bg-[#0c1423] px-4 py-3 lg:hidden">
          <nav className="flex gap-2 overflow-x-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
                    active
                      ? "bg-blue-600 text-white"
                      : "bg-white/[0.04] text-slate-400 hover:text-white"
                  }`}
                >
                  <Icon size={15} />
                  {item.title}
                </Link>
              );
            })}
          </nav>
        </div>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-[1600px] min-w-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
