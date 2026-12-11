"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LEVELS, STREAMS } from "@/lib/education";

// Server-side validation: never trust form values; RLS also limits the update to the caller's row.
export async function saveProfile(f: FormData) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login");

  const name = String(f.get("display_name") ?? "").replace(/[<>]/g, "").trim().slice(0, 40);
  const lvl = String(f.get("level") ?? "");
  const stream = String(f.get("stream") ?? "");
  const lang = String(f.get("ui_lang") ?? "ar");
  if ((lvl && !LEVELS.some((l) => l.v === lvl)) || (stream && !STREAMS.includes(stream)) || !["ar", "fr", "en"].includes(lang)) {
    redirect("/settings?s=err");
  }

  const [stage, level] = lvl ? lvl.split("-") : [null, null];
  const patch: Record<string, unknown> = {
    display_name: name || null, stage, level: level ? Number(level) : null,
    stream: stage === "secondary" && stream ? stream : null, ui_lang: lang,
  };
  if (f.get("consent") === "on") patch.privacy_consent_at = new Date().toISOString();

  const { error } = await sb.from("profiles").update(patch).eq("id", user.id);
  redirect(`/settings?s=${error ? "err" : "ok"}`);
}
