import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, normalizeToE164, formatUsPhone } from "@/lib/supabase";
import { notifyUserTelegram, escapeTelegramHtml } from "@/lib/telegram";

export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (String(body.website || "").trim()) {
    return NextResponse.json({ ok: true, accepted: true });
  }
  const slug = String(body.slug || "").trim().toLowerCase();
  const name = String(body.name || "").trim().slice(0, 120);
  const phone = String(body.phone || "").trim().slice(0, 40);
  const email = String(body.email || "").trim().slice(0, 180);
  const serviceNeeded = String(body.serviceNeeded || "").trim().slice(0, 240);
  const notes = String(body.notes || "").trim().slice(0, 2000);

  if (!/^[a-z0-9-]+$/.test(slug) || name.length < 2 || phone.replace(/\D/g, "").length < 10) {
    return NextResponse.json({ ok: false, error: "Please provide a valid name and phone number." }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ ok: false, error: "Supabase unavailable" }, { status: 500 });
  const { data: site } = await admin
    .from("cell_landing_pages")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (!site) return NextResponse.json({ ok: false, error: "This website is not available." }, { status: 404 });

  const phoneE164 = normalizeToE164(phone);
  let prospectId: string | null = null;
  if (phoneE164) {
    const { data: existing } = await admin
      .from("cell_prospects")
      .select("id")
      .eq("workspace_id", site.workspace_id)
      .eq("phone_e164", phoneE164)
      .maybeSingle();
    prospectId = existing?.id ? String(existing.id) : null;
  }

  if (prospectId) {
    await admin
      .from("cell_prospects")
      .update({
        name,
        phone: formatUsPhone(phone),
        phone_e164: phoneE164,
        email,
        status: "New",
        campaign: "Website Lead",
        list_name: `Site Leads · ${site.business_name}`,
        next_step: "Respond to website inquiry",
        last_call_at: "Just now",
        last_call_outcome: "Website Form Lead",
        notes: `[WEBSITE FORM LEAD] ${serviceNeeded}${notes ? ` — ${notes}` : ""}`,
      })
      .eq("id", prospectId);
  } else {
    const { data: prospect } = await admin
      .from("cell_prospects")
      .insert({
        workspace_id: site.workspace_id,
        owner_id: site.owner_id,
        client_ref_id: `site-${site.id}-${Date.now()}`,
        name,
        company: site.business_name,
        phone: formatUsPhone(phone),
        phone_e164: phoneE164,
        email,
        status: "New",
        campaign: "Website Lead",
        list_name: `Site Leads · ${site.business_name}`,
        next_step: "Respond to website inquiry",
        last_call_at: "Just now",
        last_call_outcome: "Website Form Lead",
        notes: `[WEBSITE FORM LEAD] ${serviceNeeded}${notes ? ` — ${notes}` : ""}`,
        tags: ["Website Lead", site.business_name],
      })
      .select("id")
      .maybeSingle();
    prospectId = prospect?.id ? String(prospect.id) : null;
  }

  if (prospectId) {
    await admin.from("cell_prospect_notes").insert({
      workspace_id: site.workspace_id,
      prospect_id: prospectId,
      owner_id: site.owner_id,
      author: "Voicel Hosted Site",
      channel: "WEBSITE",
      body: `[WEBSITE FORM LEAD] ${name} requested: ${serviceNeeded || "General estimate"}${notes ? ` — ${notes}` : ""}`,
    });
  }

  let zoeDispatched = false;
  if (site.trigger_ai_zoe && phoneE164) {
    try {
      const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
      const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
      const host = forwardedHost || req.headers.get("host");
      const baseUrl = host
        ? `${forwardedProto || (host.includes("localhost") ? "http" : "https")}://${host}`
        : process.env.NEXT_PUBLIC_APP_URL || "https://voicel.xyz";
      const response = await fetch(`${baseUrl}/api/webhooks/inbound/${site.workspace_id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          company: site.business_name,
          source: "Landing Page",
          inquiry: `${serviceNeeded}${notes ? ` — ${notes}` : ""}`,
        }),
      });
      const result = await response.json().catch(() => ({}));
      zoeDispatched = Boolean(response.ok && result.ok && (result.mode === "vapi_live" || result.status === "Dialing Live"));
    } catch {
      zoeDispatched = false;
    }
  }

  const { error: submissionError } = await admin
    .from("cell_landing_page_submissions")
    .insert({
      workspace_id: site.workspace_id,
      owner_id: site.owner_id,
      landing_page_id: site.id,
      prospect_id: prospectId,
      name,
      phone,
      phone_e164: phoneE164,
      email,
      service_needed: serviceNeeded,
      notes,
      source_ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "",
      zoe_dispatched: zoeDispatched,
    });
  if (submissionError) return NextResponse.json({ ok: false, error: submissionError.message }, { status: 500 });

  await admin
    .from("cell_landing_pages")
    .update({ leads_count: Number(site.leads_count || 0) + 1, updated_at: new Date().toISOString() })
    .eq("id", site.id);

  await notifyUserTelegram({
    userId: site.owner_id,
    category: "zoe",
    html: `<b>Website Lead · ${escapeTelegramHtml(site.business_name)}</b>\nName: ${escapeTelegramHtml(name)}\nPhone: ${escapeTelegramHtml(phone)}\nService: ${escapeTelegramHtml(serviceNeeded || "General estimate")}\nNotes: ${escapeTelegramHtml(notes || "None")}`,
  });

  return NextResponse.json({
    ok: true,
    accepted: true,
    prospectId,
    zoe_dispatched: zoeDispatched,
  });
}
