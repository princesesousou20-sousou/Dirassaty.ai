import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Fixed redirect target only — no user-supplied "next" param (prevents open redirect).
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (searchParams.get("consent") === "1") {
        await supabase.from("profiles").update({ privacy_consent_at: new Date().toISOString() })
          .eq("id", data.user.id).is("privacy_consent_at", null);
      }
      return NextResponse.redirect(`${origin}/settings`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=1`);
}
