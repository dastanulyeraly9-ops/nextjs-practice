
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Plane,
  Package,
  LogOut,
  ShieldCheck,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ModeratorShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [moderatorName, setModeratorName] = useState("Модератор");
  const [checking, setChecking] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [supabase] = useState(() => createClient());

  useEffect(() => {
    let active = true;

    const checkUser = async () => {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role, full_name")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (error || profile?.role !== "MODERATOR") {
        router.replace("/login");
        return;
      }

      if (active) {
        setModeratorName(profile.full_name || "Модератор");
        setChecking(false);
      }
    };

    checkUser();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  const handleLogout = async () => {
    setLoggingOut(true);
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090d16] text-slate-400">
        <RefreshCw className="mr-3 animate-spin" size={20} />
        Модератор аккаунты тексерілуде...
      </div>
    );
  }

  const menu = [
    {
      title: "Тапсырыстар",
      href: "/moderator/orders",
      icon: Package,
    },
    {
      title: "Дрондар",
      href: "/moderator/drones",
      icon: Plane,
    },
    {
      title: "Менің профилім",
      href: "/moderator/profile",
      icon: UserRound,
    },
  ];

  const pageTitle =
  pathname === "/moderator/drones"
    ? "Дрондарды басқару"
    : pathname === "/moderator/profile/password"
      ? "Құпия сөзді өзгерту"
      : pathname === "/moderator/profile"
        ? "Менің профилім"
        : "Тапсырыстар";

  return (
    <div className="min-h-screen bg-[#090d16] text-white">
      <aside className="fixed left-0 top-0 z-30 hidden h-screen w-64 border-r border-white/[0.07] bg-[#0d1320] p-6 lg:flex lg:flex-col">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600">
            <Plane size={23} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wide">Q'Fly</h1>
            <p className="text-xs text-slate-500">Moderator Panel</p>
          </div>
        </div>

        <div className="mt-12">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[2px] text-slate-500">
            Басқару
          </p>

          <nav className="space-y-2">
            {menu.map((item) => {
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                    active
                      ? "border-blue-500/20 bg-blue-500/10 text-blue-400"
                      : "border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  <item.icon size={18} />
                  {item.title}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto border-t border-white/[0.07] pt-5">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/15 text-blue-400">
              <ShieldCheck size={20} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {moderatorName}
              </p>
              <p className="text-xs text-slate-500">Модератор</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
          >
            <LogOut size={18} />
            {loggingOut ? "Шығуда..." : "Жүйеден шығу"}
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[0.07] bg-[#090d16]/90 px-5 py-5 backdrop-blur-xl md:px-8">
          <div>
            <p className="text-xs text-slate-500">
              Q'Fly / Модератор
            </p>
            <h2 className="mt-1 text-xl font-bold md:text-2xl">
              {pageTitle}
            </h2>
          </div>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-xl border border-white/10 p-2.5 text-slate-400 hover:bg-red-500/10 hover:text-red-400 lg:hidden"
            title="Жүйеден шығу"
          >
            <LogOut size={18} />
          </button>
        </header>

        {children}
      </div>
    </div>
  );
}
