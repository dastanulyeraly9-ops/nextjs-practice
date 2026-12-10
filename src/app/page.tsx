
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Zap,
  MapPin,
  ShieldCheck,
  Plane,
  Package,
  Clock3,
  ChevronRight,
  UserRound,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function Home() {
  const supabase = useMemo(() => createClient(), []);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    // Авторизация күйінің өзгеруін бақылау
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (
        _event: import("@supabase/supabase-js").AuthChangeEvent,
        session: import("@supabase/supabase-js").Session | null
      ) => {
        if (!mounted) return;

    const user = session?.user;

    setProfileName(
      user
        ? user.user_metadata?.full_name ||
            user.email?.split("@")[0] ||
            "Профиль"
        : null
    );

    setAuthLoading(false);
  }
);

    // Алғашқы авторизация күйін тексеру
    async function checkUser() {
      const { data } = await supabase.auth.getUser();

      if (!mounted) return;

      const user = data.user;

      setProfileName(
        user
          ? user.user_metadata?.full_name ||
              user.email?.split("@")[0] ||
              "Профиль"
          : null
      );

      setAuthLoading(false);
    }

    checkUser();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  return (
    <main className="min-h-screen overflow-hidden bg-[#080D18] text-white">
      {/* HEADER */}
      <header className="border-b border-white/[0.08]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link
            href="/"
            className="flex items-center gap-2 text-2xl font-bold tracking-tight"
          >
            <Plane className="text-cyan-400" size={25} />
            Q<span className="text-cyan-400">'</span>Fly
          </Link>

          <nav className="hidden items-center gap-9 text-sm text-gray-400 md:flex">
            <a href="#about" className="transition hover:text-white">
              Жоба туралы
            </a>
            <a href="#how" className="transition hover:text-white">
              Қалай жұмыс істейді
            </a>
            <a href="#advantages" className="transition hover:text-white">
              Артықшылықтары
            </a>
          </nav>

          {/* AUTH BUTTON */}
          {authLoading ? (
            <div className="h-10 w-28 animate-pulse rounded-lg bg-white/10" />
          ) : profileName ? (
            <Link
              href="/profile"
              className="flex max-w-[190px] items-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/[0.08] px-4 py-2.5 text-sm font-medium text-cyan-300 transition hover:border-cyan-400 hover:bg-cyan-400/[0.15]"
            >
              <UserRound size={18} className="shrink-0" />
              <span className="truncate">{profileName}</span>
              <ChevronRight size={15} className="shrink-0" />
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium transition hover:border-cyan-400 hover:text-cyan-400"
            >
              Кіру
            </Link>
          )}
        </div>
      </header>

      {/* HERO */}
      <section className="relative mx-auto grid max-w-7xl items-center gap-16 px-6 py-24 md:grid-cols-2 md:py-32">
        <div className="pointer-events-none absolute -left-40 top-20 h-80 w-80 rounded-full bg-cyan-500/10 blur-[120px]" />

        <div className="relative z-10">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[0.07] px-4 py-2 text-xs font-medium tracking-wide text-cyan-300">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            ASTANA · DRONE DELIVERY
          </div>

          <h1 className="max-w-2xl text-5xl font-semibold leading-[1.12] tracking-tight md:text-6xl lg:text-7xl">
            Жеткізудің
            <br />
            жаңа деңгейі —
            <br />
            <span className="text-cyan-400">Q&apos;Fly.</span>
          </h1>

          <p className="mt-7 max-w-lg text-base leading-8 text-gray-400">
            Ұмытып кеткен қажетті заттарыңызды дрон арқылы жылдам
            әрі ыңғайлы жеткізіңіз. Қала ішіндегі жеткізудің жаңа тәсілі.
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/delivery"
              className="group flex items-center gap-3 rounded-lg bg-cyan-400 px-7 py-4 text-sm font-semibold text-[#080D18] transition hover:bg-cyan-300"
            >
              Тапсырыс беру
              <ArrowRight size={18} className="transition group-hover:translate-x-1" />
            </Link>

            <a
              href="#about"
              className="flex items-center gap-2 rounded-lg border border-white/15 px-7 py-4 text-sm font-medium transition hover:bg-white/[0.05]"
            >
              Толығырақ
              <ChevronRight size={17} />
            </a>
          </div>

          <div className="mt-16 flex gap-12 border-t border-white/10 pt-8">
            <div>
              <p className="text-3xl font-semibold tracking-tight">10 км</p>
              <p className="mt-2 text-xs text-gray-500">Максималды қашықтық</p>
            </div>

            <div>
              <p className="text-3xl font-semibold tracking-tight">2 кг</p>
              <p className="mt-2 text-xs text-gray-500">Максималды жүк салмағы</p>
            </div>
          </div>
        </div>

        {/* DRONE VISUAL */}
        <div className="relative flex min-h-[420px] items-center justify-center">
          <div className="absolute h-[360px] w-[360px] rounded-full border border-cyan-400/[0.08]" />
          <div className="absolute h-[280px] w-[280px] rounded-full border border-cyan-400/[0.12]" />
          <div className="absolute h-[200px] w-[200px] rounded-full border border-cyan-400/[0.16]" />

          <div className="absolute h-64 w-64 rounded-full bg-cyan-400/10 blur-[90px]" />

          <div className="relative flex h-48 w-48 items-center justify-center rounded-[36px] border border-cyan-400/20 bg-[#101C2C] shadow-[0_0_80px_rgba(34,211,238,0.12)]">
            <Plane size={100} strokeWidth={0.8} className="text-cyan-400" />
          </div>

          <div className="absolute bottom-8 left-0 rounded-xl border border-white/10 bg-[#101827] px-5 py-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-cyan-400/10 p-2">
                <Package size={20} className="text-cyan-400" />
              </div>
              <div>
                <p className="text-sm font-medium">Жеткізу жүйесі</p>
                <p className="mt-1 text-xs text-gray-500">Q&apos;Fly Delivery</p>
              </div>
            </div>
          </div>

          <div className="absolute right-0 top-10 rounded-xl border border-white/10 bg-[#101827] px-5 py-4 shadow-xl">
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <div>
                <p className="text-sm font-medium">Жүйе белсенді</p>
                <p className="mt-1 text-xs text-gray-500">Astana, Kazakhstan</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="border-y border-white/[0.08] bg-[#0C1421] px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
              ABOUT Q&apos;FLY
            </p>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight md:text-5xl">
              Қала ішіндегі жеткізу.
              <span className="text-gray-500"> Енді жаңа форматта.</span>
            </h2>
            <p className="mt-6 leading-8 text-gray-400">
              Q&apos;Fly — күнделікті өмірде ұмытып кеткен шағын заттарды
              дрон арқылы жеткізуге арналған платформа. Дәстүрлі
              жеткізу тәсілдеріне заманауи балама.
            </p>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="mx-auto max-w-7xl px-6 py-24">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
            HOW IT WORKS
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">
            Үш қарапайым қадам
          </h2>
        </div>

        <div className="mt-16 grid gap-5 md:grid-cols-3">
          {[
            {
              number: "01",
              title: "Өтінім қалдыру",
              description: "Қажетті зат пен жеткізу мекенжайын көрсетіңіз.",
              icon: Package,
            },
            {
              number: "02",
              title: "Өтінімді растау",
              description: "Модератор өтінімді тексеріп, жеткізуді растайды.",
              icon: ShieldCheck,
            },
            {
              number: "03",
              title: "Дронмен жеткізу",
              description: "Дрон затты көрсетілген мекенжайға жеткізеді.",
              icon: Plane,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.number}
                className="group rounded-xl border border-white/[0.08] bg-[#0C1421] p-8 transition hover:-translate-y-1 hover:border-cyan-400/30"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600">
                    {item.number}
                  </span>
                  <Icon size={27} strokeWidth={1.5} className="text-cyan-400" />
                </div>

                <h3 className="mt-10 text-xl font-semibold">{item.title}</h3>
                <p className="mt-3 text-sm leading-7 text-gray-400">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ADVANTAGES */}
      <section id="advantages" className="border-y border-white/[0.08] bg-[#0C1421] px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
              OUR ADVANTAGES
            </p>
            <h2 className="mt-4 text-3xl font-semibold md:text-4xl">
              Неліктен Q&apos;Fly?
            </h2>
          </div>

          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {[
              {
                title: "Жылдам жеткізу",
                description: "Қала ішіндегі шағын жүктерді дронмен жеткізу.",
                icon: Zap,
              },
              {
                title: "Жеткізуді бақылау",
                description: "Тапсырыстың ағымдағы мәртебесін бақылау мүмкіндігі.",
                icon: MapPin,
              },
              {
                title: "Қауіпсіз жүйе",
                description: "Өтінімдер модератор арқылы тексеріліп отырады.",
                icon: ShieldCheck,
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div key={item.title} className="text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.06]">
                    <Icon size={29} strokeWidth={1.5} className="text-cyan-400" />
                  </div>
                  <h3 className="mt-6 text-lg font-semibold">{item.title}</h3>
                  <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-gray-400">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 py-24">
        <div className="flex flex-col items-start justify-between gap-8 rounded-2xl border border-cyan-400/20 bg-gradient-to-r from-cyan-400/[0.08] to-transparent p-10 md:flex-row md:items-center md:p-14">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">
              Q&apos;Fly қызметін қолданып көріңіз.
            </h2>
            <p className="mt-4 text-sm text-gray-400">
              Алғашқы жеткізу өтініміңізді қазір қалдырыңыз.
            </p>
          </div>

          <Link
            href="/delivery"
            className="flex shrink-0 items-center gap-3 rounded-lg bg-cyan-400 px-7 py-4 text-sm font-semibold text-[#080D18] transition hover:bg-cyan-300"
          >
            Өтінім қалдыру
            <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/[0.08] px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-sm text-gray-500 md:flex-row">
          <p className="text-lg font-bold text-white">
            Q<span className="text-cyan-400">&apos;</span>Fly
          </p>
          <p>© 2026 Q&apos;Fly. Барлық құқықтар қорғалған.</p>
          <p className="flex items-center gap-2">
            <Clock3 size={14} />
            Astana, Kazakhstan
          </p>
        </div>
      </footer>
    </main>
  );
}
