
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export default function CreateModeratorPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+7");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleCreateModerator(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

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

    if (password.length < 8) {
      setError("Құпиясөз кемінде 8 таңбадан тұруы керек.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Құпиясөздер бір-біріне сәйкес келмейді.");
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

      setSuccess("Жаңа модератор сәтті қосылды.");

      window.setTimeout(() => {
        router.push("/admin/moderators");
        router.refresh();
      }, 900);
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

  return (
    <div className="w-full min-w-0 space-y-7 text-white">
      <div className="w-full">
        <Link
          href="/admin/moderators"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft size={17} />
          Модераторлар тізіміне қайту
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
            <UserRound size={25} />
          </div>

          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm text-blue-400">
              <ShieldCheck size={15} />
              Әкімшілік басқару
            </p>

            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              Жаңа модератор қосу
            </h1>
          </div>
        </div>

        <p className="mt-3 text-sm leading-6 text-slate-400">
          Жаңа модераторға аккаунт ашып, оған жүйедегі модератор
          рөлін тағайындаңыз.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/[0.08] p-4 text-sm text-red-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.08] p-4 text-sm text-emerald-300">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <section className="w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101a2b]">
        <div className="border-b border-white/[0.08] px-5 py-5 sm:px-8">
          <h2 className="text-lg font-bold">Аккаунт ақпараты</h2>
          <p className="mt-1 text-sm text-slate-400">
            Модератордың жеке және жүйеге кіру деректері
          </p>
        </div>

        <form
          onSubmit={handleCreateModerator}
          className="w-full space-y-6 p-5 sm:p-8"
        >
          <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2">
            <div className="min-w-0">
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Аты-жөні
              </label>

              <div className="relative">
                <UserRound
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Мысалы: Асанов Асан"
                  autoComplete="name"
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#080d18] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                />
              </div>
            </div>

            <div className="min-w-0">
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Электрондық пошта
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="moderator@example.com"
                  autoComplete="email"
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#080d18] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                />
              </div>
            </div>

            <div className="min-w-0">
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Телефон нөмірі
              </label>

              <div className="relative">
                <Phone
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+77001234567"
                  pattern="^\+7[0-9]{10}$"
                  title="Телефон +7XXXXXXXXXX форматында болуы керек"
                  autoComplete="tel"
                  required
                  className="w-full rounded-xl border border-white/10 bg-[#080d18] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                />
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Формат: +7XXXXXXXXXX
              </p>
            </div>
          </div>

          <div className="border-t border-white/[0.07] pt-6">
            <div className="mb-5">
              <h3 className="text-base font-bold">Қауіпсіздік деректері</h3>
              <p className="mt-1 text-sm text-slate-400">
                Модератор жүйеге осы құпиясөз арқылы кіреді
              </p>
            </div>

            <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Құпиясөз
                </label>

                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Кемінде 8 таңба"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className="w-full rounded-xl border border-white/10 bg-[#080d18] py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-white"
                    aria-label={showPassword ? "Құпиясөзді жасыру" : "Құпиясөзді көрсету"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="min-w-0">
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Құпиясөзді растау
                </label>

                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Құпиясөзді қайталаңыз"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className="w-full rounded-xl border border-white/10 bg-[#080d18] py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-white"
                    aria-label={showConfirmPassword ? "Құпиясөзді жасыру" : "Құпиясөзді көрсету"}
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-blue-500/15 bg-blue-500/[0.05] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-300">
              <ShieldCheck size={17} />
              Тағайындалатын рөл: MODERATOR
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-400">
              Аккаунт жасалғаннан кейін оған автоматты түрде
              модератор рөлі беріледі.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-white/[0.07] pt-6 sm:flex-row sm:justify-end">
            <Link
              href="/admin/moderators"
              className="flex items-center justify-center rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/[0.05]"
            >
              Болдырмау
            </Link>

            <button
              type="submit"
              disabled={submitting || Boolean(success)}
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
    </div>
  );
}
