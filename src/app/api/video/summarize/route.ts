import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase";
import { resolveCellAccess } from "@/lib/cellAccess";

export const dynamic = "force-dynamic";

async function authenticate(req: NextRequest) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
  if (!token || !url || !anon) return null;
  const client = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await client.auth.getUser(token);
  return data.user;
}

async function callGemini(prompt: string): Promise<string | null> {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return null;
  const models = Array.from(new Set([
    process.env.GEMINI_MODEL?.trim(),
    "gemini-2.5-flash",
    "gemini-2.0-flash",
  ].filter((value): value is string => Boolean(value))));
  for (const model of models) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3, responseMimeType: "text/plain" },
          }),
        }
      );
      clearTimeout(timeout);
      if (!response.ok) continue;
      const payload = await response.json();
      const text =
        payload?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text === "string" && text.trim()) return text.trim();
    } catch {
      // Try the next configured Gemini model.
    }
  }
  return null;
}

function fallbackSummary(opts: {
  callNotes: string;
  transcriptText: string;
  quoteTitle: string;
  quoteAmountUsd: number | null;
  durationSec: number;
}) {
  const source = `${opts.callNotes}\n${opts.transcriptText}`.trim();
  const duration = `${Math.floor(opts.durationSec / 60)}m ${opts.durationSec % 60}s`;
  return [
    "EXECUTIVE SUMMARY",
    source
      ? `Consultation lasted ${duration}. The conversation covered ${source.replace(/\s+/g, " ").slice(0, 500)}`
      : `Consultation lasted ${duration}. No detailed live notes or transcript were captured.`,
    "",
    "KEY PAIN POINTS & SCOPE",
    opts.callNotes || opts.transcriptText || "No explicit pain points or scope were captured.",
    "",
    "PRICING / OFFER DISCUSSED",
    opts.quoteTitle
      ? `${opts.quoteTitle}${typeof opts.quoteAmountUsd === "number" ? ` - $${opts.quoteAmountUsd.toFixed(2)}` : ""}`
      : "No quoted offer was recorded.",
    "",
    "ACTION ITEMS & NEXT STEPS",
    "- Review the live notes and confirm scope.",
    "- Send or confirm the written estimate.",
    "- Schedule the next follow-up.",
  ].join("\n");
}

export async function POST(req: NextRequest) {
  const user = await authenticate(req);
  if (!user) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "Supabase unavailable" }, { status: 500 });
  const body = await req.json().catch(() => ({}));
  const slug = String(body.slug || "").trim();
  const callNotes = String(body.callNotes || "").trim();
  const transcriptText = String(body.transcriptText || "").trim();
  const durationSec = Math.max(0, Number(body.durationSec || 0));
  const generateSummary = body.generateSummary !== false;
  if (!slug) return NextResponse.json({ ok: false, error: "slug is required" }, { status: 400 });

  const { data: room } = await admin
    .from("video_consult_rooms")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!room) return NextResponse.json({ ok: false, error: "Room not found" }, { status: 404 });

  const access = await resolveCellAccess(user.id, user.email || null, String(room.workspace_id));
  if (!access.authorized || access.role === "client_viewer") {
    return NextResponse.json({ ok: false, error: "Only host reps or owners can summarize calls" }, { status: 403 });
  }

  const quoteTitle = String(room.quote_title || "").trim();
  const quoteAmountUsd =
    typeof room.quote_amount_usd === "number"
      ? room.quote_amount_usd
      : room.quote_amount_usd
        ? Number(room.quote_amount_usd)
        : null;

  const prompt = [
    "Create a crisp sales consultation summary in this exact structure:",
    "EXECUTIVE SUMMARY",
    "KEY PAIN POINTS & SCOPE",
    "PRICING / OFFER DISCUSSED",
    "ACTION ITEMS & NEXT STEPS",
    "",
    `Call duration: ${durationSec} seconds`,
    `Quoted title: ${quoteTitle || "None"}`,
    `Quoted amount: ${typeof quoteAmountUsd === "number" ? `$${quoteAmountUsd.toFixed(2)}` : "None"}`,
    `Live call notes:\n${callNotes || "None"}`,
    `Live transcript:\n${transcriptText || "None"}`,
  ].join("\n");
  const aiSummary = generateSummary
    ? ((await callGemini(prompt)) ||
      fallbackSummary({ callNotes, transcriptText, quoteTitle, quoteAmountUsd, durationSec }))
    : `MANUAL CALL NOTES\n${callNotes || "No manual call notes captured."}`;

  await admin
    .from("video_consult_rooms")
    .update({
      call_notes: callNotes,
      transcript_text: transcriptText,
      ai_summary: aiSummary,
      duration_sec: durationSec,
      updated_at: new Date().toISOString(),
    })
    .eq("slug", slug);

  let prospectId = String(room.prospect_id || "").trim();
  if (!prospectId && room.prospect_phone) {
    const digits = String(room.prospect_phone).replace(/\D/g, "");
    const { data: matched } = await admin
      .from("cell_prospects")
      .select("id")
      .eq("workspace_id", String(room.workspace_id))
      .or(`phone.eq.${room.prospect_phone},phone_e164.eq.${digits.length === 10 ? `+1${digits}` : room.prospect_phone}`)
      .limit(1)
      .maybeSingle();
    if (matched?.id) prospectId = String(matched.id);
  }

  if (prospectId) {
    const iso = new Date().toISOString();
    await admin.from("cell_prospect_notes").insert({
      workspace_id: String(room.workspace_id),
      prospect_id: prospectId,
      owner_id: String(room.created_by || access.effectiveOwnerId),
      author: "Voicel AI",
      channel: "VIDEO",
      body: `[VIDEO AI SUMMARY]\n${aiSummary}`,
      pinned: false,
      created_at: iso,
    });
    await admin.from("cell_prospect_notes").insert({
      workspace_id: String(room.workspace_id),
      prospect_id: prospectId,
      owner_id: String(room.created_by || access.effectiveOwnerId),
      author: "Arnold",
      channel: "CALL NOTES",
      body: `[CALL NOTES]\n${callNotes || "No manual call notes captured."}`,
      pinned: false,
      created_at: iso,
    });
    await admin
      .from("cell_prospects")
      .update({
        notes: aiSummary,
        last_channel_touched: "VIDEO",
        last_call_at: iso,
        updated_at: iso,
      })
      .eq("id", prospectId)
      .eq("workspace_id", String(room.workspace_id));
  }

  return NextResponse.json({ ok: true, aiSummary, prospectId: prospectId || null });
}
