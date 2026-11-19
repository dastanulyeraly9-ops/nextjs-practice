
"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plane, UserRound, Mail, Phone, ShieldCheck, Package,
  LogOut, ArrowLeft, CalendarDays, CheckCircle2,
  Lock, Save, Eye, EyeOff
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: "USER" | "MODERATOR" | "ADMIN";
  created_at: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Профильді Supabase базасынан жүктеу
  useEffect(() => {
    let active = true;

    async function getProfile() {
      try {
        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError || !authData.user) {
          router.replace("/login");
          return;
        }

        const currentUser = authData.user;

        const { data: profileData, error: profileFetchError } =
          await supabase
            .from("profiles")
            .select("*")
            .eq("id", currentUser.id)
            .maybeSingle();

        if (!active) return;

        if (profileFetchError) {
          console.error("Profile loading error:", profileFetchError);
          setProfileError("Профильді базадан жүктеу мүмкін болмады.");
        }

        setUser(currentUser);
        setProfile(profileData);

        setFullName(
          profileData?.full_name ||
          currentUser.user_metadata?.full_name ||
          ""
        );

        setPhone(
          profileData?.phone ||
          currentUser.user_metadata?.phone_number ||
          currentUser.user_metadata?.phone ||
          ""
        );
      } catch (error) {
        console.error(error);
        if (active) {
          setProfileError("Қате пайда болды. Қайта көріңіз.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    getProfile();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  // Аты-жөні мен телефонды profiles кестесіне сақтау
  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setProfileMessage("");
    setProfileError("");

    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) {
      setProfileError("Аты-жөніңізді енгізіңіз.");
      setSaving(false);
      return;
    }

    if (!/^\+7\d{10}$/.test(cleanPhone)) {
      setProfileError(
        "Телефон нөмірін +7XXXXXXXXXX форматында енгізіңіз."
      );
      setSaving(false);
      return;
    }

    if (!user) {
      setProfileError("Қолданушы анықталмады. Қайта кіріңіз.");
      setSaving(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({
          full_name: cleanName,
          phone: cleanPhone,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id)
        .select()
        .single();

      if (error) {
        console.error("Profile save error:", error);
        setProfileError(error.message);
        setSaving(false);
        return;
      }

      setProfile(data);
      setFullName(data.full_name || "");
      setPhone(data.phone || "");
      setProfileMessage("Жеке ақпарат базаға сәтті сақталды.");
    } catch (error) {
      console.error(error);
      setProfileError("Сақтау кезінде қате пайда болды.");
    }

    setSaving(false);
  }

  // Құпиясөзді ауыстыру
  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (newPassword.length < 8) {
      setPasswordError("Құпиясөз кемінде 8 таңбадан тұруы керек.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Құпиясөздер бір-біріне сәйкес келмейді.");
      return;
    }

    setChangingPassword(true);

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    setChangingPassword(false);

    if (error) {
      setPasswordError(error.message);
      return;
    }

    setPasswordMessage("Құпиясөз сәтті ауыстырылды.");
    setNewPassword("");
    setConfirmPassword("");
  }

  // Аккаунттан шығу
  async function handleLogout() {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setLoggingOut(false);
      setProfileError(error.message);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080D18] text-gray-400">
        Жүктелуде...
      </main>
    );
  }

  if (!user) return null;

  const email = user.email || "Email көрсетілмеген";
  const verified = Boolean(user.email_confirmed_at);

  const role = profile?.role || "USER";

  const roleNames: Record<string, string> = {
    USER: "Пайдаланушы",
    MODERATOR: "Модератор",
    ADMIN: "Администратор",
  };

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <main className="min-h-screen bg-[#080D18] text-white">
      <header className="border-b border-white/[0.07] bg-[#0C1421]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10">
              <Plane size={22} className="text-cyan-400" />
            </div>
            <span className="text-2xl font-bold">
              Q<span className="text-cyan-400">'</span>Fly
            </span>
          </Link>

          <Link
            href="/"
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white"
          >
            <ArrowLeft size={16} />
            Басты бет
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8 lg:py-14">
        <div className="mb-10">
          <p className="mb-2 text-sm font-medium text-cyan-400">
            ЖЕКЕ КАБИНЕТ
          </p>
          <h1 className="text-3xl font-bold md:text-4xl">
            Менің профилім
          </h1>
          <p className="mt-3 text-sm text-gray-400">
            Жеке ақпаратыңызды және аккаунтыңызды басқарыңыз.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          <aside className="h-fit rounded-2xl border border-white/[0.08] bg-[#0C1421] p-6">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-cyan-400/20 bg-cyan-400/10 text-3xl font-bold text-cyan-400">
                {initials || "QF"}
              </div>

              <h2 className="mt-5 text-xl font-semibold">
                {fullName || "Q'Fly пайдаланушысы"}
              </h2>

              <p className="mt-2 break-all text-sm text-gray-400">
                {email}
              </p>

              <div className="mt-5 flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-4 py-2 text-xs text-cyan-300">
                <UserRound size={14} />
                {roleNames[role] || role}
              </div>
            </div>

            <div className="my-7 border-t border-white/[0.08]" />

            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-400 hover:bg-white/[0.04] hover:text-white"
            >
              <Plane size={18} />
              Басты бет
            </Link>

            <Link
              href="/orders"
              className="mt-2 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-400 hover:bg-white/[0.04] hover:text-white"
            >
              <Package size={18} />
              Менің тапсырыстарым
            </Link>

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/[0.07] px-4 py-3.5 text-sm font-medium text-red-400 hover:bg-red-500/15 disabled:opacity-50"
            >
              <LogOut size={17} />
              {loggingOut ? "Шығуда..." : "Аккаунттан шығу"}
            </button>
          </aside>

          <section className="space-y-6">
            <div className="relative overflow-hidden rounded-2xl border border-cyan-400/15 bg-gradient-to-br from-[#102638] via-[#0D1B2C] to-[#0C1421] p-7 md:p-9">
              <div className="relative z-10 max-w-lg">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1.5 text-xs text-cyan-300">
                  <CheckCircle2 size={14} />
                  Жеке кабинет
                </div>

                <h2 className="text-2xl font-bold md:text-3xl">
                  Қош келдіңіз, {fullName.split(" ")[0] || "пайдаланушы"}!
                </h2>

                <p className="mt-3 text-sm leading-6 text-gray-400">
                  Q'Fly арқылы жеткізу өтінімдеріңізді және жеке деректеріңізді басқарыңыз.
                </p>
              </div>

              <Plane
                size={150}
                strokeWidth={0.7}
                className="absolute -right-5 -bottom-8 rotate-[-15deg] text-cyan-400/[0.08]"
              />
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#0C1421] p-6 md:p-8">
              <div className="mb-7">
                <h2 className="text-lg font-semibold">Жеке ақпарат</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Профиль деректеріңізді өзгертіп, сақтай аласыз.
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Аты-жөні
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080D18] px-4">
                    <UserRound size={18} className="text-gray-500" />
                    <input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="w-full bg-transparent py-3.5 text-sm outline-none"
                      placeholder="Аты-жөніңіз"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Телефон нөмірі
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080D18] px-4">
                    <Phone size={18} className="text-gray-500" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+77001234567"
                      pattern="^\+7[0-9]{10}$"
                      title="Нөмір +7XXXXXXXXXX форматында болуы керек"
                      required
                      className="w-full bg-transparent py-3.5 text-sm outline-none"
                    />
                  </div>

                  <p className="mt-2 text-xs text-gray-500">
                    Формат: +77001234567
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Электрондық пошта
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080D18] px-4">
                    <Mail size={18} className="text-gray-500" />
                    <input
                      value={email}
                      readOnly
                      className="w-full bg-transparent py-3.5 text-sm text-gray-500 outline-none"
                    />
                  </div>
                </div>

                {profileError && (
                  <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
                    {profileError}
                  </p>
                )}

                {profileMessage && (
                  <p className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-400">
                    {profileMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 py-3.5 text-sm font-semibold text-[#080D18] hover:bg-cyan-300 disabled:opacity-50"
                >
                  <Save size={17} />
                  {saving ? "Сақталуда..." : "Өзгерістерді сақтау"}
                </button>
              </form>

              <div className="mt-8 grid gap-4 border-t border-white/[0.08] pt-6 md:grid-cols-2">
                <div className="rounded-xl border border-white/[0.06] bg-[#080D18] p-5">
                  <div className="mb-3 flex items-center gap-2 text-xs text-gray-500">
                    <CalendarDays size={15} />
                    ТІРКЕЛГЕН КҮНІ
                  </div>
                  <p className="text-sm font-medium">
                    {new Date(user.created_at).toLocaleDateString("kk-KZ")}
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-[#080D18] p-5">
                  <div className="mb-3 flex items-center gap-2 text-xs text-gray-500">
                    <ShieldCheck size={15} />
                    EMAIL МӘРТЕБЕСІ
                  </div>

                  <p
                    className={`flex items-center gap-2 text-sm font-medium ${
                      verified ? "text-emerald-400" : "text-amber-400"
                    }`}
                  >
                    <CheckCircle2 size={16} />
                    {verified ? "Расталған" : "Расталмаған"}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#0C1421] p-6 md:p-8">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10">
                  <Lock size={21} className="text-cyan-400" />
                </div>

                <div>
                  <h2 className="text-lg font-semibold">
                    Құпиясөзді ауыстыру
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Аккаунтыңызға жаңа құпиясөз орнатыңыз.
                  </p>
                </div>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Жаңа құпиясөз
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080D18] px-4">
                    <Lock size={18} className="text-gray-500" />

                    <input
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      minLength={8}
                      required
                      placeholder="Кемінде 8 таңба"
                      className="w-full bg-transparent py-3.5 text-sm outline-none"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-gray-500 hover:text-white"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Жаңа құпиясөзді қайталаңыз
                  </label>

                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080D18] px-4">
                    <Lock size={18} className="text-gray-500" />

                    <input
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      minLength={8}
                      required
                      placeholder="Құпиясөзді қайта енгізіңіз"
                      className="w-full bg-transparent py-3.5 text-sm outline-none"
                    />
                  </div>
                </div>

                {passwordError && (
                  <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
                    {passwordError}
                  </p>
                )}

                {passwordMessage && (
                  <p className="rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-400">
                    {passwordMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={changingPassword}
                  className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-6 py-3.5 text-sm font-semibold text-cyan-300 hover:bg-cyan-400/20 disabled:opacity-50"
                >
                  <Lock size={16} />
                  {changingPassword ? "Ауыстырылуда..." : "Құпиясөзді ауыстыру"}
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#0C1421] p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-400/10">
                  <Package size={23} className="text-cyan-400" />
                </div>

                <div className="flex-1">
                  <h3 className="font-semibold">Менің тапсырыстарым</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Жеткізу өтінімдеріңізді қарау
                  </p>
                </div>

                <Link
                  href="/orders"
                  className="text-sm font-medium text-cyan-400 hover:text-cyan-300"
                >
                  Өту →
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>

      <footer className="border-t border-white/[0.06] py-6 text-center text-xs text-gray-600">
        © 2026 Q'Fly. Барлық құқықтар қорғалған.
      </footer>
    </main>
  );
}
