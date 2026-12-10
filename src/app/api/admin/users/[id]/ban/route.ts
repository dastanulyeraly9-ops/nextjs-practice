
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { action } = await request.json();

    if (!id || !["block", "unblock"].includes(action)) {
      return NextResponse.json(
        { error: "Сұраныс дұрыс емес." },
        { status: 400 }
      );
    }

    // Қазіргі авторизацияланған пайдаланушыны тексеру
    const supabase = await createClient();
    const {
      data: { user: currentUser },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !currentUser) {
      return NextResponse.json(
        { error: "Авторизация қажет." },
        { status: 401 }
      );
    }

    // Әрекетті тек ADMIN орындай алады
    const { data: currentProfile, error: currentProfileError } =
      await supabase
        .from("profiles")
        .select("role, account_status")
        .eq("id", currentUser.id)
        .single();

    if (
      currentProfileError ||
      currentProfile?.role !== "ADMIN" ||
      currentProfile?.account_status === "BLOCKED"
    ) {
      return NextResponse.json(
        { error: "Бұл әрекетке рұқсатыңыз жоқ." },
        { status: 403 }
      );
    }

    // Өзін-өзі бұғаттауға жол бермеу
    if (id === currentUser.id) {
      return NextResponse.json(
        { error: "Өз аккаунтыңызды бұғаттай алмайсыз." },
        { status: 403 }
      );
    }

    const admin = createAdminClient();

    // Мақсатты аккаунтты тексеру
    const { data: targetProfile, error: targetError } = await admin
      .from("profiles")
      .select("id, role, account_status")
      .eq("id", id)
      .single();

    if (targetError || !targetProfile) {
      return NextResponse.json(
        { error: "Аккаунт табылмады." },
        { status: 404 }
      );
    }

    // Үш рөлдің барлығына рұқсат
    if (!["USER", "MODERATOR", "ADMIN"].includes(targetProfile.role)) {
      return NextResponse.json(
        { error: "Аккаунт рөлі белгісіз." },
        { status: 400 }
      );
    }

    if (action === "block") {
      // Supabase Auth арқылы бұғаттау
      const { error: banError } = await admin.auth.admin.updateUserById(
        id,
        { ban_duration: "876000h" }
      );

      if (banError) throw banError;

      // profiles кестесінде күйін сақтау
      const { error: updateError } = await admin
        .from("profiles")
        .update({ account_status: "BLOCKED" })
        .eq("id", id);

      if (updateError) {
        // Кестеге жазу сәтсіз болса, Auth бұғаттауын кері қайтарамыз
        await admin.auth.admin.updateUserById(id, {
          ban_duration: "none",
        });
        throw updateError;
      }
    }

    if (action === "unblock") {
      const { error: unbanError } = await admin.auth.admin.updateUserById(
        id,
        { ban_duration: "none" }
      );

      if (unbanError) throw unbanError;

      const { error: updateError } = await admin
        .from("profiles")
        .update({ account_status: "ACTIVE" })
        .eq("id", id);

      if (updateError) {
        // Күй жаңартылмаса, қайта бұғаттаймыз
        await admin.auth.admin.updateUserById(id, {
          ban_duration: "876000h",
        });
        throw updateError;
      }
    }

    return NextResponse.json({
      success: true,
      message:
        action === "block"
          ? "Аккаунт бұғатталды."
          : "Аккаунт бұғаттан шығарылды.",
    });
  } catch (error) {
    console.error("Account block error:", error);

    return NextResponse.json(
      { error: "Аккаунт күйін өзгерту мүмкін болмады." },
      { status: 500 }
    );
  }
}
