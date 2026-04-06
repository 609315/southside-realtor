import "dotenv/config";

export const config = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? "",
  jwtSecret: process.env.JWT_SECRET ?? "dev-insecure-secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  metaWebhookSecret: process.env.META_WEBHOOK_SECRET ?? "meta-shared-secret",
  corsOrigin: process.env.CORS_ORIGIN ?? "*",
  messagingProvider: process.env.MESSAGING_PROVIDER ?? "mock",
  voiceProvider: process.env.VOICE_PROVIDER ?? "mock",
  campaignSendDelayMs: Number(process.env.CAMPAIGN_SEND_DELAY_MS ?? 500),
  allowOpenRegister: process.env.ALLOW_OPEN_REGISTER === "true",
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID ?? "",
    authToken: process.env.TWILIO_AUTH_TOKEN ?? "",
    whatsappFrom: process.env.TWILIO_WHATSAPP_FROM ?? "",
    smsFrom: process.env.TWILIO_SMS_FROM ?? "",
  },
};
