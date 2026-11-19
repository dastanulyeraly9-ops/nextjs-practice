
"use client";

import { useEffect, useState, type ReactNode } from "react";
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
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const menuItems = [
  { title: "Басты бет", href: "/admin", icon: LayoutDashboard },
  { title: "Пайдаланушылар", href: "/admin/users", icon: Users },
  { title: "Тапсырыстар", href: "/admin/orders", icon: ShoppingBag },
  { title: "Дрондар", href: "/admin/drones", icon: Plane },
  { title: "Модераторлар", href: "/admin/moderators", icon: UserCog },
  { title: "Аналитика", href: "/admin/analytics", icon: ChartNoAxesCombined },
  { title: "Баптаулар", href: "/admin/settings", icon: Settings },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  const [adminName, setAdminName] = useState("Әкімші");
  const [checking, setChecking] = useState(true);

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

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d18] text-white">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-cyan-400" size={36} />
          <p className="mt-4 text-sm text-slate-400">
            Әкімші аккаунты тексерілуде...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-[#080d18] text-white">
      <aside className="hidden w-[260px] shrink-0 flex-col border-r border-white/10 bg-[#0c1423] p-5 lg:flex">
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

        <nav className="flex flex-col gap-2">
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
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-950/40"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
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

        <div className="mt-auto rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="text-blue-400" size={20} />
            <span className="text-sm font-semibold">Әкімші аккаунты</span>
          </div>
          <p className="truncate text-sm text-slate-300">{adminName}</p>
          <p className="mt-1 text-xs text-slate-500">ADMIN</p>

          <button
            onClick={handleLogout}
            className="mt-4 flex w-full items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={16} />
            Жүйеден шығу
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-[76px] flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#0c1423] px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/15 text-blue-400 lg:hidden">
              <Plane size={21} />
            </div>
            <div>
              <h2 className="text-xl font-bold sm:text-2xl">
                Басқару панелі
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Q&apos;Fly жүйесін басқару
              </p>
            </div>
          </div>

          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-slate-200">{adminName}</p>
            <p className="text-xs text-slate-500">Әкімші</p>
          </div>
        </header>

        <div className="border-b border-white/10 bg-[#0c1423] px-4 py-3 lg:hidden">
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
                  className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs ${
                    active
                      ? "bg-blue-600 text-white"
                      : "bg-white/5 text-slate-400"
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
