// Centralized environment access with sensible local defaults.

export const env = {
  databaseUrl: process.env.DATABASE_URL ?? "",
  redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  cryptoKeyHex: process.env.CRYPTO_KEY_HEX ?? "",
  sessionSecret: process.env.SESSION_SECRET ?? "dev-session-secret",

  xMode: (process.env.X_MODE ?? "mock") as "mock" | "live",
  xClientId: process.env.X_CLIENT_ID ?? "",
  xClientSecret: process.env.X_CLIENT_SECRET ?? "",
  xCallbackUrl:
    process.env.X_CALLBACK_URL ?? "http://localhost:3000/api/auth/x/callback",
  xDefaultUsername: process.env.X_DEFAULT_USERNAME ?? "vinith",

  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  openaiChatModel: process.env.OPENAI_CHAT_MODEL ?? "gpt-4o-mini",
  openaiEmbedModel: process.env.OPENAI_EMBED_MODEL ?? "text-embedding-3-small",

  vapidPublicKey: process.env.VAPID_PUBLIC_KEY ?? "",
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY ?? "",
  vapidSubject: process.env.VAPID_SUBJECT ?? "mailto:dev@example.com",

  appUrl: process.env.APP_URL ?? "http://localhost:3000",

  appPassword: process.env.APP_PASSWORD ?? "",
  appAuthToken: process.env.APP_AUTH_TOKEN ?? "",
};

export const isLive = env.xMode === "live";
export const hasOpenAI = env.openaiApiKey.length > 0;
