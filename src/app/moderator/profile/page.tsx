
"use client";

import { useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  LockKeyhole,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: string | null;
};

export default function ModeratorProfilePage() {
  const [supabase] = useState(() => createClient());
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, email, phone, role")
        .eq("id", authData.user.id)
        .single();

      if (!error && data) {
        setProfile({
          full_name: data.full_name,
          email: data.email || authData.user.email || "",
          phone: data.phone,
          role: data.role,
        });
      }

      setLoading(false);
    };

    loadProfile();
  }, [supabase]);

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center text-slate-400">
        <Loader2 className="mr-3 animate-spin" size={22} />
        Профиль жүктелуде...
      </div>
    );
  }

  const details = [
    {
      label: "Аты-жөні",
      value: profile?.full_name || "Көрсетілмеген",
      icon: UserRound,
    },
    {
      label: "Электрондық пошта",
      value: profile?.email || "Көрсетілмеген",
      icon: Mail,
    },
    {
      label: "Телефон нөмірі",
      value: profile?.phone || "Көрсетілмеген",
      icon: Phone,
    },
    {
      label: "Аккаунт рөлі",
      value: "Модератор",
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="w-full space-y-7 p-5 md:p-8 lg:p-10">
      <div>
        <h1 className="text-2xl font-bold text-white md:text-3xl">
          Менің профилім
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Жеке аккаунтыңыз туралы ақпарат.
        </p>
      </div>

      {/* Профиль ақпараты */}
      <section className="w-full overflow-hidden rounded-2xl border border-white/[0.07] bg-[#0d1320]">
        <div className="flex items-center gap-4 border-b border-white/[0.07] p-6 md:p-8">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-400">
            <UserRound size={30} />
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold text-white">
              {profile?.full_name || "Модератор"}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Q'Fly модератор аккаунты
            </p>
          </div>

          <div className="ml-auto hidden items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-2 text-sm text-blue-400 sm:flex">
            <ShieldCheck size={16} />
            Модератор
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-2 md:p-8">
          {details.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-white/[0.07] bg-[#090d16] p-5"
            >
              <div className="mb-4 flex items-center gap-3">
                <item.icon size={19} className="text-blue-400" />
                <p className="text-sm text-slate-500">{item.label}</p>
              </div>

              <p className="break-words text-base font-medium text-slate-200">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Қауіпсіздік */}
      <section className="w-full rounded-2xl border border-white/[0.07] bg-[#0d1320] p-6 md:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
            <LockKeyhole size={23} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-white">
              Аккаунт қауіпсіздігі
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Аккаунтыңыздың құпия сөзін өзгертіп, қауіпсіздігін басқарыңыз.
            </p>
          </div>

          <a
            href="/moderator/profile/password"
            className="flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:border-blue-500/30 hover:bg-blue-500/10 hover:text-blue-400"
          >
            Құпия сөзді өзгерту
            <ChevronRight size={18} />
          </a>
        </div>
      </section>
    </div>
  );
}
