# ReplyOS — human-in-the-loop X reply assistant

Finds high-signal tweets, scores them, drafts replies in your voice, and posts
**only after you edit and approve**. Not an auto-reply bot — a copilot.

Watch founders/VCs/AI-builders + your mentions → score each tweet → type a rough
thought → get 3 AI drafts → edit → approve → post → the system learns from what
you skip / post / edit.

## Stack

Next.js 16 (App Router, TS) · Postgres + Prisma · Redis + BullMQ · OpenAI
(rule-based fallback when no key) · `twitter-api-v2` behind a mock/live client.

## Why polling, not streaming

As of 2026 the X API is pay-per-use (~$0.005/read, $0.01+/write). Filtered
Stream is legacy-Pro and Account Activity webhooks are Enterprise-only (~$42k/mo),
so ingestion uses polling: `users/:id/mentions`, `tweets/search/recent`,
`users/:id/tweets`, and posts via `POST /2/tweets`.

## Run locally

Requires local Postgres + Redis (set up against Homebrew `postgresql@15` + `redis`).

```bash
# 1. services
brew services start postgresql@15 redis
createdb replyos                 # once

# 2. env — defaults already in .env (mock mode, no keys needed)
cp .env.example .env             # if starting fresh; keys via: openssl rand -hex 32

# 3. db + seed
npm install
npm run db:push                  # apply schema
npm run seed                     # default user + watchlist + sample tweets, scored

# 4. app
npm run dev                      # http://localhost:3000  -> /inbox

# optional background jobs (polling every 10m, engagement hourly)
npm run worker
npm run poll                     # one-off manual ingest
```

Mock mode runs the whole loop with **zero credentials**. The header shows
`X: mock` and `AI: fallback`.

## Going live

1. **OpenAI:** set `OPENAI_API_KEY` in `.env` → real scoring + drafts.
2. **X API:** developer.x.com → enable pay-per-use billing → create Project+App →
   OAuth 2.0 (Web App, confidential) → callback `http://localhost:3000/api/auth/x/callback`
   → scopes `tweet.read tweet.write users.read offline.access`. Put `X_CLIENT_ID` /
   `X_CLIENT_SECRET` in `.env`, set `X_MODE=live`, restart, then **Connect X** in Settings.
3. **Push (optional):** `npx web-push generate-vapid-keys` → set `VAPID_*` in `.env`.

## Guardrails (always on)

Human approval required · no duplicate replies · no follow/DM bait · no link
injection (unless you opt in) · 15 replies/hr cap · author/keyword/topic mutes ·
politics/drama/NSFW risk penalty in scoring.

## Layout

- `lib/x/` — X client interface + Mock/Real adapters
- `lib/scoring.ts` · `lib/guardrails.ts` · `lib/drafts.ts` · `lib/memory.ts` · `lib/ingest.ts`
- `lib/queue/` — BullMQ poll + engagement workers
- `app/api/` — refresh, drafts, post, feedback, watchlist, mutes, settings, auth/x, push
- `app/inbox` · `app/reply/[tweetId]` · `app/settings`
- `scripts/` — `seed`, `poll`, `worker`
