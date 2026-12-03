import { NextResponse } from "next/server";
import { buildAccountExport } from "@/features/account/server/export";
import { writeAuditLog } from "@/server/audit";
import { getSessionUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

/** GET /api/account/export — download all of the signed-in member's data (UK GDPR Art. 15/20). */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  try {
    const supabase = await createSupabaseServerClient();
    const data = await buildAccountExport(supabase, user);
    await writeAuditLog({ actorId: user.id, action: "account.exported", entity: "user", entityId: user.id });
    const filename = `myhealing-export-${data.exportedAt.slice(0, 10)}.json`;
    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[account] export failed", err);
    return NextResponse.json({ error: "Export failed. Please try again." }, { status: 500 });
  }
}
