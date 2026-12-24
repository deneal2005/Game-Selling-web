import "server-only";
import { eq } from "drizzle-orm";
import { after } from "next/server";
import { db, notifications, users } from "./db";
import { getSettings } from "./settings";
import { SITE } from "./site";

type Message = { title: string; body: string; href?: string };

/** Runs after the response so a slow or failing provider never holds up an order. */
export function background(job: () => Promise<unknown>) {
  const safe = () => job().catch((e) => console.error("background job failed", e));
  try {
    after(safe);
  } catch {
    void safe(); // outside a request, such as in tests
  }
}

async function post(url: string, token: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 300)}`);
}

/**
 * WhatsApp Cloud API. Messages a business starts must use an approved template, so everything goes through
 * one utility template with two body variables: {{1}} title and {{2}} text with link.
 */
async function sendWhatsApp(phone: string, m: Message) {
  const { WHATSAPP_TOKEN: token, WHATSAPP_PHONE_ID: id, WHATSAPP_TEMPLATE: name } = process.env;
  if (!token || !id || !name) return null;
  await post(`https://graph.facebook.com/v23.0/${id}/messages`, token, {
    messaging_product: "whatsapp",
    to: phone.replace(/\D/g, ""),
    type: "template",
    template: {
      name,
      language: { code: process.env.WHATSAPP_TEMPLATE_LANG ?? "en" },
      components: [{
        type: "body",
        parameters: [m.title, m.href ? `${m.body} ${SITE.url}${m.href}` : m.body].map((text) => ({ type: "text", text })),
      }],
    },
  });
  return "whatsapp";
}

export async function sendEmail(to: string, m: Message) {
  const { RESEND_API_KEY: token, EMAIL_FROM: from } = process.env;
  if (!token || !from) return null;
  await post("https://api.resend.com/emails", token, {
    from, to, subject: m.title, text: m.href ? `${m.body}\n\n${SITE.url}${m.href}` : m.body,
  });
  return "email";
}

/** Stores the message in the inbox, then sends it by WhatsApp and email where those are set up. */
export async function notify(to: { userId: string } | "admin", m: Message) {
  const userId = to === "admin" ? null : to.userId;
  const [row] = await db.insert(notifications).values({ userId, ...m }).returning({ id: notifications.id });
  background(async () => {
    let phone: string, email: string;
    if (userId) [{ phone, email }] = await db.select({ phone: users.phone, email: users.email }).from(users).where(eq(users.id, userId));
    else ({ whatsapp: phone, supportEmail: email } = await getSettings());
    const results = await Promise.allSettled([phone ? sendWhatsApp(phone, m) : null, email ? sendEmail(email, m) : null]);
    const sent = results
      .map((r, i) => (r.status === "fulfilled" ? r.value : `${["whatsapp", "email"][i]} failed: ${(r.reason as Error).message}`))
      .filter(Boolean)
      .join(", ");
    if (sent) await db.update(notifications).set({ sent }).where(eq(notifications.id, row.id));
  });
}
