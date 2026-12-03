
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Home,
  History,
  Plus,
  LogOut,
  Loader2,
  Plane,
  UserRound,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState("Пайдаланушы");
  const [email, setEmail] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadProfile() {
      const supabase = createClient();

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.replace("/login");
          return;
        }

        if (!mounted) return;

        setEmail(user.email ?? "");

        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .maybeSingle();

        if (!mounted) return;

        setFullName(
          profile?.full_name ||
            user.user_metadata?.full_name ||
            user.email?.split("@")[0] ||
            "Пайдаланушы"
        );
      } catch (error) {
        console.error("Профильді жүктеу қатесі:", error);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      mounted = false;
    };
  }, [router]);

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

  return (
    <div className="min-h-screen bg-[#080f1c] text-white">
      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="hidden w-[260px] shrink-0 flex-col border-r border-white/[0.07] bg-[#0b1423] p-6 md:flex">
          <Link href="/" className="mb-12 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
              <Plane size={23} />
            </div>
            <div>
              <p className="text-xl font-bold">Q'FLY</p>
              <p className="text-xs text-slate-500">Жеке кабинет</p>
            </div>
          </Link>

          <nav className="space-y-2">
            <Link
              href="/profile"
              className="flex items-center gap-3 rounded-xl border border-cyan-400/20 bg-cyan-500/10 px-4 py-3.5 text-sm font-semibold text-cyan-300"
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
          <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-2 text-sm text-slate-500">
                Q'Fly / Жеке кабинет
              </p>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Басты бет
              </h1>
            </div>

            <Link
              href="/profile/settings"
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#111e30] px-4 py-3 transition hover:border-cyan-400/30"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-500/10 text-cyan-300">
                <UserRound size={19} />
              </div>
              <div>
                <p className="text-sm font-semibold">Менің профилім</p>
                <p className="max-w-[150px] truncate text-xs text-slate-500">
                  {email}
                </p>
              </div>
            </Link>
          </header>

          <section className="relative min-h-[390px] overflow-hidden rounded-3xl border border-cyan-400/15 bg-gradient-to-br from-[#102b40] via-[#102235] to-[#111a2b] p-7 sm:flex sm:items-center sm:p-12">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-cyan-400/[0.08] blur-3xl" />

            <div className="relative z-10 max-w-2xl">
              <p className="mb-3 text-sm font-medium tracking-wider text-cyan-300">
                Q'FLY ЖЕКЕ КАБИНЕТІ
              </p>

              <h2 className="mb-5 text-3xl font-bold leading-tight sm:text-5xl">
                Қош келдіңіз,{" "}
                <span className="text-cyan-300">{fullName}</span>
              </h2>

              <p className="mb-9 max-w-lg text-sm leading-7 text-slate-400 sm:text-base">
                Қажетті заттарыңызды жылдам әрі ыңғайлы жеткізу
                үшін Q'Fly қызметін пайдаланыңыз.
              </p>

              <Link
                href="/delivery"
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-6 py-3.5 text-sm font-bold text-[#071321] transition hover:bg-cyan-300"
              >
                <Plus size={19} />
                Жаңа тапсырыс беру
              </Link>
            </div>

            <div className="pointer-events-none absolute bottom-5 right-8 hidden opacity-[0.08] lg:block">
              <Plane size={220} strokeWidth={0.8} />
            </div>
          </section>
        </main>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-50 flex border-t border-white/[0.08] bg-[#0b1423]/95 px-5 py-3 backdrop-blur-xl md:hidden">
        <Link
          href="/profile"
          className="flex flex-1 flex-col items-center gap-1 text-cyan-300"
        >
          <Home size={21} />
          <span className="text-[11px] font-medium">Басты бет</span>
        </Link>

        <Link
          href="/orders"
          className="flex flex-1 flex-col items-center gap-1 text-slate-400"
        >
          <History size={21} />
          <span className="text-[11px] font-medium">
            Тапсырыстар тарихы
          </span>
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
