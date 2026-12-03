
"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Home,
  History,
  UserRound,
  Plane,
  LogOut,
  Loader2,
  ArrowLeft,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  Save,
  CheckCircle2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ChangePasswordPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function checkUser() {
      const supabase = createClient();

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.replace("/login");
          return;
        }

        if (mounted) {
          setEmail(user.email ?? "");
        }
      } catch (err) {
        console.error("Аккаунтты тексеру қатесі:", err);
        if (mounted) setError("Аккаунтты жүктеу кезінде қате пайда болды.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    checkUser();

    return () => {
      mounted = false;
    };
  }, [router]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Барлық өрістерді толтырыңыз.");
      return;
    }

    if (newPassword.length < 6) {
      setError("Жаңа құпиясөз кемінде 6 таңбадан тұруы керек.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Жаңа құпиясөздер бір-біріне сәйкес келмейді.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("Жаңа құпиясөз қазіргі құпиясөзден өзгеше болуы керек.");
      return;
    }

    setSaving(true);

    const supabase = createClient();

    try {
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      });

      if (loginError) {
        setError("Қазіргі құпиясөз дұрыс емес.");
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) throw updateError;

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage("Құпиясөз сәтті өзгертілді.");
    } catch (err) {
      console.error("Құпиясөзді өзгерту қатесі:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Құпиясөзді өзгерту кезінде қате пайда болды."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080f1c]">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  function PasswordInput({
    label,
    value,
    onChange,
    visible,
    onToggle,
    placeholder,
  }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    visible: boolean;
    onToggle: () => void;
    placeholder: string;
  }) {
    return (
      <div>
        <label className="mb-2 block text-sm font-medium text-slate-300">
          {label}
        </label>

        <div className="relative">
          <LockKeyhole
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
          />

          <input
            type={visible ? "text" : "password"}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            required
            minLength={6}
            placeholder={placeholder}
            className="w-full rounded-xl border border-white/10 bg-[#111e30] py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400/50"
          />

          <button
            type="button"
            onClick={onToggle}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 transition hover:text-cyan-300"
            aria-label={visible ? "Құпиясөзді жасыру" : "Құпиясөзді көрсету"}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080f1c] text-white">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-[260px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0b1423] p-6 md:flex">
          <Link href="/" className="mb-12 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
              <Plane size={23} />
            </div>
            <div>
              <p className="text-xl font-bold">Q&apos;FLY</p>
              <p className="text-xs text-slate-500">Жеке кабинет</p>
            </div>
          </Link>

          <nav className="space-y-2">
            <Link
              href="/profile"
              className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-slate-400 transition hover:bg-white/[0.05] hover:text-white"
            >
              <Home size={19} />
              Басты бет
            </Link>

            <Link
              href="/orders"
              className="flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm text-slate-400 transition hover:bg-white/[0.05] hover:text-white"
            >
              <History size={19} />
              Тапсырыстар тарихы
            </Link>
          </nav>

          <button
            onClick={handleLogout}
            className="mt-auto flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={18} />
            Жүйеден шығу
          </button>
        </aside>

        <main className="min-w-0 flex-1 px-5 py-6 pb-24 sm:px-8 lg:px-10 lg:py-9">
          <header className="mb-8">
            <Link
              href="/profile/settings"
              className="mb-5 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-300"
            >
              <ArrowLeft size={17} />
              Профильге қайту
            </Link>

            <p className="mb-2 text-sm text-slate-500">
              Q&apos;Fly / Жеке кабинет / Профиль / Қауіпсіздік
            </p>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Құпиясөзді өзгерту
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Аккаунтыңыздың құпиясөзін жаңартыңыз
            </p>
          </header>

          <section className="w-full rounded-2xl border border-white/[0.08] bg-[#0d1929] p-5 sm:p-7 lg:p-9">
            <div className="mb-7 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
                <ShieldCheck size={23} />
              </div>
              <div>
                <h2 className="font-semibold">Қауіпсіздік параметрлері</h2>
                <p className="text-sm text-slate-500">
                  Құпиясөзді жаңарту
                </p>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Аккаунт
                </label>
                <div className="rounded-xl border border-white/10 bg-[#111e30] px-4 py-3.5 text-sm text-slate-400">
                  {email}
                </div>
              </div>

              <PasswordInput
                label="Қазіргі құпиясөз"
                value={currentPassword}
                onChange={setCurrentPassword}
                visible={showCurrent}
                onToggle={() => setShowCurrent(!showCurrent)}
                placeholder="Қазіргі құпиясөзді енгізіңіз"
              />

              <div className="border-t border-white/[0.07] pt-5">
                <PasswordInput
                  label="Жаңа құпиясөз"
                  value={newPassword}
                  onChange={setNewPassword}
                  visible={showNew}
                  onToggle={() => setShowNew(!showNew)}
                  placeholder="Жаңа құпиясөзді енгізіңіз"
                />
                <p className="mt-2 text-xs text-slate-500">
                  Кемінде 6 таңба болуы керек.
                </p>
              </div>

              <PasswordInput
                label="Жаңа құпиясөзді қайталаңыз"
                value={confirmPassword}
                onChange={setConfirmPassword}
                visible={showConfirm}
                onToggle={() => setShowConfirm(!showConfirm)}
                placeholder="Жаңа құпиясөзді қайта енгізіңіз"
              />

              {message && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
                  <CheckCircle2 size={18} />
                  {message}
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                  {error}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-3 border-t border-white/[0.07] pt-5">
                <Link
                  href="/profile/settings"
                  className="rounded-xl border border-white/10 px-5 py-3.5 text-sm font-medium text-slate-300 transition hover:bg-white/[0.05]"
                >
                  Болдырмау
                </Link>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-6 py-3.5 text-sm font-bold text-[#071321] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Save size={18} />
                  )}
                  Құпиясөзді сақтау
                </button>
              </div>
            </form>
          </section>
        </main>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-50 flex border-t border-white/[0.08] bg-[#0b1423]/95 px-5 py-3 backdrop-blur-xl md:hidden">
        <Link
          href="/profile"
          className="flex flex-1 flex-col items-center gap-1 text-slate-400"
        >
          <Home size={21} />
          <span className="text-[11px] font-medium">Басты бет</span>
        </Link>

        <Link
          href="/orders"
          className="flex flex-1 flex-col items-center gap-1 text-slate-400"
        >
          <History size={21} />
          <span className="text-[11px] font-medium">Тапсырыстар тарихы</span>
        </Link>

        <Link
          href="/profile/settings"
          className="flex flex-1 flex-col items-center gap-1 text-slate-400"
        >
          <UserRound size={21} />
          <span className="text-[11px] font-medium">Профиль</span>
        </Link>
      </nav>
    </div>
  );
}
