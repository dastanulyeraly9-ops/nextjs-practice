
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Settings,
  Package,
  Plane,
  Bell,
  Database,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type SettingsData = {
  max_weight_kg: number;
  max_distance_km: number;
  orders_enabled: boolean;
  min_battery_percent: number;
  auto_set_drone_available: boolean;
  notify_new_order: boolean;
  notify_new_user: boolean;
  notify_status_change: boolean;
};

const defaultSettings: SettingsData = {
  max_weight_kg: 2,
  max_distance_km: 10,
  orders_enabled: true,
  min_battery_percent: 20,
  auto_set_drone_available: true,
  notify_new_order: true,
  notify_new_user: true,
  notify_status_change: true,
};

export default function AdminSettingsPage() {
  const supabase = useMemo(() => createClient(), []);

  const [settings, setSettings] = useState<SettingsData>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [connected, setConnected] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("system_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      setConnected(false);
      setError("Баптауларды жүктеу мүмкін болмады. Дерекқор кестесін тексеріңіз.");
      setLoading(false);
      return;
    }

    setConnected(true);

    if (data) {
      setSettings({
        max_weight_kg: Number(data.max_weight_kg),
        max_distance_km: Number(data.max_distance_km),
        orders_enabled: data.orders_enabled,
        min_battery_percent: data.min_battery_percent,
        auto_set_drone_available: data.auto_set_drone_available,
        notify_new_order: data.notify_new_order,
        notify_new_user: data.notify_new_user,
        notify_status_change: data.notify_status_change,
      });
    }

    setLoading(false);
  }

  function updateSetting<K extends keyof SettingsData>(
    key: K,
    value: SettingsData[K]
  ) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
    setMessage("");
    setError("");
  }

  async function saveSettings() {
    setSaving(true);
    setMessage("");
    setError("");

    const { error } = await supabase
      .from("system_settings")
      .upsert(
        {
          id: 1,
          ...settings,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (error) {
      setError("Сақтау кезінде қате пайда болды: " + error.message);
    } else {
      setMessage("Баптаулар сәтті сақталды!");
      setConnected(true);
    }

    setSaving(false);
  }

  const sections = [
    {
      title: "Жеткізу параметрлері",
      description: "Тапсырыстарға қойылатын негізгі шектеулер",
      icon: Package,
    },
    {
      title: "Дрон баптаулары",
      description: "Дрондардың жұмыс параметрлері",
      icon: Plane,
    },
    {
      title: "Хабарландырулар",
      description: "Жүйедегі оқиғалар туралы хабарламалар",
      icon: Bell,
    },
  ];

  function Toggle({
    label,
    description,
    checked,
    onChange,
  }: {
    label: string;
    description: string;
    checked: boolean;
    onChange: (value: boolean) => void;
  }) {
    return (
      <div className="flex items-center justify-between gap-4 border-b border-white/10 py-4 last:border-0">
        <div>
          <p className="text-sm font-medium text-white">{label}</p>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>

        <button
          type="button"
          onClick={() => onChange(!checked)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition ${
            checked ? "bg-blue-500" : "bg-slate-600"
          }`}
          aria-label={label}
          aria-pressed={checked}
        >
          <span
            className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
              checked ? "left-6" : "left-1"
            }`}
          />
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center text-slate-300">
        <RefreshCw className="mr-3 h-5 w-5 animate-spin" />
        Баптаулар жүктелуде...
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6 text-white">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-500/15 p-3 text-blue-400">
              <Settings size={25} />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Жүйе баптаулары</h1>
              <p className="mt-1 text-sm text-slate-400">
                Q&apos;Fly жүйесінің негізгі параметрлерін басқару
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={saveSettings}
          disabled={saving}
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <RefreshCw size={17} className="animate-spin" />
          ) : (
            <Save size={17} />
          )}
          {saving ? "Сақталуда..." : "Өзгерістерді сақтау"}
        </button>
      </div>

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="space-y-5 rounded-2xl border border-white/10 bg-[#111c2d] p-5">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <Package className="text-blue-400" size={22} />
            <div>
              <h2 className="font-semibold">Жеткізу параметрлері</h2>
              <p className="text-xs text-slate-400">
                Тапсырыстарға қойылатын шектеулер
              </p>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">
              Максималды салмақ (кг)
            </label>
            <input
              type="number"
              min="0.1"
              max="100"
              step="0.1"
              value={settings.max_weight_kg}
              onChange={(e) =>
                updateSetting("max_weight_kg", Number(e.target.value))
              }
              className="w-full rounded-xl border border-white/10 bg-[#0b1423] px-4 py-3 text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">
              Максималды қашықтық (км)
            </label>
            <input
              type="number"
              min="1"
              max="100"
              step="1"
              value={settings.max_distance_km}
              onChange={(e) =>
                updateSetting("max_distance_km", Number(e.target.value))
              }
              className="w-full rounded-xl border border-white/10 bg-[#0b1423] px-4 py-3 text-white outline-none focus:border-blue-500"
            />
          </div>

          <Toggle
            label="Тапсырыс қабылдауды қосу"
            description="Өшірілсе, жаңа тапсырыстар қабылданбайды"
            checked={settings.orders_enabled}
            onChange={(value) => updateSetting("orders_enabled", value)}
          />
        </section>

        <section className="space-y-5 rounded-2xl border border-white/10 bg-[#111c2d] p-5">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <Plane className="text-purple-400" size={22} />
            <div>
              <h2 className="font-semibold">Дрон баптаулары</h2>
              <p className="text-xs text-slate-400">
                Дрондардың жұмыс параметрлері
              </p>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-slate-300">
              Батареяның ең төменгі деңгейі (%)
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={settings.min_battery_percent}
              onChange={(e) =>
                updateSetting("min_battery_percent", Number(e.target.value))
              }
              className="w-full rounded-xl border border-white/10 bg-[#0b1423] px-4 py-3 text-white outline-none focus:border-blue-500"
            />
            <p className="mt-2 text-xs text-slate-500">
              Осы деңгейден төмен батареясы бар дронды пайдаланбау үшін.
            </p>
          </div>

          <Toggle
            label="Дронды автоматты түрде бос деп белгілеу"
            description="Жеткізу аяқталғаннан кейін дронның күйін автоматты өзгерту"
            checked={settings.auto_set_drone_available}
            onChange={(value) =>
              updateSetting("auto_set_drone_available", value)
            }
          />
        </section>

        <section className="space-y-4 rounded-2xl border border-white/10 bg-[#111c2d] p-5 xl:col-span-2">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <Bell className="text-yellow-400" size={22} />
            <div>
              <h2 className="font-semibold">Хабарландырулар</h2>
              <p className="text-xs text-slate-400">
                Жүйедегі оқиғалар туралы хабарламаларды басқару
              </p>
            </div>
          </div>

          <Toggle
            label="Жаңа тапсырыс"
            description="Жаңа тапсырыс түскен кезде хабарлау"
            checked={settings.notify_new_order}
            onChange={(value) => updateSetting("notify_new_order", value)}
          />

          <Toggle
            label="Жаңа пайдаланушы"
            description="Жаңа пайдаланушы тіркелген кезде хабарлау"
            checked={settings.notify_new_user}
            onChange={(value) => updateSetting("notify_new_user", value)}
          />

          <Toggle
            label="Тапсырыс мәртебесінің өзгеруі"
            description="Тапсырыстың мәртебесі өзгерген кезде хабарлау"
            checked={settings.notify_status_change}
            onChange={(value) =>
              updateSetting("notify_status_change", value)
            }
          />
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#111c2d] p-5 xl:col-span-2">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <Database className="text-green-400" size={22} />
            <div>
              <h2 className="font-semibold">Жүйе туралы</h2>
              <p className="text-xs text-slate-400">
                Q&apos;Fly платформасының ақпараты
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-[#0b1423] p-4">
              <p className="text-xs text-slate-400">Жоба атауы</p>
              <p className="mt-2 font-semibold">Q&apos;Fly</p>
            </div>

            <div className="rounded-xl bg-[#0b1423] p-4">
              <p className="text-xs text-slate-400">Қала</p>
              <p className="mt-2 font-semibold">Астана</p>
            </div>

            <div className="rounded-xl bg-[#0b1423] p-4">
              <p className="text-xs text-slate-400">Жүйе нұсқасы</p>
              <p className="mt-2 font-semibold">1.0.0</p>
            </div>

            <div className="rounded-xl bg-[#0b1423] p-4">
              <p className="text-xs text-slate-400">Дерекқор байланысы</p>
              <p
                className={`mt-2 flex items-center gap-2 font-semibold ${
                  connected ? "text-green-400" : "text-red-400"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    connected ? "bg-green-400" : "bg-red-400"
                  }`}
                />
                {connected ? "Қосылған" : "Қосылмаған"}
              </p>
            </div>
          </div>
        </section>
      </div>

      <div className="flex justify-end">
        <button
          onClick={saveSettings}
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
        >
          <Save size={17} />
          {saving ? "Сақталуда..." : "Баптауларды сақтау"}
        </button>
      </div>
    </div>
  );
}
