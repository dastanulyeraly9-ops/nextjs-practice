
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Search,
  RefreshCw,
  Users,
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  ShieldCheck,
  AlertCircle,
  LayoutDashboard,
  ShoppingBag,
  Plane,
  UserCog,
  ChartNoAxesCombined,
  Settings,
  LogOut,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type UserProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  created_at: string;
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

export default function AdminUsersPage() {
  const router = useRouter();
  const supabase = createClient();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [adminName, setAdminName] = useState("Әкімші");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      if (profileError || profile?.role !== "ADMIN") {
        router.replace("/login");
        return;
      }

      setAdminName(profile.full_name || "Әкімші");

      const { data, error: usersError } = await supabase
        .from("profiles")
        .select("id, full_name, email, phone, role, created_at")
        .eq("role", "USER")
        .order("created_at", { ascending: false });

      if (usersError) throw usersError;

      setUsers((data || []) as UserProfile[]);
    } catch (err) {
      console.error(err);
      setError("Пайдаланушыларды жүктеу мүмкін болмады.");
    } finally {
      setLoading(false);
    }
  }, [router, supabase]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  };

  const filteredUsers = users.filter((user) => {
    const value = search.toLowerCase();

    return (
      (user.full_name || "").toLowerCase().includes(value) ||
      (user.email || "").toLowerCase().includes(value) ||
      (user.phone || "").toLowerCase().includes(value)
    );
  });

  const formatDate = (date: string) => {
    if (!date) return "Көрсетілмеген";

    return new Date(date).toLocaleDateString("kk-KZ", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <main className="min-h-screen bg-[#080d18] text-white">
      <div className="flex min-h-screen">
        <aside className="hidden w-[270px] shrink-0 border-r border-white/10 bg-[#0c1423] p-5 lg:flex lg:flex-col">
          <Link href="/admin" className="mb-10 flex items-center gap-3 px-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600">
              <Plane size={23} />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Q&apos;Fly</h1>
              <p className="text-xs text-slate-400">Әкімшілік панель</p>
            </div>
          </Link>

          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Негізгі мәзір
          </p>

          <nav className="flex flex-col gap-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = item.href === "/admin/users";

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                    active
                      ? "bg-blue-600 text-white"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={19} />
                  {item.title}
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

        <section className="min-w-0 flex-1">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#0c1423] px-5 py-5 sm:px-8">
            <div>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Link href="/admin" className="hover:text-blue-400">
                  Басқару панелі
                </Link>
                <span>/</span>
                <span className="text-blue-400">Пайдаланушылар</span>
              </div>
              <h2 className="mt-2 text-xl font-bold sm:text-2xl">
                Пайдаланушыларды басқару
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Q&apos;Fly жүйесінде тіркелген пайдаланушылар тізімі
              </p>
            </div>

            <button
              onClick={loadUsers}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Жаңарту
            </button>
          </header>

          <div className="border-b border-white/10 bg-[#0c1423] px-4 py-3 lg:hidden">
            <nav className="flex gap-2 overflow-x-auto">
              {menuItems.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs ${
                      item.href === "/admin/users"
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

          <div className="mx-auto max-w-[1500px] p-5 sm:p-8">
            {error && (
              <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                <AlertCircle size={19} />
                {error}
              </div>
            )}

            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#111b2c] p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-400">
                      Барлық пайдаланушы
                    </p>
                    <p className="mt-2 text-3xl font-bold">
                      {loading ? "..." : users.length}
                    </p>
                  </div>
                  <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
                    <Users size={25} />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#111b2c] p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-400">Іздеу нәтижесі</p>
                    <p className="mt-2 text-3xl font-bold">
                      {loading ? "..." : filteredUsers.length}
                    </p>
                  </div>
                  <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                    <Search size={25} />
                  </div>
                </div>
              </div>
            </div>

            <div className="mb-6 rounded-2xl border border-white/10 bg-[#111b2c] p-4">
              <div className="relative">
                <Search
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Аты-жөні, email немесе телефон арқылы іздеу..."
                  className="w-full rounded-xl border border-white/10 bg-[#0b1422] py-3 pl-12 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
                />
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111b2c]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
                <div>
                  <h3 className="font-bold">Пайдаланушылар тізімі</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Тек USER рөлі бар аккаунттар көрсетіледі
                  </p>
                </div>
                <span className="rounded-lg bg-blue-500/10 px-3 py-1.5 text-xs text-blue-400">
                  {filteredUsers.length} пайдаланушы
                </span>
              </div>

              {loading ? (
                <div className="flex items-center justify-center gap-3 p-12 text-sm text-slate-400">
                  <RefreshCw size={18} className="animate-spin" />
                  Мәліметтер жүктелуде...
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-12 text-center">
                  <UserRound
                    size={38}
                    className="mx-auto mb-3 text-slate-600"
                  />
                  <p className="font-medium text-slate-300">
                    Пайдаланушылар табылмады
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    Іздеу сөзін өзгертіп көріңіз.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left">
                    <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-4 font-medium">Пайдаланушы</th>
                        <th className="px-5 py-4 font-medium">Email</th>
                        <th className="px-5 py-4 font-medium">Телефон</th>
                        <th className="px-5 py-4 font-medium">Тіркелген күні</th>
                        <th className="px-5 py-4 font-medium">Рөлі</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredUsers.map((user) => (
                        <tr
                          key={user.id}
                          className="transition hover:bg-white/[0.025]"
                        >
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-400">
                                <UserRound size={19} />
                              </div>
                              <div>
                                <p className="font-medium text-slate-200">
                                  {user.full_name || "Аты көрсетілмеген"}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  ID: {user.id.slice(0, 8)}...
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-300">
                            <span className="flex items-center gap-2">
                              <Mail size={15} className="text-slate-500" />
                              {user.email || "Көрсетілмеген"}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-300">
                            <span className="flex items-center gap-2">
                              <Phone size={15} className="text-slate-500" />
                              {user.phone || "Көрсетілмеген"}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-400">
                            <span className="flex items-center gap-2">
                              <CalendarDays
                                size={15}
                                className="text-slate-500"
                              />
                              {formatDate(user.created_at)}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-400">
                              Пайдаланушы
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <footer className="mt-10 border-t border-white/10 pt-5 text-center text-xs text-slate-600">
              Q&apos;Fly Administration Panel
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
