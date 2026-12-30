import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { escapeTelegramHtml, notifyFounderTelegram } from "@/lib/telegram";

export const dynamic = "force-dynamic";

type RoadmapStage = "shipped" | "in_progress" | "up_next" | "future";
type RoadmapCategory =
  | "Scraping & Vault"
  | "AI Zoe & Chloe"
  | "Dialer & 6-Ch Blitz"
  | "Agency & Team";

interface DbRoadmapRow {
  id: string;
  title: string;
  description: string;
  stage: RoadmapStage;
  category: RoadmapCategory;
  eta: string;
  impact?: string;
  votes: number;
  community_submitted: boolean;
  created_at?: string;
}

const VALID_CATEGORIES: RoadmapCategory[] = [
  "Scraping & Vault",
  "AI Zoe & Chloe",
  "Dialer & 6-Ch Blitz",
  "Agency & Team",
];

function getServiceSupabase(): SupabaseClient | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function mapRow(r: DbRoadmapRow) {
  return {
    id: String(r.id),
    title: String(r.title),
    description: String(r.description),
    stage: (r.stage || "up_next") as RoadmapStage,
    category: (r.category || "Scraping & Vault") as RoadmapCategory,
    eta: String(r.eta || "Community Requested · Under Review"),
    votes: Number(r.votes || 0),
    communitySubmitted: Boolean(r.community_submitted),
  };
}

// GET /api/roadmap?voterKey=xxx
export async function GET(req: NextRequest) {
  const admin = getServiceSupabase();
  if (!admin) {
    return NextResponse.json({
      ok: true,
      persisted: false,
      items: [],
      upvotedIds: [],
    });
  }

  const voterKey = (req.nextUrl.searchParams.get("voterKey") || "").trim();

  const { data: rows, error } = await admin
    .from("roadmap_items")
    .select("*")
    .eq("approved", true)
    .order("votes", { ascending: false });

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }

  let upvotedIds: string[] = [];
  if (voterKey && voterKey.length >= 8) {
    const { data: voteRows } = await admin
      .from("roadmap_votes")
      .select("item_id")
      .eq("voter_key", voterKey);

    if (Array.isArray(voteRows)) {
      upvotedIds = voteRows.map((v) => String(v.item_id));
    }
  }

  const items = ((rows || []) as DbRoadmapRow[]).map(mapRow);

  return NextResponse.json({
    ok: true,
    persisted: true,
    items,
    upvotedIds,
  });
}

// POST /api/roadmap
// Actions:
//  1) { action: "toggle_vote", itemId, voterKey, fallbackItem? }
//  2) { action: "submit_request", title, category, impact, details, email, voterKey }
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const action = String(body.action || "").trim();
  const admin = getServiceSupabase();
  const siteUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://voicel.xyz"
  ).replace(/\/$/, "");

  // -------------------------------------------------------------------------
  // 1) TOGGLE UPVOTE (+ INSTANT TELEGRAM PING TO FOUNDER)
  // -------------------------------------------------------------------------
  if (action === "toggle_vote") {
    const itemId = String(body.itemId || "").trim();
    const voterKey = String(body.voterKey || "")
      .trim()
      .slice(0, 120);

    if (!itemId || voterKey.length < 8) {
      return NextResponse.json(
        { ok: false, error: "Valid itemId and voterKey are required." },
        { status: 400 }
      );
    }

    let finalTitle = String(body.itemTitle || itemId);
    let finalCategory = String(body.itemCategory || "Roadmap");
    let finalStage = String(body.itemStage || "up_next");
    let newVotes = Number(body.currentVotes || 1);
    let added = true;

    if (admin) {
      let { data: item } = await admin
        .from("roadmap_items")
        .select("*")
        .eq("id", itemId)
        .maybeSingle();

      // Auto-seed item if SQL seed wasn't run for this static ID yet
      if (!item && body.fallbackItem && typeof body.fallbackItem === "object") {
        const fb = body.fallbackItem as Record<string, unknown>;
        const { data: seeded } = await admin
          .from("roadmap_items")
          .upsert({
            id: itemId,
            title: String(fb.title || itemId).slice(0, 180),
            description: String(fb.description || "").slice(0, 900),
            stage: String(fb.stage || "up_next"),
            category: String(fb.category || "Scraping & Vault"),
            eta: String(fb.eta || "Planned"),
            votes: Number(fb.votes || 1),
            community_submitted: false,
            approved: true,
          })
          .select("*")
          .single();
        item = seeded;
      }

      if (!item) {
        return NextResponse.json(
          { ok: false, error: "Roadmap item not found." },
          { status: 404 }
        );
      }

      finalTitle = String(item.title);
      finalCategory = String(item.category);
      finalStage = String(item.stage);

      const { data: existingVote } = await admin
        .from("roadmap_votes")
        .select("item_id")
        .eq("item_id", itemId)
        .eq("voter_key", voterKey)
        .maybeSingle();

      if (existingVote) {
        added = false;
        await admin
          .from("roadmap_votes")
          .delete()
          .eq("item_id", itemId)
          .eq("voter_key", voterKey);
        newVotes = Math.max(0, Number(item.votes || 1) - 1);
      } else {
        added = true;
        await admin.from("roadmap_votes").insert({
          item_id: itemId,
          voter_key: voterKey,
        });
        newVotes = Number(item.votes || 0) + 1;
      }

      await admin
        .from("roadmap_items")
        .update({ votes: newVotes })
        .eq("id", itemId);
    }

    // Ping Founder on Telegram whenever someone upvotes (or removes an upvote)!
    if (added) {
      await notifyFounderTelegram({
        category: "dm_ticket",
        html: [
          `🔼 <b>ROADMAP UPVOTE (+1)</b>`,
          ``,
          `<b>Feature:</b> ${escapeTelegramHtml(finalTitle)}`,
          `<b>Area:</b> ${escapeTelegramHtml(finalCategory)} · <code>${escapeTelegramHtml(finalStage)}</code>`,
          `<b>New Total Votes:</b> <b>${newVotes}</b>`,
        ].join("\n"),
        buttonText: "Open Public Roadmap ↗",
        buttonUrl: `${siteUrl}/roadmap`,
      });
    } else {
      await notifyFounderTelegram({
        category: "dm_ticket",
        html: [
          `🔽 <b>Roadmap Vote Removed (-1)</b>`,
          `<b>Feature:</b> ${escapeTelegramHtml(finalTitle)}`,
          `<b>Total Votes:</b> ${newVotes}`,
        ].join("\n"),
        buttonText: "Open Public Roadmap ↗",
        buttonUrl: `${siteUrl}/roadmap`,
      });
    }

    return NextResponse.json({
      ok: true,
      itemId,
      voted: added,
      votes: newVotes,
    });
  }

  // -------------------------------------------------------------------------
  // 2) SUBMIT NEW FEATURE REQUEST (+ DB + SUPPORT TICKET + TELEGRAM PING)
  // -------------------------------------------------------------------------
  if (action === "submit_request") {
    const title = String(body.title || "")
      .trim()
      .slice(0, 160);
    const details = String(body.details || "")
      .trim()
      .slice(0, 1500);
    const rawCat = String(body.category || "Scraping & Vault").trim();
    const category: RoadmapCategory = VALID_CATEGORIES.includes(
      rawCat as RoadmapCategory
    )
      ? (rawCat as RoadmapCategory)
      : "Scraping & Vault";
    const impact = String(body.impact || "Saves hours every week")
      .trim()
      .slice(0, 80);
    const email = String(body.email || "")
      .trim()
      .slice(0, 160);
    const voterKey = String(body.voterKey || "")
      .trim()
      .slice(0, 120);

    if (title.length < 4 || details.length < 8) {
      return NextResponse.json(
        {
          ok: false,
          error: "Please enter a clear feature title and description.",
        },
        { status: 400 }
      );
    }

    const newId = `req-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const combinedDesc = `${details}${impact ? ` · Impact: ${impact}` : ""}`;

    if (admin) {
      const { error: insErr } = await admin.from("roadmap_items").insert({
        id: newId,
        title,
        description: combinedDesc,
        stage: "up_next",
        category,
        eta: "Community Requested · Under Review",
        impact,
        requester_email: email,
        votes: 1,
        community_submitted: true,
        approved: true,
      });

      if (insErr) {
        return NextResponse.json(
          { ok: false, error: insErr.message },
          { status: 500 }
        );
      }

      if (voterKey && voterKey.length >= 8) {
        await admin
          .from("roadmap_votes")
          .insert({ item_id: newId, voter_key: voterKey });
      }

      // Best-effort mirror into support_tickets if column schema accepts nullable/public or founder owner
      try {
        const { data: founderRow } = await admin
          .from("user_telegram_settings")
          .select("user_id")
          .ilike("email", "getvoicel@gmail.com")
          .maybeSingle();

        if (founderRow?.user_id) {
          await admin.from("support_tickets").insert({
            owner_id: founderRow.user_id,
            workspace_id: "roadmap",
            workspace_name: "Public Roadmap Request",
            requester_name: email || "Roadmap Visitor",
            requester_email: email || "visitor@voicel.xyz",
            subject: `[Roadmap Request · ${category}] ${title}`,
            category: "Feature Request",
            priority: impact === "Saves hours every week" ? "High" : "Normal",
            status: "Open",
            body: `Feature: ${title}\nArea: ${category}\nImpact: ${impact}\nNotify Email: ${
              email || "Not provided"
            }\n\nHow they would use it:\n${details}`,
          });
        }
      } catch {
        // Ignore if support_tickets schema differs; roadmap_items + Telegram always succeed
      }
    }

    // Instant Founder Telegram Alert!
    await notifyFounderTelegram({
      category: "dm_ticket",
      html: [
        `💡 <b>NEW ROADMAP FEATURE REQUEST!</b>`,
        ``,
        `<b>Title:</b> ${escapeTelegramHtml(title)}`,
        `<b>Area:</b> ${escapeTelegramHtml(category)}`,
        `<b>Impact:</b> ${escapeTelegramHtml(impact)}`,
        `<b>Email:</b> ${escapeTelegramHtml(email || "Anonymous visitor")}`,
        ``,
        `<b>Workflow Details:</b>`,
        `${escapeTelegramHtml(details)}`,
      ].join("\n"),
      buttonText: "View Live on /roadmap ↗",
      buttonUrl: `${siteUrl}/roadmap`,
    });

    return NextResponse.json({
      ok: true,
      item: {
        id: newId,
        title,
        description: combinedDesc,
        stage: "up_next" as RoadmapStage,
        category,
        eta: "Community Requested · Under Review",
        votes: 1,
        communitySubmitted: true,
      },
    });
  }

  return NextResponse.json(
    { ok: false, error: `Unknown action: ${action}` },
    { status: 400 }
  );
}