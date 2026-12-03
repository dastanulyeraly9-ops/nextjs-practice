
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
  Save,
  ArrowLeft,
  Mail,
  Phone,
  CalendarDays,
  ShieldCheck,
  LockKeyhole,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ProfileSettingsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [userId, setUserId] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [originalEmail, setOriginalEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [createdAt, setCreatedAt] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      const supabase = createClient();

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
          .select("full_name, phone")
          .eq("id", user.id)
          .maybeSingle();

        if (profileError) throw profileError;

        if (!mounted) return;

        setUserId(user.id);
        setFullName(
          profile?.full_name ||
            user.user_metadata?.full_name ||
            ""
        );
        setEmail(user.email ?? "");
        setOriginalEmail(user.email ?? "");
        setPhone(profile?.phone ?? "");
        setCreatedAt(user.created_at ?? "");
        setEmailVerified(Boolean(user.email_confirmed_at));
      } catch (err) {
        console.error("Профильді жүктеу қатесі:", err);
        if (mounted) setError("Профильді жүктеу кезінде қате пайда болды.");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      mounted = false;
    };
  }, [router]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    const supabase = createClient();

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || user.id !== userId) {
        router.replace("/login");
        return;
      }

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
        })
        .eq("id", user.id);

      if (updateError) throw updateError;

      if (email.trim() !== originalEmail) {
        const { error: emailError } = await supabase.auth.updateUser({
          email: email.trim(),
        });

        if (emailError) throw emailError;

        setOriginalEmail(email.trim());
        setEmailVerified(false);
        setMessage(
          "Профиль сақталды. Жаңа email мекенжайын растау үшін поштаңызды тексеріңіз."
        );
      } else {
        setMessage("Профиль мәліметтері сәтті сақталды.");
      }
    } catch (err) {
      console.error("Профильді сақтау қатесі:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Сақтау кезінде қате пайда болды."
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

  function formatDate(value: string) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    return `${day}.${month}.${year}`;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080f1c]">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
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
              href="/profile"
              className="mb-5 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-300"
            >
              <ArrowLeft size={17} />
              Басты бетке оралу
            </Link>

            <p className="mb-2 text-sm text-slate-500">
              Q&apos;Fly / Жеке кабинет / Профиль
            </p>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Менің профилім
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Жеке мәліметтеріңізді басқарыңыз
            </p>
          </header>

          <div className="grid w-full gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <section className="min-w-0 w-full rounded-2xl border border-white/[0.08] bg-[#0d1929] p-5 sm:p-7 lg:p-8">
              <div className="mb-7 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
                  <UserRound size={23} />
                </div>
                <div>
                  <h2 className="font-semibold">Жеке мәліметтер</h2>
                  <p className="text-sm text-slate-500">
                    Профиль ақпараты
                  </p>
                </div>
              </div>

              <form onSubmit={handleSave} className="space-y-5">
                <div>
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
                      required
                      placeholder="Аты-жөніңізді енгізіңіз"
                      className="w-full rounded-xl border border-white/10 bg-[#111e30] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400/50"
                    />
                  </div>
                </div>

                <div>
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
                      required
                      placeholder="example@mail.com"
                      className="w-full rounded-xl border border-white/10 bg-[#111e30] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400/50"
                    />
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xs">
                    {emailVerified ? (
                      <span className="flex items-center gap-1.5 text-emerald-400">
                        <ShieldCheck size={15} />
                        Email расталған
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-amber-400">
                        <ShieldCheck size={15} />
                        Email расталмаған
                      </span>
                    )}
                  </div>
                </div>

                <div>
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
                      placeholder="+7 700 000 00 00"
                      className="w-full rounded-xl border border-white/10 bg-[#111e30] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400/50"
                    />
                  </div>
                </div>

                {message && (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
                    {message}
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                    {error}
                  </div>
                )}

                <div className="flex justify-end border-t border-white/[0.07] pt-5">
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
                    Өзгерістерді сақтау
                  </button>
                </div>
              </form>
            </section>

            <div className="min-w-0 space-y-5">
              <section className="rounded-2xl border border-white/[0.08] bg-[#0d1929] p-5 sm:p-6">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
                    <CalendarDays size={20} />
                  </div>
                  <h2 className="font-semibold">Аккаунт</h2>
                </div>

                <p className="mb-1 text-xs text-slate-500">
                  Тіркелген күні
                </p>
                <p className="text-sm font-medium text-white">
                  {formatDate(createdAt)}
                </p>
              </section>

              <section className="rounded-2xl border border-white/[0.08] bg-[#0d1929] p-5 sm:p-6">
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-300">
                    <LockKeyhole size={20} />
                  </div>
                  <h2 className="font-semibold">Қауіпсіздік</h2>
                </div>

                <p className="mb-4 text-sm leading-6 text-slate-400">
                  Аккаунтыңыздың қауіпсіздігі үшін құпиясөзді тұрақты түрде жаңартып отырыңыз.
                </p>

                <Link
                  href="/profile/settings/password"
                  className="block rounded-xl border border-white/10 px-4 py-3 text-center text-sm font-medium text-slate-300 transition hover:border-cyan-400/30 hover:text-cyan-300"
                >
                  Құпиясөзді өзгерту
                </Link>
              </section>
            </div>
          </div>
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
          className="flex flex-1 flex-col items-center gap-1 text-cyan-300"
        >
          <UserRound size={21} />
          <span className="text-[11px] font-medium">Профиль</span>
        </Link>
      </nav>
    </div>
  );
}
