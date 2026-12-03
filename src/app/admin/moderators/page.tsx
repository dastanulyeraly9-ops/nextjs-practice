
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Plus,
  Search,
  UserMinus,
  Mail,
  Phone,
  UserRound,
  RefreshCw,
  Users,
  CalendarDays,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";

type Moderator = {
  id: string;
  full_name: string | null;
  email: string;
  phone: string | null;
  role: string;
  created_at: string;
};

export default function ModeratorsPage() {
  const [moderators, setModerators] = useState<Moderator[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadModerators = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/moderators", {
        method: "GET",
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Модераторларды жүктеу мүмкін болмады."
        );
      }

      const data = Array.isArray(result)
        ? result
        : result.moderators ?? [];

      setModerators(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Сервермен байланысу кезінде қате пайда болды."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadModerators();
  }, [loadModerators]);

  async function handleRemoveModerator(moderator: Moderator) {
    const confirmed = window.confirm(
      `${moderator.full_name || moderator.email} модераторлық рөлінен алынсын ба? Аккаунты сақталады.`
    );

    if (!confirmed) return;

    setDeletingId(moderator.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/admin/moderators", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: moderator.id,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Модератор рөлін өзгерту мүмкін болмады."
        );
      }

      setMessage("Модераторлық рөлі алынды. Аккаунт сақталды.");
      await loadModerators();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Сервермен байланысу кезінде қате пайда болды."
      );
    } finally {
      setDeletingId("");
    }
  }

  const filteredModerators = moderators.filter((moderator) => {
    const query = search.trim().toLowerCase();

    return (
      (moderator.full_name || "").toLowerCase().includes(query) ||
      moderator.email.toLowerCase().includes(query) ||
      (moderator.phone || "").toLowerCase().includes(query)
    );
  });

  const formatDate = (date: string) => {
    if (!date) return "Күні белгісіз";

    return new Date(date).toLocaleDateString("kk-KZ", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  return (
    <div className="w-full min-w-0 space-y-7 text-white">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-blue-400">
            <ShieldCheck size={16} />
            <span>Әкімшілік басқару</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Модераторлар
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Модератор аккаунттары мен олардың ақпараттары
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={loadModerators}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#101a2b] px-4 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/[0.08] disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Жаңарту
          </button>

          <Link
            href="/admin/moderators/create"
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            <Plus size={18} />
            Модератор қосу
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.08] p-4 text-sm text-red-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.08] p-4 text-sm text-emerald-300">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <section className="rounded-2xl border border-white/[0.08] bg-[#101a2b] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
              <Users size={22} />
            </div>

            <div>
              <p className="text-sm text-slate-400">
                Тіркелген модераторлар
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-white">
                {moderators.length}
              </p>
            </div>
          </div>

          <div className="relative w-full sm:max-w-md">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Аты-жөні, email немесе телефон..."
              className="w-full rounded-xl border border-white/10 bg-[#080d18] py-3.5 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
            />
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-white">
              Модераторлар тізімі
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Әр модератордың тіркелу және байланыс ақпараты
            </p>
          </div>

          <span className="w-fit rounded-lg border border-white/10 bg-[#101a2b] px-3 py-1.5 text-sm text-slate-300">
            {filteredModerators.length} модератор
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#101a2b]">
            <RefreshCw
              size={28}
              className="animate-spin text-blue-400"
            />
            <p className="mt-4 text-sm text-slate-400">
              Модераторлар жүктелуде...
            </p>
          </div>
        ) : filteredModerators.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#101a2b] px-5 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/[0.04] text-slate-500">
              <Users size={30} />
            </div>

            <h3 className="mt-5 text-lg font-semibold text-white">
              {search
                ? "Іздеу бойынша нәтиже табылмады"
                : "Модераторлар әзірге жоқ"}
            </h3>

            <p className="mt-2 max-w-md text-sm text-slate-500">
              {search
                ? "Іздеу сөзін өзгертіп көріңіз."
                : "Жаңа модератор қосу үшін жоғарыдағы батырманы пайдаланыңыз."}
            </p>

            {!search && (
              <Link
                href="/admin/moderators/create"
                className="mt-5 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                <Plus size={17} />
                Модератор қосу
              </Link>
            )}
          </div>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
            {filteredModerators.map((moderator) => (
              <article
                key={moderator.id}
                className="min-w-0 rounded-2xl border border-white/[0.08] bg-[#101a2b] p-5 transition hover:border-white/[0.16]"
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">
                      <UserRound size={27} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="break-words text-base font-bold text-white">
                        {moderator.full_name || "Аты-жөні көрсетілмеген"}
                      </h3>

                      <span className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-blue-500/20 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-400">
                        <ShieldCheck size={13} />
                        Модератор
                      </span>
                    </div>
                  </div>

                  <span className="w-fit shrink-0 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.07] px-2.5 py-1 text-xs font-medium text-emerald-400">
                    Белсенді
                  </span>
                </div>

                <div className="my-5 space-y-3 border-y border-white/[0.07] py-4">
                  <div className="flex min-w-0 items-center gap-3 text-sm text-slate-400">
                    <Mail size={17} className="shrink-0 text-slate-500" />
                    <span className="break-all">{moderator.email}</span>
                  </div>

                  <div className="flex items-center gap-3 text-sm text-slate-400">
                    <Phone size={17} className="shrink-0 text-slate-500" />
                    <span>
                      {moderator.phone || "Телефон көрсетілмеген"}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-sm text-slate-400">
                    <CalendarDays
                      size={17}
                      className="shrink-0 text-slate-500"
                    />
                    <span>
                      Тіркелген күні: {formatDate(moderator.created_at)}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleRemoveModerator(moderator)}
                  disabled={deletingId === moderator.id}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/[0.07] px-4 py-3 text-sm font-medium text-red-400 transition hover:bg-red-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingId === moderator.id ? (
                    <RefreshCw size={17} className="animate-spin" />
                  ) : (
                    <UserMinus size={17} />
                  )}

                  {deletingId === moderator.id
                    ? "Өзгертілуде..."
                    : "Модераторлықтан алу"}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
