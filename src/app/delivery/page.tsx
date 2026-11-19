
"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Package,
  Weight,
  Ruler,
  User,
  Phone,
  Box,
  ShoppingBag,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Loader2,
  Plane,
  Info,
  Sparkles,
  Navigation,
  Wallet,
  Search,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type GeoPoint = {
  lat: number;
  lon: number;
};

type Suggestion = {
  label: string;
  lat: number;
  lon: number;
};

type FormData = {
  customer_name: string;
  customer_phone: string;
  item_name: string;
  category: string;
  item_description: string;
  weight_kg: string;
  package_type: "box" | "bag";
  length_cm: string;
  width_cm: string;
  height_cm: string;
  pickup_address: string;
  delivery_address: string;
};

const initialForm: FormData = {
  customer_name: "",
  customer_phone: "",
  item_name: "",
  category: "",
  item_description: "",
  weight_kg: "",
  package_type: "box",
  length_cm: "",
  width_cm: "",
  height_cm: "",
  pickup_address: "",
  delivery_address: "",
};

const categories = [
  "Киім және аксессуарлар",
  "Электроника",
  "Құжаттар",
  "Кілттер және ұсақ заттар",
  "Үйге қажетті заттар",
  "Басқа",
];

const DeliveryMap = dynamic(() => import("@/components/DeliveryMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[260px] w-full animate-pulse rounded-2xl bg-[#0b1524]" />
  ),
});

function formatAddress(properties: Record<string, unknown>) {
  const parts = [
    properties.name,
    properties.street,
    properties.housenumber,
    properties.district,
    properties.city,
    properties.state,
  ].filter(
    (part): part is string =>
      typeof part === "string" && part.trim().length > 0
  );

  return [...new Set(parts)].join(", ");
}

function AddressField({
  label,
  number,
  value,
  onChange,
  onSelect,
  selected,
  placeholder,
}: {
  label: string;
  number: string;
  value: string;
  onChange: (value: string) => void;
  onSelect: (suggestion: Suggestion) => void;
  selected: boolean;
  placeholder: string;
}) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    if (value.trim().length < 3 || selected) {
      setSuggestions([]);
      setOpen(false);
      setSearching(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError("");

      try {
        const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(
          value + ", Astana, Kazakhstan"
        )}&limit=6`;

        const response = await fetch(url, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Address search failed");
        }

        const data = await response.json();

        const results: Suggestion[] = (data.features || [])
          .filter((feature: any) => {
            const properties = feature.properties || {};
            const coordinates = feature.geometry?.coordinates;

            return (
              Array.isArray(coordinates) &&
              coordinates.length >= 2 &&
              properties.country === "Kazakhstan"
            );
          })
          .map((feature: any) => ({
            label: formatAddress(feature.properties),
            lon: Number(feature.geometry.coordinates[0]),
            lat: Number(feature.geometry.coordinates[1]),
          }))
          .filter(
            (item: Suggestion) =>
              item.label &&
              Number.isFinite(item.lat) &&
              Number.isFinite(item.lon)
          );

        setSuggestions(results);
        setOpen(true);
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") {
          setSearchError("Мекенжайларды іздеу мүмкін болмады.");
          setSuggestions([]);
          setOpen(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, selected]);

  return (
    <div className="relative">
      <label className="mb-2.5 block text-sm font-medium text-slate-300">
        <span className="mr-2 text-cyan-400">{number}</span>
        {label} *
      </label>

      <div className="relative">
        <MapPin
          size={17}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
        />

        <input
          required
          autoComplete="off"
          value={value}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-white/10 bg-[#0b1524] py-3.5 pl-11 pr-11 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/10"
        />

        <div className="absolute right-4 top-1/2 -translate-y-1/2">
          {searching ? (
            <Loader2 size={17} className="animate-spin text-cyan-400" />
          ) : selected ? (
            <CheckCircle2 size={17} className="text-emerald-400" />
          ) : (
            <Search size={17} className="text-slate-500" />
          )}
        </div>
      </div>

      {open && (suggestions.length > 0 || searchError) && (
        <div className="absolute z-[1000] mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-white/10 bg-[#101c2e] p-2 shadow-2xl">
          {searchError && (
            <p className="p-3 text-sm text-red-300">{searchError}</p>
          )}

          {suggestions.map((suggestion, index) => (
            <button
              key={`${suggestion.lat}-${suggestion.lon}-${index}`}
              type="button"
              onClick={() => {
                onSelect(suggestion);
                setSuggestions([]);
                setOpen(false);
              }}
              className="flex w-full items-start gap-3 rounded-lg p-3 text-left transition hover:bg-cyan-400/10"
            >
              <MapPin
                size={17}
                className="mt-0.5 shrink-0 text-cyan-400"
              />
              <span className="text-sm leading-5 text-slate-300">
                {suggestion.label}
              </span>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400">
          <CheckCircle2 size={13} />
          Мекенжай таңдалды
        </p>
      )}

      {!selected && value.trim().length >= 3 && !searching && (
        <p className="mt-2 text-xs text-slate-500">
          Тізімнен нақты мекенжайды таңдаңыз
        </p>
      )}
    </div>
  );
}

function calculateDistance(a: GeoPoint, b: GeoPoint) {
  const R = 6371;
  const toRad = (value: number) => (value * Math.PI) / 180;

  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);

  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

  return 2 * R * Math.asin(Math.sqrt(h));
}

function calculatePrice(weight: number, distance: number) {
  return Math.min(
    3500,
    Math.round(3500 * (weight / 2) * (distance / 10))
  );
}

export default function DeliveryPage() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [form, setForm] = useState<FormData>(initialForm);
  const [pickupPoint, setPickupPoint] = useState<GeoPoint | null>(null);
  const [deliveryPoint, setDeliveryPoint] = useState<GeoPoint | null>(null);

  const [loadingUser, setLoadingUser] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successOrder, setSuccessOrder] = useState("");
  const [successPrice, setSuccessPrice] = useState<number | null>(null);

  useEffect(() => {
    async function loadUser() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      setForm((prev) => ({
        ...prev,
        customer_name: data.user.user_metadata?.full_name || "",
        customer_phone: data.user.user_metadata?.phone_number || "",
      }));

      setLoadingUser(false);
    }

    loadUser();
  }, [supabase, router]);

  function updateField(field: keyof FormData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  const distance =
    pickupPoint && deliveryPoint
      ? calculateDistance(pickupPoint, deliveryPoint)
      : null;

  const weight = Number(form.weight_kg);

  const price =
    distance !== null &&
    distance > 0 &&
    distance <= 10 &&
    weight > 0 &&
    weight <= 2
      ? calculatePrice(weight, distance)
      : null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!pickupPoint || !deliveryPoint) {
      setError("Екі мекенжайды да ұсыныстар тізімінен таңдаңыз.");
      return;
    }

    if (distance === null || distance <= 0) {
      setError("Жеткізу бағытын тексеріңіз.");
      return;
    }

    if (distance > 10) {
      setError("Екі мекенжайдың арақашықтығы 10 км-ден аспауы керек.");
      return;
    }

    if (!Number.isFinite(weight) || weight <= 0 || weight > 2) {
      setError("Жүктің салмағы 0-ден жоғары және 2 кг-нан аспауы керек.");
      return;
    }

    if (!/^\+7[0-9]{10}$/.test(form.customer_phone)) {
      setError("Телефон нөмірін +7XXXXXXXXXX форматында енгізіңіз.");
      return;
    }

    if (!form.category) {
      setError("Жүк санатын таңдаңыз.");
      return;
    }

    if (!form.item_name.trim()) {
      setError("Жеткізілетін заттың атауын енгізіңіз.");
      return;
    }

    if (price === null || price <= 0) {
      setError("Жеткізу бағасын есептеу мүмкін болмады.");
      return;
    }

    setSubmitting(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        router.replace("/login");
        return;
      }

      const { data, error: insertError } = await supabase
        .from("orders")
        .insert({
          user_id: authData.user.id,
          customer_name: form.customer_name.trim(),
          customer_phone: form.customer_phone.trim(),
          item_name: form.item_name.trim(),
          item_description: form.item_description.trim() || null,
          category: form.category,
          package_type: form.package_type,
          weight_kg: weight,
          length_cm: form.length_cm ? Number(form.length_cm) : null,
          width_cm: form.width_cm ? Number(form.width_cm) : null,
          height_cm: form.height_cm ? Number(form.height_cm) : null,
          pickup_address: form.pickup_address.trim(),
          delivery_address: form.delivery_address.trim(),
          price: price,
          pickup_lat: pickupPoint.lat,
          pickup_lon: pickupPoint.lon,
          delivery_lat: deliveryPoint.lat,
          delivery_lon: deliveryPoint.lon,
          status: "Тексерілуде",
        })
        .select("order_number")
        .single();

      if (insertError) throw insertError;

      setSuccessPrice(price);
      setSuccessOrder(data.order_number);
    } catch (err) {
      console.error("Order creation error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Тапсырысты жіберу мүмкін болмады. Мәліметтерді тексеріп, қайта көріңіз."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingUser) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080f1c] text-white">
        <Loader2 className="animate-spin text-cyan-400" size={32} />
      </main>
    );
  }

  if (successOrder) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080f1c] px-5 py-12 text-white">
        <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#101c2e] p-8 text-center shadow-2xl">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/10">
            <CheckCircle2 size={42} className="text-emerald-400" />
          </div>

          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">
            Q'Fly
          </p>

          <h1 className="mb-3 text-3xl font-bold">
            Тапсырыс қабылданды!
          </h1>

          <p className="mb-7 text-sm leading-6 text-slate-400">
            Өтініміңіз жүйеге сәтті жіберілді. Модератор оны тексергеннен
            кейін мәртебесі жаңартылады.
          </p>

          <div className="mb-7 rounded-2xl border border-white/10 bg-[#0b1524] p-5">
            <p className="mb-2 text-xs text-slate-500">Тапсырыс нөмірі</p>
            <p className="text-2xl font-bold tracking-wider text-cyan-400">
              {successOrder}
            </p>

            <p className="mt-4 text-xs text-slate-500">Жеткізу құны</p>
            <p className="mt-1 text-2xl font-bold text-white">
              {successPrice?.toLocaleString("kk-KZ")} ₸
            </p>

            <p className="mt-3 text-sm text-amber-400">
              Мәртебесі: Тексерілуде
            </p>
          </div>

          <button
            onClick={() => router.push("/profile")}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-4 font-semibold text-[#06111e] transition hover:bg-cyan-400"
          >
            Профильге өту <ArrowRight size={18} />
          </button>

          <button
            onClick={() => {
              setForm(initialForm);
              setPickupPoint(null);
              setDeliveryPoint(null);
              setSuccessOrder("");
              setSuccessPrice(null);
            }}
            className="mt-4 text-sm text-slate-400 transition hover:text-white"
          >
            Тағы бір тапсырыс беру
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080f1c] text-white">
      <header className="border-b border-white/[0.07] bg-[#0b1422]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 lg:px-8">
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500 text-[#07111e]">
              <Plane size={23} strokeWidth={2.5} />
            </div>
            <span className="text-2xl font-bold tracking-tight">
              Q'<span className="text-cyan-400">Fly</span>
            </span>
          </button>

          <button
            onClick={() => router.push("/profile")}
            className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition hover:border-cyan-400/40 hover:text-white"
          >
            <User size={17} />
            Профиль
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 pb-20 pt-10 lg:px-8 lg:pt-14">
        <div className="mb-10">
          <button
            onClick={() => router.push("/")}
            className="mb-7 flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-400"
          >
            <ArrowLeft size={16} /> Басты бет
          </button>

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[0.07] px-3 py-1.5 text-xs font-medium text-cyan-300">
                <Sparkles size={14} /> Жылдам әрі ыңғайлы жеткізу
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                Жаңа <span className="text-cyan-400">жеткізу</span>
              </h1>

              <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
                Жеткізу мәліметтерін толтырыңыз. Қалғанын Q'Fly дрондары орындайды.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#101c2e] px-4 py-3">
                <Weight size={18} className="text-cyan-400" />
                <div>
                  <p className="text-xs text-slate-500">Максималды салмақ</p>
                  <p className="text-sm font-semibold">2 кг</p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#101c2e] px-4 py-3">
                <MapPin size={18} className="text-cyan-400" />
                <div>
                  <p className="text-xs text-slate-500">Жеткізу қашықтығы</p>
                  <p className="text-sm font-semibold">10 км дейін</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-7 lg:grid-cols-[1fr_340px]">
            <div className="space-y-7">
              <section className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5 sm:p-7">
                <div className="mb-7 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-400">
                    <MapPin size={21} />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">Жеткізу бағыты</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Мекенжайды енгізіп, ұсыныстар тізімінен таңдаңыз
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <AddressField
                    label="Алып кету мекенжайы"
                    number="01"
                    value={form.pickup_address}
                    selected={!!pickupPoint}
                    placeholder="Мысалы: Мәңгілік Ел 10"
                    onChange={(value) => {
                      updateField("pickup_address", value);
                      setPickupPoint(null);
                    }}
                    onSelect={(suggestion) => {
                      updateField("pickup_address", suggestion.label);
                      setPickupPoint({
                        lat: suggestion.lat,
                        lon: suggestion.lon,
                      });
                    }}
                  />

                  <AddressField
                    label="Жеткізу мекенжайы"
                    number="02"
                    value={form.delivery_address}
                    selected={!!deliveryPoint}
                    placeholder="Мысалы: Қабанбай батыр 25"
                    onChange={(value) => {
                      updateField("delivery_address", value);
                      setDeliveryPoint(null);
                    }}
                    onSelect={(suggestion) => {
                      updateField("delivery_address", suggestion.label);
                      setDeliveryPoint({
                        lat: suggestion.lat,
                        lon: suggestion.lon,
                      });
                    }}
                  />
                </div>

                <div className="mt-5 flex gap-3 rounded-xl border border-cyan-400/10 bg-cyan-400/[0.04] p-4">
                  <Info size={18} className="mt-0.5 shrink-0 text-cyan-400" />
                  <p className="text-xs leading-6 text-slate-400">
                    Жеткізу Астана қаласында жүзеге асырылады. Екі мекенжайдың
                    арасы 10 км-ден аспауы керек. Мекенжайды тізімнен таңдау міндетті.
                  </p>
                </div>

                <div className="mt-6">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-300">
                      Жеткізу картасы
                    </p>
                    <span className="text-xs text-slate-500">
                      A — алып кету · B — жеткізу
                    </span>
                  </div>

                  <DeliveryMap
                    pickup={pickupPoint}
                    delivery={deliveryPoint}
                  />
                </div>

                {distance !== null && (
                  <div className="mt-4 rounded-xl border border-white/10 bg-[#0b1524] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-slate-400">
                        <Navigation size={17} className="text-cyan-400" />
                        <span className="text-sm">Екі нүкте арасы</span>
                      </div>
                      <span
                        className={`text-sm font-semibold ${
                          distance > 10 ? "text-red-400" : "text-emerald-400"
                        }`}
                      >
                        {distance.toFixed(2)} км
                      </span>
                    </div>

                    {distance > 10 && (
                      <p className="mt-2 text-xs text-red-400">
                        Қашықтық 10 км шегінен асып кетті.
                      </p>
                    )}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5 sm:p-7">
                <div className="mb-7 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-400">
                    <Package size={21} />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">Жүк туралы ақпарат</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Жеткізілетін заттың сипаттамасын енгізіңіз
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-2.5 block text-sm font-medium text-slate-300">
                      Заттың атауы *
                    </label>
                    <input
                      required
                      value={form.item_name}
                      onChange={(e) => updateField("item_name", e.target.value)}
                      placeholder="Мысалы: Үй кілті, құжат салынған папка..."
                      className="w-full rounded-xl border border-white/10 bg-[#0b1524] px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-2.5 block text-sm font-medium text-slate-300">
                      Жүк санаты *
                    </label>
                    <select
                      required
                      value={form.category}
                      onChange={(e) => updateField("category", e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#0b1524] px-4 py-3.5 text-sm text-slate-200 outline-none transition focus:border-cyan-400/60"
                    >
                      <option value="">Санатты таңдаңыз</option>
                      {categories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-2.5 block text-sm font-medium text-slate-300">
                      Қосымша сипаттама
                    </label>
                    <textarea
                      rows={3}
                      value={form.item_description}
                      onChange={(e) =>
                        updateField("item_description", e.target.value)
                      }
                      placeholder="Заттың ерекшеліктерін жазыңыз..."
                      className="w-full resize-none rounded-xl border border-white/10 bg-[#0b1524] px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5 sm:p-7">
                <div className="mb-7 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-400">
                    <Box size={21} />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">Салмақ және қаптама</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Жүктің өлшемдері мен қаптама түрін көрсетіңіз
                    </p>
                  </div>
                </div>

                <div className="mb-6">
                  <label className="mb-3 block text-sm font-medium text-slate-300">
                    Қаптама түрі *
                  </label>

                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => updateField("package_type", "box")}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                        form.package_type === "box"
                          ? "border-cyan-400 bg-cyan-400/[0.08]"
                          : "border-white/10 bg-[#0b1524] hover:border-white/20"
                      }`}
                    >
                      <Box
                        size={23}
                        className={
                          form.package_type === "box"
                            ? "text-cyan-400"
                            : "text-slate-500"
                        }
                      />
                      <div>
                        <p className="text-sm font-semibold">Қорап</p>
                        <p className="mt-1 text-xs text-slate-500">Box</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => updateField("package_type", "bag")}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                        form.package_type === "bag"
                          ? "border-cyan-400 bg-cyan-400/[0.08]"
                          : "border-white/10 bg-[#0b1524] hover:border-white/20"
                      }`}
                    >
                      <ShoppingBag
                        size={23}
                        className={
                          form.package_type === "bag"
                            ? "text-cyan-400"
                            : "text-slate-500"
                        }
                      />
                      <div>
                        <p className="text-sm font-semibold">Пакет</p>
                        <p className="mt-1 text-xs text-slate-500">Bag</p>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2.5 block text-sm font-medium text-slate-300">
                      Салмағы (кг) *
                    </label>
                    <div className="relative">
                      <Weight
                        size={17}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                      />
                      <input
                        required
                        type="number"
                        min="0.01"
                        max="2"
                        step="0.01"
                        value={form.weight_kg}
                        onChange={(e) => updateField("weight_kg", e.target.value)}
                        placeholder="0.00"
                        className="w-full rounded-xl border border-white/10 bg-[#0b1524] py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-cyan-400/60"
                      />
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      Ең көбі 2 кг
                    </p>
                  </div>

                  <div>
                    <label className="mb-2.5 block text-sm font-medium text-slate-300">
                      <Ruler size={15} className="mr-2 inline text-cyan-400" />
                      Өлшем бірлігі
                    </label>
                    <div className="rounded-xl border border-white/10 bg-[#0b1524] px-4 py-3.5 text-sm text-slate-400">
                      Сантиметр (см)
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  {[
                    { label: "Ұзындығы", key: "length_cm" as const },
                    { label: "Ені", key: "width_cm" as const },
                    { label: "Биіктігі", key: "height_cm" as const },
                  ].map((dimension) => (
                    <div key={dimension.key}>
                      <label className="mb-2 block text-xs font-medium text-slate-400">
                        {dimension.label}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.1"
                        value={form[dimension.key]}
                        onChange={(e) =>
                          updateField(dimension.key, e.target.value)
                        }
                        placeholder="0"
                        className="w-full rounded-xl border border-white/10 bg-[#0b1524] px-3 py-3 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5 sm:p-7">
                <div className="mb-7 flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-400">
                    <User size={21} />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">Байланыс ақпараты</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Сізбен байланысу үшін қажет
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2.5 block text-sm font-medium text-slate-300">
                      Аты-жөні *
                    </label>
                    <div className="relative">
                      <User
                        size={17}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                      />
                      <input
                        required
                        value={form.customer_name}
                        onChange={(e) =>
                          updateField("customer_name", e.target.value)
                        }
                        placeholder="Аты-жөніңіз"
                        className="w-full rounded-xl border border-white/10 bg-[#0b1524] py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-cyan-400/60"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2.5 block text-sm font-medium text-slate-300">
                      Телефон нөмірі *
                    </label>
                    <div className="relative">
                      <Phone
                        size={17}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                      />
                      <input
                        required
                        type="tel"
                        value={form.customer_phone}
                        onChange={(e) =>
                          updateField("customer_phone", e.target.value)
                        }
                        placeholder="+77001234567"
                        className="w-full rounded-xl border border-white/10 bg-[#0b1524] py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-cyan-400/60"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {error && (
                <div className="rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm leading-6 text-red-300">
                  {error}
                </div>
              )}

              <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => router.push("/profile")}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-6 py-4 text-sm font-medium text-slate-300 transition hover:bg-white/5"
                >
                  <ArrowLeft size={17} /> Артқа қайту
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center justify-center gap-3 rounded-xl bg-cyan-500 px-8 py-4 text-sm font-bold text-[#06111e] shadow-lg shadow-cyan-500/10 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Жіберілуде...
                    </>
                  ) : (
                    <>
                      Тапсырысты жіберу <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </div>
            </div>

            <aside className="space-y-5 lg:sticky lg:top-8 lg:self-start">
              <div className="overflow-hidden rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-[#12304a] to-[#101c2e] p-6">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300">
                  <Plane size={25} />
                </div>

                <h3 className="text-xl font-bold">Q'Fly жеткізуі</h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Қажетті затыңызды дрон арқылы жылдам әрі ыңғайлы жеткізіңіз.
                </p>

                <div className="mt-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={18} className="text-cyan-400" />
                    <span className="text-sm text-slate-300">2 кг дейінгі жүк</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={18} className="text-cyan-400" />
                    <span className="text-sm text-slate-300">10 км дейінгі қашықтық</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={18} className="text-cyan-400" />
                    <span className="text-sm text-slate-300">Тапсырысты бақылау</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-cyan-400/20 bg-[#101c2e] p-6">
                <div className="mb-5 flex items-center gap-3">
                  <Wallet size={21} className="text-cyan-400" />
                  <h3 className="font-semibold">Жеткізу құны</h3>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#0b1524] p-4">
                  <p className="text-xs text-slate-500">
                    Алдын ала есептелген баға
                  </p>
                  <p className="mt-2 text-3xl font-bold text-cyan-400">
                    {price !== null
                      ? `${price.toLocaleString("kk-KZ")} ₸`
                      : "— ₸"}
                  </p>

                  {distance !== null && (
                    <p className="mt-2 text-xs text-slate-400">
                      {distance.toFixed(2)} км · {form.weight_kg || "0"} кг
                    </p>
                  )}

                  {distance !== null && distance > 10 && (
                    <p className="mt-2 text-xs text-red-400">
                      Бұл бағытқа жеткізу қолжетімсіз.
                    </p>
                  )}
                </div>

                <p className="mt-4 text-xs leading-5 text-slate-500">
                  Баға салмақ пен қашықтыққа байланысты есептеледі. Ең жоғары
                  баға — 3 500 ₸.
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-6">
                <h3 className="mb-5 font-semibold">Жеткізу кезеңдері</h3>

                <div className="space-y-5">
                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-400/10 text-cyan-400">
                      <Clock size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Өтінімді тексеру</p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Модератор мәліметтерді тексереді
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-400/10 text-cyan-400">
                      <CheckCircle2 size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Тапсырысты қабылдау</p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Жеткізу мүмкіндігі расталады
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cyan-400/10 text-cyan-400">
                      <Plane size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Дрон арқылы жеткізу</p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Тапсырыс жеткізуге жіберіледі
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 rounded-2xl border border-white/[0.07] bg-[#101c2e] p-5">
                <ShieldCheck size={21} className="shrink-0 text-cyan-400" />
                <p className="text-xs leading-6 text-slate-400">
                  Сіздің байланыс ақпаратыңыз тапсырысты орындау мақсатында пайдаланылады.
                </p>
              </div>
            </aside>
          </div>
        </form>

        <footer className="mt-16 border-t border-white/[0.07] pt-7 text-center text-xs text-slate-600">
          © {new Date().getFullYear()} Q'Fly. Барлық құқықтар қорғалған.
        </footer>
      </div>
    </main>
  );
}
