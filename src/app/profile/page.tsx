"use client";

import { useCallback, useEffect, useState } from "react";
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
  Heart,
  MapPin,
  Trash2,
  Navigation,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type SavedAddress = {
  id: string;
  address: string;
  latitude: number;
  longitude: number;
  created_at: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState("Пайдаланушы");
  const [email, setEmail] = useState("");
  const [favorites, setFavorites] = useState<SavedAddress[]>([]);
  const [loadingFavorites, setLoadingFavorites] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [favoriteError, setFavoriteError] = useState("");

  const loadFavorites = useCallback(async (userId: string) => {
    const supabase = createClient();
    setLoadingFavorites(true);

    const { data, error } = await supabase
      .from("saved_addresses")
      .select("id, address, latitude, longitude, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Избранные мекенжайларды жүктеу қатесі:", error);
      setFavoriteError("Избранные адреса тізімін жүктеу мүмкін болмады.");
    } else {
      setFavorites((data || []) as SavedAddress[]);
      setFavoriteError("");
    }

    setLoadingFavorites(false);
  }, []);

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

        setFullName(profile?.full_name || user.user_metadata?.full_name || "Пайдаланушы");

        await loadFavorites(user.id);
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
  }, [router, loadFavorites]);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  async function handleDeleteFavorite(id: string) {
    setDeletingId(id);
    setFavoriteError("");

    const supabase = createClient();

    const { error } = await supabase
      .from("saved_addresses")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Мекенжайды өшіру қатесі:", error);
      setFavoriteError("Мекенжайды өшіру мүмкін болмады.");
      setDeletingId(null);
      return;
    }

    setFavorites((current) => current.filter((item) => item.id !== id));
    setDeletingId(null);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080d18] text-white">
        <div className="flex items-center gap-3 text-sm text-slate-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          Профиль жүктелуде...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080d18] text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-[1600px]">
        <aside className="hidden w-[260px] shrink-0 border-r border-white/[0.07] bg-[#0b1220] px-5 py-7 lg:flex lg:flex-col">
          <Link href="/" className="mb-12 flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
              <Plane className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">Q’Fly</span>
          </Link>

          <nav className="space-y-2">
            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-white/[0.05] hover:text-white"
            >
              <Home className="h-5 w-5" />
              Басты бет
            </Link>

            <Link
              href="/delivery"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-white/[0.05] hover:text-white"
            >
              <Plus className="h-5 w-5" />
              Тапсырыс беру
            </Link>

            <Link
              href="/orders"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-white/[0.05] hover:text-white"
            >
              <History className="h-5 w-5" />
              Тапсырыстар тарихы
            </Link>

            <Link
              href="/profile"
              className="flex items-center gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 px-4 py-3 text-sm font-medium text-blue-400"
            >
              <UserRound className="h-5 w-5" />
              Менің профилім
            </Link>
          </nav>

          <div className="mt-auto border-t border-white/[0.07] pt-5">
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut className="h-5 w-5" />
              Шығу
            </button>
          </div>
        </aside>

        <section className="min-w-0 flex-1 px-4 py-6 pb-28 sm:px-7 sm:py-8 lg:px-10 lg:py-10 lg:pb-10">
          <div className="mx-auto max-w-5xl">
            <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <p className="mb-2 text-sm text-slate-500">Жеке кабинет</p>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  Менің профилім
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  Жеке ақпаратыңыз бен сақталған мекенжайларыңызды басқарыңыз
                </p>
              </div>

              <Link
                href="/profile/settings"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/[0.08]"
              >
                Баптаулар
              </Link>
            </div>

            <div className="grid gap-6">
              <div className="rounded-2xl border border-white/[0.08] bg-[#101a2b] p-6 sm:p-8">
                <div className="mb-7 flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-400">
                    <UserRound className="h-8 w-8" />
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate text-xl font-semibold">{fullName}</h2>
                    <p className="mt-1 truncate text-sm text-slate-400">{email}</p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/[0.06] bg-[#0b1423] p-4">
                    <p className="mb-2 text-xs text-slate-500">Аты-жөні</p>
                    <p className="break-words text-sm font-medium text-slate-200">
                      {fullName}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.06] bg-[#0b1423] p-4">
                    <p className="mb-2 text-xs text-slate-500">Электрондық пошта</p>
                    <p className="break-all text-sm font-medium text-slate-200">
                      {email || "Көрсетілмеген"}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/profile/settings"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
                  >
                    Профильді өзгерту
                  </Link>

                  <Link
                    href="/profile/settings"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/[0.05]"
                  >
                    Құпиясөзді өзгерту
                  </Link>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#101a2b] p-6 sm:p-8">
                <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <div className="mb-2 flex items-center gap-2">
                      <Heart className="h-5 w-5 text-rose-400" />
                      <h2 className="text-xl font-semibold">Таңдаулы мекен-жайлар</h2>
                    </div>
                    <p className="text-sm text-slate-400">
                      Тапсырыс беру кезінде қолданатын сақталған мекенжайлар
                    </p>
                  </div>

                  <Link
                    href="/delivery"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
                  >
                    <Plus className="h-4 w-4" />
                    Мекенжай қосу
                  </Link>
                </div>

                {favoriteError && (
                  <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                    {favoriteError}
                  </div>
                )}

                {loadingFavorites ? (
                  <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-400">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Мекенжайлар жүктелуде...
                  </div>
                ) : favorites.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 bg-[#0b1423] px-5 py-12 text-center">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.05] text-slate-400">
                      <MapPin className="h-6 w-6" />
                    </div>
                    <h3 className="font-medium text-slate-200">
                      Сақталған мекенжайлар жоқ
                    </h3>
                    <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
                      Тапсырыс беру бетінде мекенжайды таңдап, жүрек белгісін басу
                      арқылы оны осы жерге сақтай аласыз.
                    </p>
                    <Link
                      href="/delivery"
                      className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-200 transition hover:bg-white/[0.05]"
                    >
                      <Navigation className="h-4 w-4" />
                      Тапсырыс беру бетіне өту
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {favorites.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#0b1423] p-4 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                            <MapPin className="h-5 w-5" />
                          </div>

                          <div className="min-w-0">
                            <p className="break-words text-sm font-medium text-slate-200">
                              {item.address}
                            </p>
                            <p className="mt-2 text-xs text-slate-500">
                              {Number(item.latitude).toFixed(5)},{" "}
                              {Number(item.longitude).toFixed(5)}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => handleDeleteFavorite(item.id)}
                          disabled={deletingId === item.id}
                          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-500/20 px-4 py-2.5 text-sm text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deletingId === item.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                          Өшіру
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-white/[0.08] bg-[#0b1220]/95 px-2 py-2 backdrop-blur-lg lg:hidden">
        <Link
          href="/"
          className="flex flex-col items-center gap-1 py-2 text-slate-500"
        >
          <Home className="h-5 w-5" />
          <span className="text-[10px]">Басты бет</span>
        </Link>

        <Link
          href="/delivery"
          className="flex flex-col items-center gap-1 py-2 text-slate-500"
        >
          <Plus className="h-5 w-5" />
          <span className="text-[10px]">Тапсырыс</span>
        </Link>

        <Link
          href="/orders"
          className="flex flex-col items-center gap-1 py-2 text-slate-500"
        >
          <History className="h-5 w-5" />
          <span className="text-[10px]">Тарих</span>
        </Link>

        <Link
          href="/profile"
          className="flex flex-col items-center gap-1 py-2 text-blue-400"
        >
          <UserRound className="h-5 w-5" />
          <span className="text-[10px]">Профиль</span>
        </Link>
      </nav>
    </main>
  );
}