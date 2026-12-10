"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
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
  CheckCircle2,
  Loader2,
  Info,
  Navigation,
  Wallet,
  Heart,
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

type SavedAddress = {
  id: string;
  address: string;
  latitude: number;
  longitude: number;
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
  isFavorite,
  onToggleFavorite,
  favorites,
  onChooseFavorite,
}: {
  label: string;
  number: string;
  value: string;
  onChange: (value: string) => void;
  onSelect: (suggestion: Suggestion) => void;
  selected: boolean;
  placeholder: string;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  favorites: SavedAddress[];
  onChooseFavorite: (address: SavedAddress) => void;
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
    <div className="relative space-y-2">
      <div className="mb-2 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-400/10 text-xs font-bold text-cyan-300">
          {number}
        </span>

        <label className="text-sm font-medium text-slate-300">
          {label}
        </label>
      </div>

      <div className="relative">
        <MapPin
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
        />

        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => {
            if (!selected && value.trim().length >= 3) {
              setOpen(true);
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full rounded-xl border border-white/10 bg-[#0b1524] py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
        />

        {searching && (
          <Loader2
            size={17}
            className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-cyan-400"
          />
        )}
      </div>

      {selected && value && (
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-xs text-emerald-400">
            <CheckCircle2 size={14} />
            Мекенжай картадан таңдалды
          </span>

          <button
            type="button"
            onClick={onToggleFavorite}
            className={`inline-flex items-center gap-1.5 text-xs transition ${
              isFavorite
                ? "text-rose-400 hover:text-rose-300"
                : "text-slate-400 hover:text-rose-300"
            }`}
          >
            <Heart size={15} fill={isFavorite ? "currentColor" : "none"} />
            {isFavorite ? "Сақталған" : "Таңдаулыға сақтау"}
          </button>
        </div>
      )}

      {open && !selected && (
        <div className="absolute left-0 right-0 z-30 mt-2 max-h-64 overflow-y-auto rounded-xl border border-white/10 bg-[#101c2e] p-2 shadow-2xl">
          {searchError ? (
            <p className="p-3 text-sm text-rose-300">{searchError}</p>
          ) : suggestions.length > 0 ? (
            suggestions.map((suggestion, index) => (
              <button
                key={`${suggestion.lat}-${suggestion.lon}-${index}`}
                type="button"
                onClick={() => {
                  onSelect(suggestion);
                  setOpen(false);
                  setSuggestions([]);
                }}
                className="flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left transition hover:bg-white/[0.06]"
              >
                <MapPin
                  size={16}
                  className="mt-0.5 shrink-0 text-cyan-400"
                />

                <span className="text-sm text-slate-200">
                  {suggestion.label}
                </span>
              </button>
            ))
          ) : (
            <p className="p-3 text-sm text-slate-500">
              {searching
                ? "Мекенжай ізделуде..."
                : "Мекенжай табылмады. Басқа атау енгізіңіз."}
            </p>
          )}
        </div>
      )}

      {favorites.length > 0 && (
        <div className="mt-3">
          <p className="mb-2 text-xs font-medium text-slate-500">
            Таңдаулы мекенжайлар
          </p>

          <div className="flex flex-wrap gap-2">
            {favorites.map((favorite) => (
              <button
                key={favorite.id}
                type="button"
                onClick={() => onChooseFavorite(favorite)}
                className="inline-flex max-w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-left text-xs text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
              >
                <Heart
                  size={13}
                  className="shrink-0 text-rose-400"
                  fill="currentColor"
                />

                <span className="truncate">{favorite.address}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function calculateDistance(a: GeoPoint, b: GeoPoint) {
  const earthRadius = 6371;
  const toRadians = (value: number) => (value * Math.PI) / 180;

  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);

  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const value =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

  return (
    earthRadius *
    2 *
    Math.atan2(Math.sqrt(value), Math.sqrt(1 - value))
  );
}

function calculatePrice(weight: number, distance: number) {
  const weightPart = weight * 500;
  const distancePart = distance * 250;

  return Math.min(3500, Math.ceil(weightPart + distancePart));
}

export default function DeliveryPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [form, setForm] = useState<FormData>(initialForm);
  const [pickupPoint, setPickupPoint] = useState<GeoPoint | null>(null);
  const [deliveryPoint, setDeliveryPoint] = useState<GeoPoint | null>(null);
  const [currentUserId, setCurrentUserId] = useState("");
  const [favorites, setFavorites] = useState<SavedAddress[]>([]);
  const [loadingFavorites, setLoadingFavorites] = useState(true);
  const [favoriteMessage, setFavoriteMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const pickupReverseRequest = useRef(0);
  const deliveryReverseRequest = useRef(0);

  async function updateMapAddress(
    point: GeoPoint,
    field: "pickup" | "delivery"
  ) {
    const requestId =
      field === "pickup"
        ? ++pickupReverseRequest.current
        : ++deliveryReverseRequest.current;

    if (field === "pickup") {
      setPickupPoint(point);
      setForm((previous) => ({ ...previous, pickup_address: "" }));
    } else {
      setDeliveryPoint(point);
      setForm((previous) => ({ ...previous, delivery_address: "" }));
    }

    try {
      const response = await fetch(
        `https://photon.komoot.io/reverse?lat=${point.lat}&lon=${point.lon}`
      );

      if (!response.ok) {
        throw new Error("Reverse geocoding failed");
      }

      const data = await response.json();
      const feature = data.features?.[0];

      const properties = feature?.properties as
        | Record<string, unknown>
        | undefined;

      const label = properties ? formatAddress(properties) : "";

      const latestRequest =
        field === "pickup"
          ? pickupReverseRequest.current
          : deliveryReverseRequest.current;

      if (requestId !== latestRequest) return;

      if (!label) {
        if (field === "pickup") {
          setPickupPoint(null);
        } else {
          setDeliveryPoint(null);
        }

        setError(
          "Картадан таңдалған нүктенің мекенжайын анықтау мүмкін болмады. Басқа нүктені таңдаңыз."
        );

        return;
      }

      setForm((previous) => ({
        ...previous,
        [field === "pickup" ? "pickup_address" : "delivery_address"]: label,
      }));

      setError("");
    } catch (error) {
      const latestRequest =
        field === "pickup"
          ? pickupReverseRequest.current
          : deliveryReverseRequest.current;

      if (requestId !== latestRequest) return;

      if (field === "pickup") {
        setPickupPoint(null);
      } else {
        setDeliveryPoint(null);
      }

      setError(
        "Мекенжайды картадан анықтау мүмкін болмады. Қайта таңдаңыз."
      );

      console.error(error);
    }
  }

  useEffect(() => {
    let active = true;

    async function loadUserAndFavorites() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        setCurrentUserId("");
        setFavorites([]);
        setLoadingFavorites(false);
        return;
      }

      setCurrentUserId(user.id);

      const { data, error: favoriteError } = await supabase
        .from("saved_addresses")
        .select("id, address, latitude, longitude")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (favoriteError) {
        console.error(favoriteError);
        setFavoriteMessage("Сақталған мекенжайларды жүктеу мүмкін болмады.");
      } else {
        setFavorites((data || []) as SavedAddress[]);
      }

      setLoadingFavorites(false);
    }

    loadUserAndFavorites();

    return () => {
      active = false;
    };
  }, [supabase]);

  function updateField<K extends keyof FormData>(
    key: K,
    value: FormData[K]
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));

    if (key === "pickup_address") {
      setPickupPoint(null);
    }

    if (key === "delivery_address") {
      setDeliveryPoint(null);
    }
  }

  async function toggleFavorite(
    address: string,
    point: GeoPoint | null
  ) {
    if (!currentUserId) {
      setFavoriteMessage("Мекенжайды сақтау үшін жүйеге кіріңіз.");
      return;
    }

    if (!point || !address.trim()) return;

    setFavoriteMessage("");

    const existing = favorites.find(
      (item) =>
        item.address.trim().toLocaleLowerCase() ===
        address.trim().toLocaleLowerCase()
    );

    if (existing) {
      const { error: deleteError } = await supabase
        .from("saved_addresses")
        .delete()
        .eq("id", existing.id)
        .eq("user_id", currentUserId);

      if (deleteError) {
        console.error(deleteError);
        setFavoriteMessage("Мекенжайды өшіру мүмкін болмады.");
        return;
      }

      setFavorites((previous) =>
        previous.filter((item) => item.id !== existing.id)
      );

      setFavoriteMessage("Мекенжай таңдаулылар тізімінен өшірілді.");
      return;
    }

    const { data: inserted, error: insertError } = await supabase
      .from("saved_addresses")
      .insert({
        user_id: currentUserId,
        address: address.trim(),
        latitude: point.lat,
        longitude: point.lon,
      })
      .select("id, address, latitude, longitude")
      .single();

    if (insertError) {
      console.error(insertError);

      setFavoriteMessage(
        insertError.code === "23505"
          ? "Бұл мекенжай таңдаулылар тізімінде бар."
          : "Мекенжайды сақтау мүмкін болмады."
      );

      return;
    }

    setFavorites((previous) => [inserted as SavedAddress, ...previous]);
    setFavoriteMessage("Мекенжай таңдаулылар тізіміне сақталды.");
  }

  function chooseFavorite(
    address: SavedAddress,
    field: "pickup" | "delivery"
  ) {
    const point = {
      lat: Number(address.latitude),
      lon: Number(address.longitude),
    };

    if (field === "pickup") {
      setForm((previous) => ({
        ...previous,
        pickup_address: address.address,
      }));

      setPickupPoint(point);
    } else {
      setForm((previous) => ({
        ...previous,
        delivery_address: address.address,
      }));

      setDeliveryPoint(point);
    }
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setFavoriteMessage("");

    if (!currentUserId) {
      setError("Тапсырыс беру үшін алдымен жүйеге кіріңіз.");
      return;
    }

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
      setError("Жүктің салмағы 2 кг-нан аспауы керек.");
      return;
    }

    if (!form.customer_name.trim()) {
      setError("Аты-жөніңізді енгізіңіз.");
      return;
    }

    const normalizedPhone = form.customer_phone
      .trim()
      .replace(/[\s()-]/g, "");

    if (!/^\+7\d{10}$/.test(normalizedPhone)) {
      setError("Телефон нөмірін +7XXXXXXXXXX форматында енгізіңіз.");
      return;
    }

    if (!form.item_name.trim() || !form.category) {
      setError("Заттың атауы мен санатын толтырыңыз.");
      return;
    }

    const length = Number(form.length_cm);
    const width = Number(form.width_cm);
    const height = Number(form.height_cm);

    if (
      !Number.isFinite(length) ||
      length <= 0 ||
      !Number.isFinite(width) ||
      width <= 0 ||
      !Number.isFinite(height) ||
      height <= 0
    ) {
      setError(
        "Қаптаманың ұзындығы, ені және биіктігі 0-ден үлкен сан болуы керек."
      );
      return;
    }

    if (!price) {
      setError("Жеткізу бағасын есептеу мүмкін болмады.");
      return;
    }

    setLoading(true);

    const orderPayload = {
      user_id: currentUserId,
      customer_name: form.customer_name.trim(),
      customer_phone: normalizedPhone,
      item_name: form.item_name.trim(),
      category: form.category,
      item_description: form.item_description.trim(),
      weight_kg: weight,
      package_type: form.package_type,
      length_cm: length,
      width_cm: width,
      height_cm: height,
      pickup_address: form.pickup_address.trim(),
      delivery_address: form.delivery_address.trim(),
      pickup_lat: pickupPoint.lat,
      pickup_lon: pickupPoint.lon,
      delivery_lat: deliveryPoint.lat,
      delivery_lon: deliveryPoint.lon,
      distance_km: Number(distance.toFixed(2)),
      price,
      status: "Тексерілуде",
    };

const { data: orderData, error: orderError } = await supabase
  .from("orders")
  .insert(orderPayload)
  .select();

setLoading(false);

if (orderError) {
  console.error("SUPABASE ERROR:", orderError);
  console.error("Қате мәліметтері:", {
    message: orderError.message,
    details: orderError.details,
    hint: orderError.hint,
    code: orderError.code,
  });

  setError(`Supabase қатесі: ${orderError.message}`);
  return;
}

console.log("Тапсырыс сәтті сақталды:", orderData);
setSuccess(true);
}

const pickupIsFavorite = favorites.some(
    (item) =>
      item.address.trim().toLocaleLowerCase() ===
      form.pickup_address.trim().toLocaleLowerCase()
  );

  const deliveryIsFavorite = favorites.some(
    (item) =>
      item.address.trim().toLocaleLowerCase() ===
      form.delivery_address.trim().toLocaleLowerCase()
  );

  if (success) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080d18] px-5 py-12 text-white">
        <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#101c2e] p-8 text-center sm:p-10">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-400">
            <CheckCircle2 size={34} />
          </div>

          <h1 className="text-2xl font-bold">Тапсырыс қабылданды!</h1>

          <p className="mt-3 text-sm leading-7 text-slate-400">
            Тапсырысыңыз тексеруге жіберілді. Оның статусын жеке кабинеттен
            бақылай аласыз.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => router.push("/orders")}
              className="flex-1 rounded-xl bg-cyan-400 px-5 py-3.5 text-sm font-bold text-[#071321] transition hover:bg-cyan-300"
            >
              Тапсырыстар тарихы
            </button>

            <button
              type="button"
              onClick={() => router.push("/")}
              className="flex-1 rounded-xl border border-white/10 px-5 py-3.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5"
            >
              Басты бет
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#080d18] text-white">
      <header className="border-b border-white/[0.08] bg-[#0c1423]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="flex items-center gap-2 text-xl font-black tracking-tight"
          >
            Q<span className="text-cyan-400">'</span>FLY
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 sm:px-4"
            >
              <ArrowLeft size={16} />
              <span className="hidden sm:inline">Артқа</span>
            </button>

            <button
              type="button"
              onClick={() => router.push("/profile")}
              className="rounded-xl border border-white/10 px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 sm:px-4"
            >
              Профиль
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-9 sm:py-12">
        <div className="mb-9 max-w-3xl">
          <p className="mb-3 text-xs font-semibold tracking-[0.22em] text-cyan-400">
            Q'FLY DELIVERY SERVICE
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Жеткізуге тапсырыс беру
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-400 sm:text-base">
            Қажетті затыңызды бір мекенжайдан екіншісіне дрон арқылы жеткізіңіз.
            Тапсырыс мәліметтерін толтырып, мекенжайларды картадан таңдаңыз.
          </p>
        </div>

        <div className="mb-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
              <Weight size={19} />
            </div>

            <p className="text-2xl font-bold">2 кг</p>
            <p className="mt-1 text-xs text-slate-500">Максималды салмақ</p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
              <Navigation size={19} />
            </div>

            <p className="text-2xl font-bold">10 км</p>
            <p className="mt-1 text-xs text-slate-500">Максималды қашықтық</p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
              <Wallet size={19} />
            </div>

            <p className="text-2xl font-bold">3 500 ₸</p>
            <p className="mt-1 text-xs text-slate-500">Максималды баға</p>
          </div>
        </div>

        {favoriteMessage && (
          <div className="mb-6 rounded-xl border border-cyan-400/20 bg-cyan-400/[0.06] px-4 py-3 text-sm text-cyan-200">
            {favoriteMessage}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="grid items-start gap-6 lg:grid-cols-[1fr_350px]"
        >
          <div className="space-y-6">
            <section className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5 sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                  <User size={19} />
                </div>

                <div>
                  <h2 className="font-semibold">Жеке мәліметтер</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Тапсырыс беруші туралы ақпарат
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Аты-жөніңіз *
                  </label>

                  <input
                    value={form.customer_name}
                    onChange={(event) =>
                      updateField("customer_name", event.target.value)
                    }
                    placeholder="Аты-жөніңіз"
                    className="w-full rounded-xl border border-white/10 bg-[#0b1524] px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Телефон нөмірі *
                  </label>

                  <div className="relative">
                    <Phone
                      size={17}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                    />

                    <input
                      value={form.customer_phone}
                      onChange={(event) =>
                        updateField("customer_phone", event.target.value)
                      }
                      placeholder="+7XXXXXXXXXX"
                      type="tel"
                      className="w-full rounded-xl border border-white/10 bg-[#0b1524] py-3.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5 sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                  <Package size={19} />
                </div>

                <div>
                  <h2 className="font-semibold">Жүк туралы ақпарат</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Жеткізілетін заттың сипаттамасы
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Заттың атауы *
                  </label>

                  <input
                    value={form.item_name}
                    onChange={(event) =>
                      updateField("item_name", event.target.value)
                    }
                    placeholder="Мысалы: Үй кілті"
                    className="w-full rounded-xl border border-white/10 bg-[#0b1524] px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Санаты *
                  </label>

                  <select
                    value={form.category}
                    onChange={(event) =>
                      updateField("category", event.target.value)
                    }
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
                  <label className="mb-2 block text-sm text-slate-300">
                    Қосымша сипаттама
                  </label>

                  <textarea
                    value={form.item_description}
                    onChange={(event) =>
                      updateField("item_description", event.target.value)
                    }
                    rows={3}
                    placeholder="Зат туралы қосымша ақпарат..."
                    className="w-full resize-none rounded-xl border border-white/10 bg-[#0b1524] px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Салмағы (кг) *
                  </label>

                  <input
                    type="number"
                    min="0.1"
                    max="2"
                    step="0.1"
                    value={form.weight_kg}
                    onChange={(event) =>
                      updateField("weight_kg", event.target.value)
                    }
                    placeholder="Мысалы: 1.5"
                    className="w-full rounded-xl border border-white/10 bg-[#0b1524] px-4 py-3.5 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
                  />

                  <p className="mt-1.5 text-xs text-slate-500">
                    Ең жоғары салмақ — 2 кг
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-300">
                    Қаптама түрі *
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => updateField("package_type", "box")}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3.5 text-sm transition ${
                        form.package_type === "box"
                          ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-300"
                          : "border-white/10 bg-[#0b1524] text-slate-400"
                      }`}
                    >
                      <Box size={16} />
                      Қорап
                    </button>

                    <button
                      type="button"
                      onClick={() => updateField("package_type", "bag")}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3.5 text-sm transition ${
                        form.package_type === "bag"
                          ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-300"
                          : "border-white/10 bg-[#0b1524] text-slate-400"
                      }`}
                    >
                      <ShoppingBag size={16} />
                      Сөмке
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <label className="mb-3 flex items-center gap-2 text-sm text-slate-300">
                  <Ruler size={16} className="text-cyan-400" />
                  Қаптаманың өлшемдері (см) *
                </label>

                <div className="grid grid-cols-3 gap-3">
                  {(
                    [
                      ["length_cm", "Ұзындығы"],
                      ["width_cm", "Ені"],
                      ["height_cm", "Биіктігі"],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key}>
                      <label className="mb-2 block text-xs text-slate-500">
                        {label}
                      </label>

                      <input
                        type="number"
                        min="1"
                        step="any"
                        value={form[key]}
                        onChange={(event) =>
                          updateField(key, event.target.value)
                        }
                        placeholder="см"
                        className="w-full rounded-xl border border-white/10 bg-[#0b1524] px-3 py-3 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5 sm:p-7">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                  <MapPin size={19} />
                </div>

                <div>
                  <h2 className="font-semibold">Жеткізу мекенжайлары</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Астана қаласындағы мекенжайларды таңдаңыз
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <AddressField
                  label="Алып кету мекенжайы"
                  number="01"
                  value={form.pickup_address}
                  onChange={(value) => updateField("pickup_address", value)}
                  onSelect={(suggestion) => {
                    setForm((previous) => ({
                      ...previous,
                      pickup_address: suggestion.label,
                    }));

                    setPickupPoint({
                      lat: suggestion.lat,
                      lon: suggestion.lon,
                    });
                  }}
                  selected={Boolean(pickupPoint)}
                  placeholder="Мекенжайды енгізіңіз..."
                  isFavorite={pickupIsFavorite}
                  onToggleFavorite={() =>
                    toggleFavorite(form.pickup_address, pickupPoint)
                  }
                  favorites={favorites}
                  onChooseFavorite={(address) =>
                    chooseFavorite(address, "pickup")
                  }
                />

                <AddressField
                  label="Жеткізу мекенжайы"
                  number="02"
                  value={form.delivery_address}
                  onChange={(value) => updateField("delivery_address", value)}
                  onSelect={(suggestion) => {
                    setForm((previous) => ({
                      ...previous,
                      delivery_address: suggestion.label,
                    }));

                    setDeliveryPoint({
                      lat: suggestion.lat,
                      lon: suggestion.lon,
                    });
                  }}
                  selected={Boolean(deliveryPoint)}
                  placeholder="Жеткізу мекенжайын енгізіңіз..."
                  isFavorite={deliveryIsFavorite}
                  onToggleFavorite={() =>
                    toggleFavorite(form.delivery_address, deliveryPoint)
                  }
                  favorites={favorites}
                  onChooseFavorite={(address) =>
                    chooseFavorite(address, "delivery")
                  }
                />
              </div>

              {loadingFavorites && (
                <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 size={14} className="animate-spin" />
                  Таңдаулы мекенжайлар жүктелуде...
                </p>
              )}

              {favorites.length === 0 && !loadingFavorites && (
                <p className="mt-4 text-xs leading-5 text-slate-500">
                  Сақталған мекенжайларыңыз әзірге жоқ. Мекенжайды картадан
                  таңдағаннан кейін жүрекшені басып сақтай аласыз.
                </p>
              )}
            </section>

            <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5 sm:p-7">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                  <Navigation size={19} />
                </div>

                <div>
                  <h2 className="font-semibold">Жеткізу картасы</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Таңдалған нүктелер картада көрсетіледі
                  </p>
                </div>
              </div>

              <div className="h-[320px] overflow-hidden rounded-xl border border-white/10">
                <DeliveryMap
                  pickup={pickupPoint}
                  delivery={deliveryPoint}
                  onPickupChange={(point: GeoPoint) => {
                    void updateMapAddress(point, "pickup");
                  }}
                  onDeliveryChange={(point: GeoPoint) => {
                    void updateMapAddress(point, "delivery");
                  }}
                />
              </div>
            </section>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-6">
            <div className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5 sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                  <Wallet size={19} />
                </div>

                <div>
                  <h2 className="font-semibold">Жеткізу құны</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Автоматты есептеу
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-400">Қашықтық</span>

                  <span className="font-semibold text-white">
                    {distance !== null
                      ? `${distance.toFixed(2)} км`
                      : "Есептелмеді"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-400">Салмақ</span>

                  <span className="font-semibold text-white">
                    {weight > 0 ? `${weight} кг` : "—"}
                  </span>
                </div>

                <div className="border-t border-white/[0.08] pt-4">
                  <p className="text-xs text-slate-500">Жалпы құны</p>

                  <p className="mt-1 text-3xl font-bold tracking-tight text-cyan-300">
                    {price !== null
                      ? `${price.toLocaleString("ru-RU")} ₸`
                      : "— ₸"}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.05] p-3.5">
                <div className="flex items-start gap-2.5">
                  <Info
                    size={16}
                    className="mt-0.5 shrink-0 text-cyan-300"
                  />

                  <p className="text-xs leading-5 text-slate-400">
                    Баға жүктің салмағы мен арақашықтығына байланысты
                    есептеледі. Ең жоғары баға — 3 500 ₸.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#101c2e] p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <ShieldCheck size={18} className="text-emerald-400" />
                <h3 className="text-sm font-semibold">Жеткізу шарттары</h3>
              </div>

              <ul className="space-y-3 text-xs leading-5 text-slate-400">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    size={15}
                    className="mt-0.5 shrink-0 text-emerald-400"
                  />
                  Тек ұмыт қалған тұрмыстық заттарды жеткізу
                </li>

                <li className="flex items-start gap-2">
                  <CheckCircle2
                    size={15}
                    className="mt-0.5 shrink-0 text-emerald-400"
                  />
                  Жүктің салмағы 2 кг-нан аспауы керек
                </li>

                <li className="flex items-start gap-2">
                  <CheckCircle2
                    size={15}
                    className="mt-0.5 shrink-0 text-emerald-400"
                  />
                  Жеткізу арақашықтығы 10 км-ге дейін
                </li>

                <li className="flex items-start gap-2">
                  <CheckCircle2
                    size={15}
                    className="mt-0.5 shrink-0 text-emerald-400"
                  />
                  Мекенжай картадан таңдалуы қажет
                </li>
              </ul>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.07] p-4 text-sm leading-6 text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-4 text-sm font-bold text-[#071321] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Жіберілуде...
                </>
              ) : (
                <>
                  Тапсырыс беру
                  <ArrowRight size={18} />
                </>
              )}
            </button>

            <p className="text-center text-xs leading-5 text-slate-600">
              Тапсырысты жіберу арқылы енгізілген мәліметтердің дұрыстығын
              растайсыз.
            </p>
          </aside>
        </form>
      </section>
    </main>
  );
}