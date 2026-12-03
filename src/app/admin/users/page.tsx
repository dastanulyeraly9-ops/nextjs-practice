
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
};

export default function AdminUsersPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profileError || profile?.role !== "ADMIN") {
        router.replace("/login");
        return;
      }

      const { data, error: usersError } = await supabase
        .from("profiles")
        .select("id, full_name, email, phone, role, created_at")
        .eq("role", "USER")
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

  const filteredUsers = users.filter((user) => {
    const value = search.toLowerCase().trim();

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
    <div className="min-w-0 space-y-6 pb-10 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Пайдаланушылар</h1>
          <p className="mt-1 text-sm text-slate-400">
            Q'Fly жүйесінде тіркелген пайдаланушылар тізімі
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

      <div className="rounded-2xl border border-white/10 bg-[#111b2c] p-4">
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
            <h2 className="font-bold">Пайдаланушылар тізімі</h2>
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
    </div>
  );
}
