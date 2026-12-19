import { z } from "zod";

const bool = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((v) => v === "true" || v === "1");

/** Environment variables are validated once at startup; the API refuses to boot on invalid config. */
export const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    API_PORT: z.coerce.number().int().default(4000),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    REDIS_URL: z.string().optional().default(""),
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),

    AUTH_MODE: z.enum(["local", "oidc"]).default("local"),
    JWT_SECRET: z.string().optional().default(""),
    JWT_TTL_SECONDS: z.coerce.number().int().min(300).default(604800),
    OIDC_ISSUER: z.string().optional().default(""),
    /** Expected `aud` of access tokens sent to the API. Leave empty only if your provider omits it. */
    OIDC_AUDIENCE: z.string().optional().default(""),
    /** Comma-separated client IDs (web, mobile) whose ID tokens may be exchanged at POST /auth/session. */
    OIDC_CLIENT_IDS: z.string().optional().default(""),
    /** Reject identities whose provider says the email is unverified (default true). */
    OIDC_REQUIRE_VERIFIED_EMAIL: z.enum(["true", "false"]).optional().default("true").transform((v) => v === "true"),
    /** Explicit opt-in to keep email/password auth in production (not recommended). */
    ALLOW_LOCAL_AUTH_IN_PRODUCTION: bool,
    BOOTSTRAP_ADMIN_EMAILS: z.string().optional().default(""),

    STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
    STORAGE_LOCAL_DIR: z.string().default("./storage"),
    S3_BUCKET: z.string().optional().default(""),
    S3_REGION: z.string().optional().default("us-east-1"),
    S3_ENDPOINT: z.string().optional().default(""),
    S3_ACCESS_KEY_ID: z.string().optional().default(""),
    S3_SECRET_ACCESS_KEY: z.string().optional().default(""),

    AI_PROVIDER: z.enum(["none", "anthropic"]).default("none"),
    ANTHROPIC_API_KEY: z.string().optional().default(""),
    ANTHROPIC_MODEL: z.string().default("claude-haiku-4-5"),
    AI_DAILY_REQUEST_LIMIT: z.coerce.number().int().min(1).default(50),

    /** "expo" sends mobile push notifications through Expo's push service; "none" stores in-app notifications only. */
    PUSH_PROVIDER: z.enum(["none", "expo"]).default("none"),
    EXPO_ACCESS_TOKEN: z.string().optional().default(""),
    /** Social sign-in for AUTH_MODE=local. A provider is offered once its ID and secret are both set. */
    GOOGLE_CLIENT_ID: z.string().optional().default(""),
    GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
    FACEBOOK_APP_ID: z.string().optional().default(""),
    FACEBOOK_APP_SECRET: z.string().optional().default(""),
    X_CLIENT_ID: z.string().optional().default(""),
    X_CLIENT_SECRET: z.string().optional().default(""),
    /** "resend" sends email through Resend (https://resend.com); "log" only writes emails to the log. */
    EMAIL_PROVIDER: z.enum(["log", "resend"]).default("log"),
    RESEND_API_KEY: z.string().optional().default(""),
    /** Sender, e.g. "1StopDesi <updates@1stopdesi.com>". The domain must be verified with the provider. */
    EMAIL_FROM: z.string().default("1StopDesi <updates@1stopdesi.example>"),
    /** "twilio" sends text messages through Twilio; "log" only writes them to the log. */
    SMS_PROVIDER: z.enum(["log", "twilio"]).default("log"),
    TWILIO_ACCOUNT_SID: z.string().optional().default(""),
    TWILIO_AUTH_TOKEN: z.string().optional().default(""),
    /** Twilio sender: a phone number like +12145550000, or a Messaging Service SID starting with MG. */
    TWILIO_FROM: z.string().optional().default(""),
    /** Stripe (card payments). Empty = payments off (in development a test checkout is used instead). */
    STRIPE_SECRET_KEY: z.string().optional().default(""),
    STRIPE_WEBHOOK_SECRET: z.string().optional().default(""),
    /** Prices in cents. */
    FEATURED_30_CENTS: z.coerce.number().int().min(100).default(2900),
    FEATURED_90_CENTS: z.coerce.number().int().min(100).default(6900),
    PARTNER_AD_MONTH_CENTS: z.coerce.number().int().min(100).default(9900),
    /** Staff inbox for Contact us messages. Empty = email every admin. */
    CONTACT_EMAIL: z.string().optional().default(""),
    /** Where "waiting for review" alerts go (comma-separated). Falls back to CONTACT_EMAIL, then admins. */
    MODERATION_EMAIL: z.string().optional().default(""),
    /** Public website address, used for links in emails (alerts, unsubscribe). */
    WEB_URL: z.string().url().default("http://localhost:3000"),
    /** Process notifications synchronously instead of via BullMQ (tests, or when Redis is absent). */
    NOTIFICATIONS_INLINE: bool,
    /** Requests per minute per visitor. */
    RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(10).default(120),
    /** Shared secret the website sends so the API can rate-limit by the visitor's IP. Use 32+ random characters. */
    /** Where the 12-hourly sync downloads the community events list (a raw JSON file kept in the repo). */
    COMMUNITY_EVENTS_URL: z
      .string()
      .url()
      .default("https://raw.githubusercontent.com/ukdasari/desiconnect-usa/main/packages/database/prisma/seed/community-events.json"),
    INTERNAL_API_KEY: z.string().trim().optional().default("").refine((v) => v === "" || v.length >= 24, "INTERNAL_API_KEY must be at least 24 characters"),
    /** Disable rate limiting (automated tests only). */
    DISABLE_RATE_LIMIT: bool,
    /** Proxy hops in front of the API (Cloud Run's Google front end = 1), so rate limits see each visitor's real IP. */
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
    /** Serve the interactive API reference at /api/docs. Always on outside production. */
    API_DOCS: bool,
  })
  .superRefine((env, ctx) => {
    if (env.AUTH_MODE === "local" && env.JWT_SECRET.length < 32) {
      ctx.addIssue({ code: "custom", path: ["JWT_SECRET"], message: "JWT_SECRET must be at least 32 characters when AUTH_MODE=local" });
    }
    if (env.AUTH_MODE === "oidc" && !env.OIDC_ISSUER) {
      ctx.addIssue({ code: "custom", path: ["OIDC_ISSUER"], message: "OIDC_ISSUER is required when AUTH_MODE=oidc" });
    }
    if (env.AUTH_MODE === "oidc" && !env.OIDC_CLIENT_IDS) {
      ctx.addIssue({ code: "custom", path: ["OIDC_CLIENT_IDS"], message: "OIDC_CLIENT_IDS is required when AUTH_MODE=oidc" });
    }
    if (env.AUTH_MODE === "oidc" && env.NODE_ENV === "production" && !env.OIDC_ISSUER.startsWith("https://")) {
      ctx.addIssue({ code: "custom", path: ["OIDC_ISSUER"], message: "OIDC_ISSUER must use https in production" });
    }
    if (env.AUTH_MODE === "local" && env.NODE_ENV === "production" && !env.ALLOW_LOCAL_AUTH_IN_PRODUCTION) {
      ctx.addIssue({
        code: "custom",
        path: ["AUTH_MODE"],
        message: "Production must use AUTH_MODE=oidc (local email/password has no verification or reset). Set ALLOW_LOCAL_AUTH_IN_PRODUCTION=true to override.",
      });
    }
    if (env.STORAGE_DRIVER === "s3" && !env.S3_BUCKET) {
      ctx.addIssue({ code: "custom", path: ["S3_BUCKET"], message: "S3_BUCKET is required when STORAGE_DRIVER=s3" });
    }
    if (env.EMAIL_PROVIDER === "resend" && !env.RESEND_API_KEY) {
      ctx.addIssue({ code: "custom", path: ["RESEND_API_KEY"], message: "RESEND_API_KEY is required when EMAIL_PROVIDER=resend" });
    }
    if (env.SMS_PROVIDER === "twilio" && (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_FROM)) {
      ctx.addIssue({ code: "custom", path: ["TWILIO_ACCOUNT_SID"], message: "TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM are required when SMS_PROVIDER=twilio" });
    }
    if (env.AI_PROVIDER === "anthropic" && !env.ANTHROPIC_API_KEY) {
      ctx.addIssue({ code: "custom", path: ["ANTHROPIC_API_KEY"], message: "ANTHROPIC_API_KEY is required when AI_PROVIDER=anthropic" });
    }
    if (env.NODE_ENV === "production" && env.DISABLE_RATE_LIMIT) {
      ctx.addIssue({ code: "custom", path: ["DISABLE_RATE_LIMIT"], message: "Rate limiting cannot be disabled in production" });
    }
  });

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment configuration:\n${lines}`);
  }
  return parsed.data;
}
