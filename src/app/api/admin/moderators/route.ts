
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

function getAdminClient() {
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function authorizeAdmin() {
  if (!supabaseUrl || !supabasePublishableKey || !serviceRoleKey) {
    return {
      admin: null,
      response: NextResponse.json(
        { error: "Сервер конфигурациясы толық емес." },
        { status: 500 }
      ),
    };
  }

  const cookieStore = await cookies();

  const supabase = createServerClient(
    supabaseUrl,
    supabasePublishableKey,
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
            // Cookie өзгертуге рұқсат болмауы мүмкін.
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
    return {
      admin: null,
      response: NextResponse.json(
        { error: "Алдымен жүйеге кіріңіз." },
        { status: 401 }
      ),
    };
  }

  const admin = getAdminClient();

  const { data: profile, error } = await admin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (error || profile?.role !== "ADMIN") {
    return {
      admin: null,
      response: NextResponse.json(
        { error: "Бұл әрекетке рұқсатыңыз жоқ." },
        { status: 403 }
      ),
    };
  }

  return { admin, response: null };
}

// Модераторлар тізімін алу
export async function GET() {
  const auth = await authorizeAdmin();

  if (auth.response) return auth.response;

  const { data, error } = await auth.admin!
    .from("profiles")
    .select("id, full_name, email, phone, role, created_at")
    .eq("role", "MODERATOR")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Модераторлар тізімін жүктеу мүмкін болмады." },
      { status: 500 }
    );
  }

  return NextResponse.json({ moderators: data || [] });
}

// Жаңа модератор аккаунтын құру
export async function POST(request: Request) {
  const auth = await authorizeAdmin();

  if (auth.response) return auth.response;

  try {
    const body = await request.json();

    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");

    if (!fullName || !email || !phone || !password) {
      return NextResponse.json(
        { error: "Барлық өрістерді толтырыңыз." },
        { status: 400 }
      );
    }

    if (!/^\+7\d{10}$/.test(phone)) {
      return NextResponse.json(
        { error: "Телефон +7XXXXXXXXXX форматында болуы керек." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Құпиясөз кемінде 8 таңбадан тұруы керек." },
        { status: 400 }
      );
    }

    const { data: created, error: createError } =
      await auth.admin!.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          phone,
        },
      });

    if (createError || !created.user) {
      return NextResponse.json(
        {
          error:
            createError?.message || "Аккаунт жасау мүмкін болмады.",
        },
        { status: 400 }
      );
    }

    const { error: profileError } = await auth.admin!
      .from("profiles")
      .upsert(
        {
          id: created.user.id,
          full_name: fullName,
          email,
          phone,
          role: "MODERATOR",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (profileError) {
      await auth.admin!.auth.admin.deleteUser(created.user.id);

      return NextResponse.json(
        { error: "Модератор профілін сақтау мүмкін болмады." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: "Модератор аккаунты сәтті құрылды.",
    });
  } catch {
    return NextResponse.json(
      { error: "Серверде қате пайда болды." },
      { status: 500 }
    );
  }
}

// Модераторлық рөлді алып тастау, бірақ аккаунтты сақтау
export async function PATCH(request: Request) {
  const auth = await authorizeAdmin();

  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();

    if (!id) {
      return NextResponse.json(
        { error: "Модератор ID көрсетілмеген." },
        { status: 400 }
      );
    }

    const { data: moderator, error: findError } = await auth.admin!
      .from("profiles")
      .select("id, role")
      .eq("id", id)
      .maybeSingle();

    if (findError || !moderator || moderator.role !== "MODERATOR") {
      return NextResponse.json(
        { error: "Модератор табылмады." },
        { status: 404 }
      );
    }

    const { error: updateError } = await auth.admin!
      .from("profiles")
      .update({
        role: "USER",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) {
      return NextResponse.json(
        { error: "Модератор рөлін өзгерту мүмкін болмады." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: "Модераторлық рөлі алынды. Аккаунт сақталды.",
    });
  } catch {
    return NextResponse.json(
      { error: "Серверде қате пайда болды." },
      { status: 500 }
    );
  }
}
