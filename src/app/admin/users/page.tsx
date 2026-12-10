
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Users,
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  AlertCircle,
  Ban,
  Unlock,
  ShieldCheck,
  Filter,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type UserProfile = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: string;
  created_at: string;
  account_status: string;
};

type RoleFilter = "ALL" | "USER" | "MODERATOR" | "ADMIN";

export default function AdminUsersPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      setCurrentUserId(user.id);

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, account_status")
        .eq("id", user.id)
        .single();

      if (
        profileError ||
        profile?.role !== "ADMIN" ||
        profile?.account_status === "BLOCKED"
      ) {
        router.replace("/login");
        return;
      }

      const { data, error: usersError } = await supabase
        .from("profiles")
        .select(
          "id, full_name, email, phone, role, created_at, account_status"
        )
        .order("created_at", { ascending: false });

      if (usersError) throw usersError;

      setUsers((data || []) as UserProfile[]);
    } catch (err) {
      console.error("Users loading error:", err);
      setError("Пайдаланушыларды жүктеу мүмкін болмады.");
    } finally {
      setLoading(false);
    }
  }, [router, supabase]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleAccountAction = async (
    user: UserProfile,
    action: "block" | "unblock"
  ) => {
    const isBlocking = action === "block";

    const confirmed = window.confirm(
      isBlocking
        ? `${user.full_name || user.email || "Бұл аккаунт"} бұғатталсын ба?`
        : `${user.full_name || user.email || "Бұл аккаунт"} бұғаттан шығарылсын ба?`
    );

    if (!confirmed) return;

    setActionLoading(user.id);
    setError("");

    try {
      const response = await fetch(`/api/admin/users/${user.id}/ban`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Әрекетті орындау мүмкін болмады.");
      }

      await loadUsers();
    } catch (err) {
      console.error("Account action error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Аккаунт күйін өзгерту мүмкін болмады."
      );
    } finally {
      setActionLoading("");
    }
  };

  const filteredUsers = users.filter((user) => {
    const value = search.toLowerCase().trim();

    const matchesSearch =
      (user.full_name || "").toLowerCase().includes(value) ||
      (user.email || "").toLowerCase().includes(value) ||
      (user.phone || "").toLowerCase().includes(value) ||
      user.role.toLowerCase().includes(value) ||
      user.id.toLowerCase().includes(value);

    const matchesRole =
      roleFilter === "ALL" || user.role === roleFilter;

    return matchesSearch && matchesRole;
  });

  const formatDate = (date: string) => {
    if (!date) return "Көрсетілмеген";

    return new Date(date).toLocaleDateString("kk-KZ", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getRoleName = (role: string) => {
    switch (role) {
      case "ADMIN":
        return "Әкімші";
      case "MODERATOR":
        return "Модератор";
      case "USER":
        return "Пайдаланушы";
      default:
        return role;
    }
  };

  const getRoleStyle = (role: string) => {
    switch (role) {
      case "ADMIN":
        return "border-violet-500/20 bg-violet-500/10 text-violet-400";
      case "MODERATOR":
        return "border-amber-500/20 bg-amber-500/10 text-amber-400";
      default:
        return "border-blue-500/20 bg-blue-500/10 text-blue-400";
    }
  };

  return (
    <div className="min-w-0 space-y-6 pb-10 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Пайдаланушылар</h1>
          <p className="mt-1 text-sm text-slate-400">
            Q&apos;Fly жүйесіндегі барлық аккаунттарды басқару
          </p>
        </div>

        <button
          onClick={loadUsers}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/10 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Жаңарту
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={19} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#111b2c] p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-400">Барлық аккаунт</p>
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

      <div className="rounded-2xl border border-white/10 bg-[#111b2c] p-4">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Аты-жөні, email, телефон немесе рөл арқылы іздеу..."
              className="w-full rounded-xl border border-white/10 bg-[#0b1422] py-3 pl-12 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-blue-500"
            />
          </div>

          <div className="relative w-full lg:w-64">
            <Filter
              size={17}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <select
              value={roleFilter}
              onChange={(e) =>
                setRoleFilter(e.target.value as RoleFilter)
              }
              className="w-full appearance-none rounded-xl border border-white/10 bg-[#0b1422] py-3 pl-11 pr-4 text-sm text-white outline-none transition focus:border-blue-500"
            >
              <option value="ALL">Барлық рөлдер</option>
              <option value="USER">Пайдаланушы</option>
              <option value="MODERATOR">Модератор</option>
              <option value="ADMIN">Админ</option>
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111b2c]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
          <div>
            <h2 className="font-bold">Барлық аккаунттар тізімі</h2>
            <p className="mt-1 text-xs text-slate-500">
              USER, MODERATOR және ADMIN рөлдері көрсетіледі
            </p>
          </div>

          <span className="rounded-lg bg-blue-500/10 px-3 py-1.5 text-xs text-blue-400">
            {filteredUsers.length} аккаунт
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
              Аккаунттар табылмады
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Іздеу сөзін немесе рөл фильтрін өзгертіп көріңіз.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left">
              <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Пайдаланушы</th>
                  <th className="px-5 py-4 font-medium">Email</th>
                  <th className="px-5 py-4 font-medium">Телефон</th>
                  <th className="px-5 py-4 font-medium">Тіркелген күні</th>
                  <th className="px-5 py-4 font-medium">Рөлі</th>
                  <th className="px-5 py-4 font-medium">Күйі</th>
                  <th className="px-5 py-4 font-medium">Әрекет</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-white/5">
                {filteredUsers.map((user) => {
                  const isMe = user.id === currentUserId;
                  const isBlocked = user.account_status === "BLOCKED";
                  const isProcessing = actionLoading === user.id;

                  return (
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
                            {isMe && (
                              <span className="mt-1 inline-block rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-400">
                                Бұл сіз!
                              </span>
                            )}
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
                        <span
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${getRoleStyle(user.role)}`}
                        >
                          {getRoleName(user.role)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {isBlocked ? (
                          <span className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400">
                            Бұғатталған
                          </span>
                        ) : (
                          <span className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400">
                            Белсенді
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        {isMe ? (
                          <span className="flex items-center gap-2 text-xs text-slate-500">
                            <ShieldCheck size={16} />
                            Өз аккаунтыңыз
                          </span>
                        ) : (
                          <button
                            onClick={() =>
                              handleAccountAction(
                                user,
                                isBlocked ? "unblock" : "block"
                              )
                            }
                            disabled={isProcessing}
                            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                              isBlocked
                                ? "border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                                : "border border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                            }`}
                          >
                            {isProcessing ? (
                              <RefreshCw size={15} className="animate-spin" />
                            ) : isBlocked ? (
                              <Unlock size={15} />
                            ) : (
                              <Ban size={15} />
                            )}
                            {isProcessing
                              ? "Күте тұрыңыз..."
                              : isBlocked
                                ? "Бұғаттан шығару"
                                : "Бұғаттау"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
