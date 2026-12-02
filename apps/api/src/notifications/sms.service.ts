import { Inject, Injectable, Logger } from "@nestjs/common";
import { APP_CONFIG, type AppConfig } from "../config/config.module";

/** US numbers become +1XXXXXXXXXX; numbers already in +E.164 are kept. Returns null if it can't be texted. */
export function toE164(phone: string): string | null {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
}

/**
 * Sends text messages. SMS_PROVIDER=log (the default) only logs, so development and tests never text anyone.
 * SMS_PROVIDER=twilio uses Twilio's REST API. Twilio handles STOP/HELP replies and blocks opted-out numbers.
 */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  /** Last messages "sent" in log mode, newest last (tests read this). */
  readonly outbox: { to: string; body: string }[] = [];

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  get enabled() {
    return this.config.SMS_PROVIDER === "twilio";
  }

  async send(phone: string, body: string): Promise<void> {
    const to = toE164(phone);
    if (!to) {
      this.logger.warn("Skipping text: phone number can't be texted");
      return;
    }
    const text = body.length > 480 ? `${body.slice(0, 477)}...` : body;
    if (this.config.SMS_PROVIDER !== "twilio") {
      this.outbox.push({ to, body: text });
      if (this.outbox.length > 50) this.outbox.shift();
      this.logger.log({ to: `${to.slice(0, -4)}****` }, "sms (log only)");
      return;
    }
    const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_FROM: from } = this.config;
    const form = new URLSearchParams({ To: to, Body: text });
    if (from.startsWith("MG")) form.set("MessagingServiceSid", from);
    else form.set("From", from);
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
      method: "POST",
      headers: { authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`, "content-type": "application/x-www-form-urlencoded" },
      body: form,
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Text send failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  }
}
