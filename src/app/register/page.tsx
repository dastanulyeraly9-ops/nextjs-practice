
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, Plane, User, Mail, Lock, Phone, ArrowRight
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    const formData = new FormData(event.currentTarget);

    const fullName = String(formData.get("fullName")).trim();
    const phone = String(formData.get("phone")).trim();
    const email = String(formData.get("email")).trim();
    const password = String(formData.get("password"));

    if (!/^\+7\d{10}$/.test(phone)) {
      setError("Телефон нөмірін +7XXXXXXXXXX форматында енгізіңіз.");
      setLoading(false);
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone_number: phone,
        },
      },
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    if (data.session) {
      router.push("/profile");
      router.refresh();
      return;
    }

    setMessage(
      "Тіркелу сәтті аяқталды! Email поштаңызды тексеріп, аккаунтыңызды растаңыз."
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#080D18] px-5 py-12 text-white">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white">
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
          <h1 className="mt-6 text-2xl font-semibold">Аккаунт құру</h1>
          <p className="mt-2 text-sm text-gray-400">
            Q'Fly платформасына тіркеліңіз
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0C1421] p-8">
          <form onSubmit={handleRegister} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm text-gray-300">Толық аты-жөніңіз</label>
              <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#080D18] px-4">
                <User size={18} className="text-gray-500" />
                <input name="fullName" type="text" placeholder="Аты-жөніңіз" className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-gray-600" required />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">Телефон нөмірі</label>
              <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#080D18] px-4">
                <Phone size={18} className="text-gray-500" />
                <input
                  name="phone"
                  type="tel"
                  placeholder="+77001234567"
                  pattern="^\+7[0-9]{10}$"
                  title="Нөмір +7XXXXXXXXXX форматында болуы керек"
                  className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-gray-600"
                  required
                />
              </div>
              <p className="mt-2 text-xs text-gray-500">Мысалы: +77001234567</p>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">Электрондық пошта</label>
              <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#080D18] px-4">
                <Mail size={18} className="text-gray-500" />
                <input name="email" type="email" placeholder="example@mail.com" className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-gray-600" required />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm text-gray-300">Құпиясөз</label>
              <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#080D18] px-4">
                <Lock size={18} className="text-gray-500" />
                <input name="password" type="password" placeholder="Кемінде 8 таңба" minLength={8} className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-gray-600" required />
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>
            )}
            {message && (
              <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400">{message}</p>
            )}

            <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 py-4 text-sm font-semibold text-[#080D18] transition hover:bg-cyan-300 disabled:opacity-50">
              {loading ? "Тіркеліп жатыр..." : "Тіркелу"}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="my-6 border-t border-white/10" />
          <p className="text-center text-sm text-gray-400">
            Аккаунтыңыз бар ма?{" "}
            <Link href="/login" className="font-medium text-cyan-400 hover:text-cyan-300">Кіру</Link>
          </p>
        </div>

        <p className="mt-8 text-center text-xs text-gray-600">© 2026 Q'Fly. Барлық құқықтар қорғалған.</p>
      </div>
    </main>
  );
}
