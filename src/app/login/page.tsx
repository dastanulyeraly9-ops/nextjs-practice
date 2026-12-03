
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plane, Mail, Lock, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function getErrorMessage(message?: string) {
  const text = (message || "").toLowerCase();

  if (
    text.includes("failed to fetch") ||
    text.includes("networkerror") ||
    text.includes("fetch failed")
  ) {
    return "Supabase серверіне қосылу мүмкін болмады. Интернет пен Supabase баптауларын тексеріңіз.";
  }

  if (message === "Invalid login credentials") {
    return "Email немесе құпиясөз қате.";
  }

  if (text.includes("email not confirmed")) {
    return "Email мекенжайыңыз расталмаған. Поштаңызды тексеріңіз.";
  }

  return message || "Жүйеге кіру мүмкін болмады.";
}

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (authError || !authData.user) {
        console.error("Supabase login error:", authError);
        setError(getErrorMessage(authError?.message));
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (profileError) {
        console.error("Profile loading error:", profileError);
        setError(getErrorMessage(profileError.message));
        await supabase.auth.signOut();
        return;
      }

      if (!profile) {
        await supabase.auth.signOut();
        setError("Профиль табылмады. Әкімшіге хабарласыңыз.");
        return;
      }

      switch (profile.role) {
        case "ADMIN":
          router.replace("/admin");
          break;

        case "MODERATOR":
          router.replace("/moderator");
          break;

        case "USER":
          router.replace("/profile");
          break;

        default:
          await supabase.auth.signOut();
          setError("Аккаунт рөлі дұрыс анықталмады.");
          return;
      }

      router.refresh();
    } catch (err) {
      console.error("Login request failed:", err);

      setError(
        err instanceof Error
          ? getErrorMessage(err.message)
          : "Жүйеге қосылу кезінде қате пайда болды."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080D18] px-5 py-12 text-white">
      <style jsx global>{`
        .login-input:-webkit-autofill,
        .login-input:-webkit-autofill:hover,
        .login-input:-webkit-autofill:focus,
        .login-input:-webkit-autofill:active {
          -webkit-text-fill-color: #ffffff !important;
          -webkit-box-shadow: 0 0 0 1000px #080d18 inset !important;
          box-shadow: 0 0 0 1000px #080d18 inset !important;
          transition: background-color 9999s ease-in-out 0s;
          caret-color: #ffffff;
        }
      `}</style>

      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Басты бетке оралу
        </Link>

        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10">
            <Plane size={27} className="text-cyan-400" />
          </div>

          <Link href="/" className="text-3xl font-bold">
            Q<span className="text-cyan-400">'</span>Fly
          </Link>

          <h1 className="mt-6 text-2xl font-semibold">
            Қош келдіңіз!
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Аккаунтыңызға кіру үшін деректерді енгізіңіз
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0C1421] p-8">
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Электрондық пошта
              </label>

              <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#080D18] px-4 transition focus-within:border-cyan-400/50">
                <Mail size={18} className="shrink-0 text-gray-500" />

                <input
                  name="email"
                  type="email"
                  placeholder="example@mail.com"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  className="login-input w-full min-w-0 bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-gray-600"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">
                Құпиясөз
              </label>

              <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#080D18] px-4 transition focus-within:border-cyan-400/50">
                <Lock size={18} className="shrink-0 text-gray-500" />

                <input
                  name="password"
                  type="password"
                  placeholder="Құпиясөзіңіз"
                  autoComplete="current-password"
                  required
                  className="login-input w-full min-w-0 bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-gray-600"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm leading-6 text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 py-4 text-sm font-semibold text-[#080D18] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Кіріп жатыр..." : "Кіру"}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="my-6 border-t border-white/10" />

          <p className="text-center text-sm text-gray-400">
            Аккаунтыңыз жоқ па?{" "}
            <Link
              href="/register"
              className="font-medium text-cyan-400 transition hover:text-cyan-300"
            >
              Тіркелу
            </Link>
          </p>
        </div>

        <p className="mt-8 text-center text-xs text-gray-600">
          © 2026 Q&apos;Fly. Барлық құқықтар қорғалған.
        </p>
      </div>
    </main>
  );
}
