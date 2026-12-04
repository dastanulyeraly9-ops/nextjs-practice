
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  LockKeyhole,
  Eye,
  EyeOff,
  Save,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ChangeModeratorPasswordPage() {
  const [supabase] = useState(() => createClient());

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const inputClass =
    "w-full rounded-xl border border-white/10 bg-[#090d16] px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500/50";

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Барлық өрістерді толтырыңыз.");
      return;
    }

    if (newPassword.length < 6) {
      setError("Жаңа құпия сөз кемінде 6 таңбадан тұруы керек.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Жаңа құпия сөздер сәйкес келмейді.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("Жаңа құпия сөз қазіргі құпия сөзбен бірдей.");
      return;
    }

    setSaving(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      const user = authData.user;

      if (authError || !user?.email) {
        throw new Error("Аккаунтты анықтау мүмкін болмады.");
      }

      const { error: verifyError } =
        await supabase.auth.signInWithPassword({
          email: user.email,
          password: currentPassword,
        });

      if (verifyError) {
        throw new Error("Қазіргі құпия сөз дұрыс емес.");
      }

      const { error: updateError } =
        await supabase.auth.updateUser({
          password: newPassword,
        });

      if (updateError) {
        throw new Error(updateError.message);
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setSuccess("Құпия сөз сәтті өзгертілді!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Қате пайда болды. Қайталап көріңіз."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-90px)] p-5 md:p-8 lg:p-10 space-y-7">

      {/* Бет тақырыбы */}
      <div className="w-full">
        <Link
          href="/moderator/profile"
          className="mb-5 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-blue-400"
        >
          <ArrowLeft size={17} />
          Профильге оралу
        </Link>
        
        <h1 className="text-2xl font-bold text-white md:text-3xl">
          Құпия сөзді өзгерту
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Аккаунтыңызға арналған жаңа құпия сөз орнатыңыз.
        </p>
      </div>

      {/* Негізгі карточка */}
      <section className="w-full rounded-2xl border border-white/[0.07] bg-[#0d1320] p-6 md:p-8 lg:p-10">

        {/* Карточка тақырыбы */}
        <div className="mb-8 flex w-full items-center gap-4 border-b border-white/[0.07] pb-7">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
            <LockKeyhole size={25} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">
              Аккаунт қауіпсіздігі
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Жаңа құпия сөзді енгізіңіз.
            </p>
          </div>
        </div>

        {/* Форма */}
        <form
          onSubmit={handleSubmit}
          className="w-full space-y-7"
        >

          {/* Қазіргі құпия сөз */}
          <div className="w-full">
            <label className="mb-3 block text-sm font-medium text-slate-300">
              Қазіргі құпия сөз
            </label>

            <div className="relative w-full">
              <input
                type={showCurrent ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Қазіргі құпия сөз"
                autoComplete="current-password"
                className={inputClass}
              />

              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                {showCurrent ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {/* Жаңа құпия сөз */}
          <div className="w-full">
            <label className="mb-3 block text-sm font-medium text-slate-300">
              Жаңа құпия сөз
            </label>

            <div className="relative w-full">
              <input
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Жаңа құпия сөз"
                autoComplete="new-password"
                className={inputClass}
              />

              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                {showNew ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-500">
              Кемінде 6 таңба болуы керек.
            </p>
          </div>

          {/* Құпия сөзді қайталау */}
          <div className="w-full">
            <label className="mb-3 block text-sm font-medium text-slate-300">
              Жаңа құпия сөзді қайталау
            </label>

            <div className="relative w-full">
              <input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Жаңа құпия сөзді қайталаңыз"
                autoComplete="new-password"
                className={inputClass}
              />

              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                {showConfirm ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {/* Қате хабарламасы */}
          {error && (
            <div className="flex w-full items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
              <AlertCircle size={19} className="shrink-0" />
              {error}
            </div>
          )}

          {/* Сәтті хабарлама */}
          {success && (
            <div className="flex w-full items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-400">
              <CheckCircle2 size={19} />
              {success}
            </div>
          )}

          {/* Батырмалар */}
          <div className="flex w-full flex-wrap justify-end gap-3 border-t border-white/[0.07] pt-7">
            <Link
              href="/moderator/profile"
              className="flex items-center justify-center rounded-xl border border-white/10 px-6 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/[0.05]"
            >
              Болдырмау
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Save size={18} />
              )}

              {saving ? "Сақталуда..." : "Құпия сөзді сақтау"}
            </button>
          </div>

        </form>
      </section>
    </div>
  );
}
