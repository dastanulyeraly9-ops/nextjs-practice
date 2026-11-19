
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const cookieStore = await cookies();

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return NextResponse.json(
        { error: "Supabase сервер параметрлері табылмады." },
        { status: 500 }
      );
    }

    const supabase = createServerClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => {
                cookieStore.set(name, value, options);
              });
            } catch {
              // Cookie жаңарту мүмкін болмаған жағдайда сұраныс жалғасады.
            }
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
        { error: "Авторизация қажет." },
        { status: 401 }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data: adminProfile, error: profileError } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError || adminProfile?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Бұл бөлімге тек әкімші кіре алады." },
        { status: 403 }
      );
    }

    const [
      usersCountResult,
      moderatorsCountResult,
      adminsCountResult,
      ordersCountResult,
      dronesCountResult,
      profilesResult,
      ordersResult,
      dronesResult,
    ] = await Promise.all([
      adminClient
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "USER"),

      adminClient
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "MODERATOR"),

      adminClient
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "ADMIN"),

      adminClient
        .from("orders")
        .select("id", { count: "exact", head: true }),

      adminClient
        .from("drones")
        .select("id", { count: "exact", head: true }),

      adminClient
        .from("profiles")
        .select("role, created_at")
        .order("created_at", { ascending: false })
        .range(0, 9999),

      adminClient
        .from("orders")
        .select("created_at, status, price")
        .order("created_at", { ascending: false })
        .range(0, 9999),

      adminClient
        .from("drones")
        .select("status, battery_percent")
        .range(0, 9999),
    ]);

    const results = [
      usersCountResult,
      moderatorsCountResult,
      adminsCountResult,
      ordersCountResult,
      dronesCountResult,
      profilesResult,
      ordersResult,
      dronesResult,
    ];

    const failedResult = results.find((result) => result.error);

    if (failedResult?.error) {
      console.error("Analytics query error:", failedResult.error);

      return NextResponse.json(
        { error: "Аналитика деректерін жүктеу мүмкін болмады." },
        { status: 500 }
      );
    }

    const orders = ordersResult.data || [];
    const profiles = profilesResult.data || [];
    const drones = dronesResult.data || [];

    const validPrices = orders
      .map((order) => Number(order.price))
      .filter((price) => Number.isFinite(price) && price > 0);

    const totalOrderValue = validPrices.reduce(
      (sum, price) => sum + price,
      0
    );

    const averageOrderValue =
      validPrices.length > 0
        ? totalOrderValue / validPrices.length
        : 0;

    const droneBatteryValues = drones
      .map((drone) => Number(drone.battery_percent))
      .filter(
        (battery) =>
          Number.isFinite(battery) && battery >= 0 && battery <= 100
      );

    const averageBattery =
      droneBatteryValues.length > 0
        ? droneBatteryValues.reduce((sum, value) => sum + value, 0) /
          droneBatteryValues.length
        : null;

    return NextResponse.json(
      {
        metrics: {
          users: usersCountResult.count ?? 0,
          moderators: moderatorsCountResult.count ?? 0,
          admins: adminsCountResult.count ?? 0,
          orders: ordersCountResult.count ?? 0,
          drones: dronesCountResult.count ?? 0,
          totalOrderValue,
          averageOrderValue,
          pricedOrders: validPrices.length,
          averageBattery,
        },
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
      { error: "Серверде күтпеген қате пайда болды." },
      { status: 500 }
    );
  }
}
