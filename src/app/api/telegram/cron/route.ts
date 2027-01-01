import { NextRequest, NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { sendRawTelegramMessage } from "@/lib/telegram";
import { buildAccountExecutiveDigestHtml } from "@/app/api/telegram/route";
import { runCalendarReminderSweep } from "@/app/api/calendar/reminders/route";

export const dynamic = "force-dynamic";

const FOUNDER_EMAILS = new Set([
  "getvoicel@gmail.com",
  "arnold@sivectra.com",
  "arnold@voicel.xyz",
]);

function isFounderEmail(email?: string | null): boolean {
  if (!email) return false;
  return FOUNDER_EMAILS.has(email.trim().toLowerCase());
}

function getAppBaseUrl(): string {
  const raw = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://voicel.xyz"
  ).trim();
  return raw.replace(/\/+$/, "");
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function isAuthorizedCronOrFounder(
  req: NextRequest,
  admin: SupabaseClient
): Promise<boolean> {
  const cronSecret = (process.env.CRON_SECRET || "").trim();
  const authHeader = req.headers.get("authorization") || "";
  const bearer = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  // 1. Standard Vercel Cron Secret match
  if (cronSecret && bearer === cronSecret) {
    return true;
  }

  // 2. Allow manual Founder JWT trigger from Founder HQ / browser tests
  if (bearer) {
    const {
      data: { user },
    } = await admin.auth.getUser(bearer);
    if (user && isFounderEmail(user.email)) {
      return true;
    }
  }

  // 3. If CRON_SECRET isn't set yet, allow Vercel's internal user-agent header
  if (!cronSecret) {
    const ua = (req.headers.get("user-agent") || "").toLowerCase();
    const host = (req.headers.get("host") || "").toLowerCase();
    if (ua.includes("vercel-cron") || host.includes("localhost")) {
      return true;
    }
  }

  return false;
}

interface CronSubscriberRow {
  user_id: string;
  email: string;
  chat_id: string;
  enabled: boolean;
  report_daily: boolean;
  report_weekly: boolean;
  report_monthly: boolean;
  last_daily_sent_at: string | null;
  last_weekly_sent_at: string | null;
  last_monthly_sent_at: string | null;
}

function hoursSince(iso: string | null): number {
  if (!iso) return 99999;
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 99999;
  return (Date.now() - ts) / 3_600_000;
}

export async function GET(req: NextRequest) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "SUPABASE_SERVICE_ROLE_KEY missing" },
      { status: 500 }
    );
  }

  const authorized = await isAuthorizedCronOrFounder(req, admin);
  if (!authorized) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized cron trigger" },
      { status: 401 }
    );
  }

  const forcedPeriod = req.nextUrl.searchParams.get("period"); // optional: daily | weekly | monthly
  const forceRun = req.nextUrl.searchParams.get("force") === "1";

  const now = new Date();
  const isMondayUtc = now.getUTCDay() === 1;
  const isFirstOfMonthUtc = now.getUTCDate() === 1;

  const { data: rows, error } = await admin
    .from("user_telegram_settings")
    .select(
      "user_id, email, chat_id, enabled, report_daily, report_weekly, report_monthly, last_daily_sent_at, last_weekly_sent_at, last_monthly_sent_at"
    )
    .eq("enabled", true)
    .neq("chat_id", "");

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }

  const subscribers = (rows || []) as CronSubscriberRow[];
  const appBase = getAppBaseUrl();

  let dailySent = 0;
  let weeklySent = 0;
  let monthlySent = 0;

  for (const sub of subscribers) {
    const chatId = (sub.chat_id || "").trim();
    if (!chatId) continue;

    const founder = isFounderEmail(sub.email);
    const btnText = founder ? "Open Founder HQ ↗" : "Open Voicel Command ↗";
    const btnUrl = `${appBase}${founder ? "/founder" : "/dashboard"}`;

    const periodsToSend: Array<"daily" | "weekly" | "monthly"> = [];

    if (forcedPeriod === "daily" || forcedPeriod === "weekly" || forcedPeriod === "monthly") {
      periodsToSend.push(forcedPeriod);
    } else {
      // Single daily cron schedule auto-handles Daily, Weekly (Mondays), and Monthly (1st of month)
      if (sub.report_daily && (forceRun || hoursSince(sub.last_daily_sent_at) >= 20)) {
        periodsToSend.push("daily");
      }
      if (
        sub.report_weekly &&
        isMondayUtc &&
        (forceRun || hoursSince(sub.last_weekly_sent_at) >= 24 * 6)
      ) {
        periodsToSend.push("weekly");
      }
      if (
        sub.report_monthly &&
        isFirstOfMonthUtc &&
        (forceRun || hoursSince(sub.last_monthly_sent_at) >= 24 * 25)
      ) {
        periodsToSend.push("monthly");
      }
    }

    for (const period of periodsToSend) {
      try {
        const html = await buildAccountExecutiveDigestHtml({
          admin,
          userId: sub.user_id,
          email: sub.email,
          period,
        });

        const res = await sendRawTelegramMessage({
          chatId,
          html,
          buttonText: btnText,
          buttonUrl: btnUrl,
        });

        if (res.ok) {
          const stampCol =
            period === "daily"
              ? "last_daily_sent_at"
              : period === "weekly"
                ? "last_weekly_sent_at"
                : "last_monthly_sent_at";

          await admin
            .from("user_telegram_settings")
            .update({ [stampCol]: new Date().toISOString() })
            .eq("user_id", sub.user_id);

          if (period === "daily") dailySent += 1;
          if (period === "weekly") weeklySent += 1;
          if (period === "monthly") monthlySent += 1;
        }
      } catch {
        // Continue delivering to remaining subscribers if one fails
      }
    }
  }

  const calendarReminders = await runCalendarReminderSweep();

  return NextResponse.json({
    ok: true,
    subscribersChecked: subscribers.length,
    sent: {
      daily: dailySent,
      weekly: weeklySent,
      monthly: monthlySent,
    },
    calendarReminders,
    ranAt: now.toISOString(),
  });
}