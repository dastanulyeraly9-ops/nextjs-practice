
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  Plus,
  Search,
  UserMinus,
  Mail,
  Phone,
  UserRound,
  X,
  RefreshCw,
  Users,
  CalendarDays,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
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
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+7");
  const [password, setPassword] = useState("");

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
        throw new Error(result.error || "Модераторларды жүктеу мүмкін болмады.");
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

  const resetForm = () => {
    setFullName("");
    setEmail("");
    setPhone("+7");
    setPassword("");
    setShowPassword(false);
  };

  async function handleCreateModerator(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (!cleanName || !cleanEmail || !cleanPhone || !password) {
      setError("Барлық өрісті толтырыңыз.");
      return;
    }

    if (!/^\+7\d{10}$/.test(cleanPhone)) {
      setError("Телефон нөмірі +7XXXXXXXXXX форматында болуы керек.");
      return;
    }

    if (password.length < 6) {
      setError("Құпиясөз кемінде 6 таңбадан тұруы керек.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/admin/moderators", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Модераторды қосу мүмкін болмады.");
      }

      resetForm();
      setShowForm(false);
      setMessage("Жаңа модератор сәтті қосылды.");

      await loadModerators();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Сервермен байланысу кезінде қате пайда болды."
      );
    } finally {
      setSubmitting(false);
    }
  }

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
    const query = search.toLowerCase();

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
    <main className="min-h-screen bg-[#080b14] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Header */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-gray-300 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft size={20} />
            </Link>

            <div>
              <div className="mb-1 flex items-center gap-2 text-sm text-blue-400">
                <ShieldCheck size={16} />
                Әкімшілік панелі
              </div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Модераторлар
              </h1>
              <p className="mt-1 text-sm text-gray-400">
                Модератор аккаунттарын басқару
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={loadModerators}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={loading ? "animate-spin" : ""}
              />
              Жаңарту
            </button>

            <button
              onClick={() => {
                setShowForm(!showForm);
                setError("");
                setMessage("");
              }}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              {showForm ? <X size={18} /> : <Plus size={18} />}
              {showForm ? "Жабу" : "Модератор қосу"}
            </button>
          </div>
        </div>

        {/* Notifications */}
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

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-[#101522] p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Барлық модератор</p>
                <p className="mt-2 text-3xl font-bold tabular-nums">
                  {moderators.length}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                <Users size={24} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#101522] p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Іздеу нәтижесі</p>
                <p className="mt-2 text-3xl font-bold tabular-nums">
                  {filteredModerators.length}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                <Search size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Create Moderator Form */}
        {showForm && (
          <section className="rounded-2xl border border-blue-500/20 bg-[#101522] p-5 sm:p-7">
            <div className="mb-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                  <Plus size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-bold">
                    Жаңа модератор қосу
                  </h2>
                  <p className="text-sm text-gray-400">
                    Жаңа модератор аккаунтын тіркеңіз
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleCreateModerator} className="space-y-5">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Аты-жөні
                  </label>
                  <div className="relative">
                    <UserRound
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                    />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Мысалы: Асанов Асан"
                      required
                      className="w-full rounded-xl border border-white/10 bg-[#080d18] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Электрондық пошта
                  </label>
                  <div className="relative">
                    <Mail
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="moderator@example.com"
                      required
                      className="w-full rounded-xl border border-white/10 bg-[#080d18] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Телефон нөмірі
                  </label>
                  <div className="relative">
                    <Phone
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                    />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+77001234567"
                      pattern="^\+7[0-9]{10}$"
                      title="Телефон +7XXXXXXXXXX форматында болуы керек"
                      required
                      className="w-full rounded-xl border border-white/10 bg-[#080d18] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Құпиясөз
                  </label>
                  <div className="relative">
                    <Lock
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                    />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Кемінде 6 таңба"
                      minLength={6}
                      required
                      className="w-full rounded-xl border border-white/10 bg-[#080d18] py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-white/[0.07] pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/5"
                >
                  Болдырмау
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <RefreshCw size={17} className="animate-spin" />
                      Қосылуда...
                    </>
                  ) : (
                    <>
                      <Plus size={18} />
                      Модераторды тіркеу
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Search */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#101522] p-4 sm:p-5">
          <div className="relative">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Аты-жөні, email немесе телефон бойынша іздеу..."
              className="w-full rounded-xl border border-white/10 bg-[#080d18] py-3.5 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-gray-600 focus:border-blue-500"
            />
          </div>
        </section>

        {/* Moderator List */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Модераторлар тізімі</h2>
              <p className="mt-1 text-sm text-gray-500">
                Тіркелген модератор аккаунттары
              </p>
            </div>
            <span className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-sm text-gray-300">
              {filteredModerators.length} аккаунт
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#101522]">
              <RefreshCw size={28} className="animate-spin text-blue-400" />
              <p className="mt-4 text-sm text-gray-400">
                Модераторлар жүктелуде...
              </p>
            </div>
          ) : filteredModerators.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#101522] px-5 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/[0.04] text-gray-500">
                <Users size={30} />
              </div>
              <h3 className="mt-5 text-lg font-semibold">
                {search
                  ? "Іздеу бойынша нәтиже табылмады"
                  : "Модераторлар әзірге жоқ"}
              </h3>
              <p className="mt-2 max-w-md text-sm text-gray-500">
                {search
                  ? "Іздеу сөзін өзгертіп көріңіз."
                  : "Жаңа модератор қосу батырмасы арқылы алғашқы модераторды тіркеуге болады."}
              </p>
              {!search && (
                <button
                  onClick={() => setShowForm(true)}
                  className="mt-5 flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
                >
                  <Plus size={17} />
                  Модератор қосу
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {filteredModerators.map((moderator) => (
                <article
                  key={moderator.id}
                  className="rounded-2xl border border-white/[0.08] bg-[#101522] p-5 transition hover:border-white/[0.15]"
                >
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">
                        <UserRound size={27} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-white">
                          {moderator.full_name || "Аты-жөні көрсетілмеген"}
                        </h3>
                        <span className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-blue-500/20 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-400">
                          <ShieldCheck size={13} />
                          Модератор
                        </span>
                      </div>
                    </div>

                    <span className="w-fit rounded-lg border border-emerald-500/20 bg-emerald-500/[0.07] px-2.5 py-1 text-xs font-medium text-emerald-400">
                      Белсенді
                    </span>
                  </div>

                  <div className="my-5 space-y-3 border-y border-white/[0.07] py-4">
                    <div className="flex items-center gap-3 text-sm text-gray-400">
                      <Mail size={17} className="shrink-0 text-gray-500" />
                      <span className="break-all">{moderator.email}</span>
                    </div>

                    <div className="flex items-center gap-3 text-sm text-gray-400">
                      <Phone size={17} className="shrink-0 text-gray-500" />
                      <span>{moderator.phone || "Телефон көрсетілмеген"}</span>
                    </div>

                    <div className="flex items-center gap-3 text-sm text-gray-400">
                      <CalendarDays
                        size={17}
                        className="shrink-0 text-gray-500"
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
    </main>
  );
}
