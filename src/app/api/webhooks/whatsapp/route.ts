import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/admin";

function safeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Meta WhatsApp Business Cloud API webhook verification handshake.
 * Configure Callback URL as: https://<your-domain>/api/webhooks/whatsapp
 */
export async function GET(request: NextRequest) {
  const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN?.trim();
  if (!verifyToken) {
    return NextResponse.json(
      { error: "Webhook verify token not configured." },
      { status: 503 }
    );
  }

  const mode = request.nextUrl.searchParams.get("hub.mode");
  const token = request.nextUrl.searchParams.get("hub.verify_token");
  const challenge = request.nextUrl.searchParams.get("hub.challenge");

  if (mode === "subscribe" && token && challenge && safeEquals(token, verifyToken)) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return new NextResponse("Forbidden", { status: 403 });
}

interface MetaStatusError {
  code?: number;
  title?: string;
  message?: string;
  error_data?: { details?: string };
}

interface MetaWebhookStatus {
  id?: string;
  status?: string;
  timestamp?: string;
  errors?: MetaStatusError[];
}

interface MetaWebhookPayload {
  object?: string;
  entry?: {
    changes?: {
      field?: string;
      value?: {
        statuses?: MetaWebhookStatus[];
      };
    }[];
  }[];
}

const STATUS_RANK: Record<string, number> = {
  pending: 0,
  accepted: 1,
  sent: 2,
  delivered: 3,
  read: 4,
  failed: 99,
};

/**
 * Receives real delivery confirmations (`sent`, `delivered`, `read`, `failed`)
 * from Meta WhatsApp Cloud API. Always verifies `x-hub-signature-256` with
 * `WHATSAPP_APP_SECRET` before touching notification_logs.
 */
export async function POST(request: NextRequest) {
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!appSecret) {
    return NextResponse.json(
      { error: "Webhook app secret not configured." },
      { status: 503 }
    );
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Server database key not configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("x-hub-signature-256")?.trim();
  if (!signature || !signature.startsWith("sha256=")) {
    return NextResponse.json({ error: "Missing signature." }, { status: 401 });
  }

  const rawBody = await request.text();
  const expected =
    "sha256=" +
    createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");

  if (!safeEquals(signature, expected)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let payload: MetaWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as MetaWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (payload.object !== "whatsapp_business_account") {
    return NextResponse.json({ received: true });
  }

  const statuses: MetaWebhookStatus[] = [];
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field === "messages" && Array.isArray(change.value?.statuses)) {
        statuses.push(...change.value.statuses);
      }
    }
  }

  if (statuses.length === 0) {
    return NextResponse.json({ received: true });
  }

  const supabase = createServiceRoleClient();

  for (const item of statuses) {
    const wamid = item.id?.trim();
    const nextStatus = item.status?.trim().toLowerCase();
    if (
      !wamid ||
      !nextStatus ||
      !["sent", "delivered", "read", "failed"].includes(nextStatus)
    ) {
      continue;
    }

    const { data: existing } = await supabase
      .from("notification_logs")
      .select("id, status, sent_at, delivered_at, read_at")
      .eq("provider_message_id", wamid)
      .eq("channel", "whatsapp")
      .maybeSingle();

    if (!existing) continue;

    // Never downgrade delivery state (e.g., late 'sent' after 'delivered')
    const currentRank = STATUS_RANK[existing.status] ?? 0;
    const nextRank = STATUS_RANK[nextStatus] ?? 0;
    if (nextStatus !== "failed" && nextRank < currentRank) {
      continue;
    }

    const eventTimeIso =
      item.timestamp && /^\d+$/.test(item.timestamp)
        ? new Date(Number(item.timestamp) * 1000).toISOString()
        : new Date().toISOString();

    if (nextStatus === "failed") {
      const firstErr = item.errors?.[0];
      const errDetail = firstErr
        ? [
            firstErr.title || firstErr.message || "Delivery failed",
            firstErr.code ? `(code ${firstErr.code})` : "",
            firstErr.error_data?.details ? `— ${firstErr.error_data.details}` : "",
          ]
            .filter(Boolean)
            .join(" ")
            .slice(0, 400)
        : "WhatsApp reported delivery failure.";

      await supabase
        .from("notification_logs")
        .update({ status: "failed", error_message: errDetail })
        .eq("id", existing.id);
    } else {
      await supabase
        .from("notification_logs")
        .update({
          status: nextStatus as "sent" | "delivered" | "read",
          error_message: null,
          ...(nextStatus === "sent" && !existing.sent_at
            ? { sent_at: eventTimeIso }
            : {}),
          ...(nextStatus === "delivered"
            ? {
                sent_at: existing.sent_at ?? eventTimeIso,
                delivered_at: existing.delivered_at ?? eventTimeIso,
              }
            : {}),
          ...(nextStatus === "read"
            ? {
                sent_at: existing.sent_at ?? eventTimeIso,
                delivered_at: existing.delivered_at ?? eventTimeIso,
                read_at: existing.read_at ?? eventTimeIso,
              }
            : {}),
        })
        .eq("id", existing.id);
    }
  }

  return NextResponse.json({ received: true });
}
