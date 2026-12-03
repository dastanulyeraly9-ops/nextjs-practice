
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const responseCookies: {
    name: string;
    value: string;
    options?: any;
  }[] = [];

  function jsonResponse(data: unknown, status = 200) {
    const response = NextResponse.json(data, {
      status,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });

    responseCookies.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options);
    });

    return response;
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return jsonResponse(
        { error: "Supabase сервер параметрлері табылмады." },
        500
      );
    }

    const supabase = createServerClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              responseCookies.push({ name, value, options });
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
      return jsonResponse(
        { error: "Авторизация қажет." },
        401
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
      return jsonResponse(
        { error: "Бұл бөлімге тек әкімші кіре алады." },
        403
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

      return jsonResponse(
        { error: "Аналитика деректерін жүктеу мүмкін болмады." },
        500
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

    return jsonResponse({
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
    });
  } catch (error) {
    console.error("Analytics API error:", error);

    return jsonResponse(
      { error: "Серверде күтпеген қате пайда болды." },
      500
    );
  }
}
