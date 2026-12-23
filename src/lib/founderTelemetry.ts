import { createClient } from "@supabase/supabase-js";
import { getBrowserSupabase } from "@/lib/supabase";

export type WalletLedgerTxType =
  | "subscription"
  | "lifetime_license"
  | "wallet_load"
  | "auto_recharge"
  | "failed_charge"
  | "founder_comp"
  | "zoe_minutes"
  | "phone_verification"
  | "phone_cache_hit"
  | "twilio_voice"
  | "twilio_sms"
  | "twilio_number_rent";

export type BlitzChannelType =
  | "sms"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "email";

/**
 * Server-side 1-line Money Trail & Wholesale Margin logger.
 * Safe to call inside Vapi, Twilio, PhoneValidator, and Stripe API/webhook routes:
 * never throws or blocks live customer traffic if env keys are absent.
 */
export async function recordWalletLedgerEvent(params: {
  ownerId: string;
  workspaceId?: string | null;
  direction: "credit" | "debit" | "info";
  txType: WalletLedgerTxType;
  amountUsd: number;
  wholesaleCostUsd?: number;
  stripeFeeUsd?: number;
  unitsCount?: number;
  label: string;
  stripeReferenceId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
    const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
    if (!url || !serviceKey || !params.ownerId) return;

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    await admin.from("wallet_transactions").insert({
      owner_id: params.ownerId,
      workspace_id: params.workspaceId || null,
      direction: params.direction,
      tx_type: params.txType,
      amount_usd: Number(params.amountUsd || 0),
      wholesale_cost_usd: Number(params.wholesaleCostUsd || 0),
      stripe_fee_usd: Number(params.stripeFeeUsd || 0),
      units_count: Number(params.unitsCount ?? 1),
      label: params.label,
      stripe_reference_id: params.stripeReferenceId || null,
      metadata: params.metadata || {},
    });
  } catch {
    // Non-blocking telemetry safeguard
  }
}

/**
 * Client-side 1-line Blitz & Gemini AI Cooker event logger for /blitz.
 */
export async function recordBlitzEventClient(params: {
  workspaceId?: string | null;
  prospectId?: string | null;
  eventKind: "blitz_sent" | "cooker_run";
  channel: BlitzChannelType;
  stage?: string;
}): Promise<void> {
  try {
    const sb = getBrowserSupabase();
    if (!sb) return;

    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) return;

    const isValidUuid = (val?: string | null) =>
      Boolean(
        val &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
            val
          )
      );

    await sb.from("blitz_events").insert({
      owner_id: user.id,
      workspace_id: isValidUuid(params.workspaceId) ? params.workspaceId : null,
      prospect_id: isValidUuid(params.prospectId) ? params.prospectId : null,
      event_kind: params.eventKind,
      channel: params.channel,
      stage: params.stage || "opener",
    });
  } catch {
    // Non-blocking telemetry safeguard
  }
}