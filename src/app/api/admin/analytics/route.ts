
import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const adminClient = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

function getAstanaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Almaty",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function GET(request: NextRequest) {
  try {
    // Пайдаланушыны тексеру
    const supabase = createServerClient(
      supabaseUrl,
      supabaseKey,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => {
              request.cookies.set(name, value);
            });
          },
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Авторизация қажет" },
        { status: 401 }
      );
    }

    // Әкімші рөлін тексеру
    const { data: profile, error: profileError } =
      await adminClient
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (profileError || profile?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Қолжетімділік жоқ" },
        { status: 403 }
      );
    }

    // Базадан статистиканы алу
    const [
      usersCount,
      moderatorsCount,
      adminsCount,
      ordersCount,
      dronesCount,
      profilesResult,
      ordersResult,
      dronesResult,
    ] = await Promise.all([
      adminClient
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "USER"),

      adminClient
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "MODERATOR"),

      adminClient
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "ADMIN"),

      adminClient
        .from("orders")
        .select("*", { count: "exact", head: true }),

      adminClient
        .from("drones")
        .select("*", { count: "exact", head: true }),

      adminClient
        .from("profiles")
        .select("role, created_at")
        .range(0, 9999),

      adminClient
        .from("orders")
        .select("created_at, status, price")
        .range(0, 9999),

      adminClient
        .from("drones")
        .select("status, battery_percent")
        .range(0, 9999),
    ]);

    const queryErrors = [
      usersCount.error,
      moderatorsCount.error,
      adminsCount.error,
      ordersCount.error,
      dronesCount.error,
      profilesResult.error,
      ordersResult.error,
      dronesResult.error,
    ].filter(Boolean);

    if (queryErrors.length > 0) {
      console.error("Analytics query error:", queryErrors);

      return NextResponse.json(
        { error: "Аналитика деректерін алу мүмкін болмады" },
        { status: 500 }
      );
    }

    const profiles = profilesResult.data ?? [];
    const orders = ordersResult.data ?? [];
    const drones = dronesResult.data ?? [];

    // Қаржылық көрсеткіштер
    const pricedOrders = orders.filter(
      (order) =>
        Number.isFinite(Number(order.price)) &&
        Number(order.price) > 0
    );

    const totalOrderValue = pricedOrders.reduce(
      (sum, order) => sum + Number(order.price),
      0
    );

    const averageOrderValue =
      pricedOrders.length > 0
        ? totalOrderValue / pricedOrders.length
        : 0;

    // Орташа батарея қуаты
    const batteryValues = drones
      .map((drone) => Number(drone.battery_percent))
      .filter((value) => Number.isFinite(value));

    const averageBattery =
      batteryValues.length > 0
        ? batteryValues.reduce((sum, value) => sum + value, 0) /
          batteryValues.length
        : 0;

    // Тапсырыс статустары
    const orderStatuses: Record<string, number> = {};

    orders.forEach((order) => {
      const status = order.status || "Белгісіз";

      orderStatuses[status] =
        (orderStatuses[status] || 0) + 1;
    });

    // Дрон статустары
    const droneStatuses: Record<string, number> = {};

    drones.forEach((drone) => {
      const status = drone.status || "Белгісіз";

      droneStatuses[status] =
        (droneStatuses[status] || 0) + 1;
    });

    // Жалпы көрсеткіштер
    const metrics = {
      users: usersCount.count ?? 0,
      moderators: moderatorsCount.count ?? 0,
      admins: adminsCount.count ?? 0,
      orders: ordersCount.count ?? 0,
      drones: dronesCount.count ?? 0,
      totalOrderValue,
      averageOrderValue,
      pricedOrders: pricedOrders.length,
      averageBattery,
    };

    // Күнделікті аналитиканы Supabase-ке сақтау
    const snapshotDate = getAstanaDate();

    const { error: snapshotError } = await adminClient
      .from("analytics_snapshots")
      .upsert(
        {
          snapshot_date: snapshotDate,
          total_users: metrics.users,
          total_moderators: metrics.moderators,
          total_admins: metrics.admins,
          total_orders: metrics.orders,
          total_drones: metrics.drones,
          total_order_value: totalOrderValue,
          average_order_value: averageOrderValue,
          average_battery: averageBattery,
          order_statuses: orderStatuses,
          drone_statuses: droneStatuses,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "snapshot_date",
        }
      );

    if (snapshotError) {
      console.error("Analytics snapshot save error:", snapshotError);

      return NextResponse.json(
        { error: "Аналитиканы базаға сақтау мүмкін болмады" },
        { status: 500 }
      );
    }

    // Қазіргі аналитика бетіне бұрынғы форматта жауап қайтару
    return NextResponse.json(
      {
        metrics,
        profiles,
        orders,
        drones,
        generatedAt: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Analytics API error:", error);

    return NextResponse.json(
      { error: "Сервер қатесі" },
      { status: 500 }
    );
  }
}
