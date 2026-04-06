import { config } from "../../config.js";
import type { MessagingAdapter, SendMessageInput, SendMessageResult } from "./types.js";

/** Minimal Twilio REST call without extra dependency (fetch). */
export class TwilioMessagingAdapter implements MessagingAdapter {
  async send(input: SendMessageInput): Promise<SendMessageResult> {
    const sid = config.twilio.accountSid;
    const token = config.twilio.authToken;
    if (!sid || !token) {
      return { ok: false, error: "Twilio not configured" };
    }
    const auth = Buffer.from(`${sid}:${token}`).toString("base64");
    const from =
      input.channel === "whatsapp"
        ? config.twilio.whatsappFrom
        : config.twilio.smsFrom;
    if (!from) {
      return { ok: false, error: "Twilio from number not set" };
    }
    const to =
      input.channel === "whatsapp" && !input.to.startsWith("whatsapp:")
        ? `whatsapp:${input.to}`
        : input.to;
    const body = new URLSearchParams({ From: from, To: to, Body: input.body });
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
      },
    );
    const data = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        error: String(data.message ?? data.error ?? res.statusText),
      };
    }
    return { ok: true, providerMessageId: String(data.sid ?? "") };
  }
}
