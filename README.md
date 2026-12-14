# Telegram bot — Arabic, free, Cloudflare Workers

A free Arabic-first Telegram bot: prayer times, adhkar, text summarising, translation, CV / cover-letter writing, proofreading, and an Islamic quiz with points and a weekly leaderboard.

Runs on Cloudflare Workers free tier (webhook mode, no card). No build step, no dependencies, plain ESM.

**Arabic deployment runbook: [`docs/runbook-ar.md`](docs/runbook-ar.md)** — start there.
**Quiz question provenance and review status: [`docs/quiz-sources.md`](docs/quiz-sources.md)**.
**All bot copy: [`docs/copy-ar.md`](docs/copy-ar.md)**.

## Layout

```
src/
  index.js              webhook entry, routing, handlers
  config.js             every tunable value (env vars with defaults)
  copy.js               all Arabic user-facing text
  store.js              KV in production, memory in tests
  telegram.js           Bot API wrapper
  time.js               Africa/Cairo dates and ISO weeks
  text.js               chunking, HTML escape, 12h time
  providers/index.js    mock | gemini | groq | openai | workersai
  features/
    prayer.js           AlAdhan, method 5 (Egyptian General Authority)
    adhkar.js           Hisn al-Muslim chapters, text only
    model.js            prompts for summarise / translate / CV / proofread
    quiz.js             question bank, points, weekly leaderboard
  data/
    adhkar.js           generated from Hisn al-Muslim JSON (6 chapters)
    quiz.js             26 questions, each with source and status
    cities.js           6 Egyptian cities with coordinates
test/
  harness.js            20 scenarios against the real handler, fake network
  server.js             local HTTP server that prints what the bot would send
```

## Configuration

Everything is an env var / `wrangler.toml` `[vars]` entry, read in `src/config.js`.

| Var | Default | Meaning |
|---|---|---|
| `MODEL_PROVIDER` | `mock` | `mock`, `gemini`, `groq`, `openai`, `workersai` |
| `MODEL_NAME` | per provider | model id at the provider |
| `LIMIT_PER_USER_PER_DAY` | `8` | AI uses per user per day |
| `LIMIT_GLOBAL_PER_DAY` | `400` | AI uses per day across all users |
| `LIMIT_QUIZ_PER_DAY` | `20` | quiz answers per user per day |
| `PRAYER_METHOD` | `5` | AlAdhan calculation method |
| `QUIZ_SHOW_DRAFT` | `true` | show unreviewed questions too |
| `PDF_HANDOFF_URL` | empty | external PDF-to-text endpoint |
| `WEBHOOK_SECRET` | empty | Telegram secret token check |
| `MAX_INPUT_CHARS` | `4000` | input cap |

Secrets (`wrangler secret put`): `TELEGRAM_TOKEN`, `GEMINI_API_KEY` / `GROQ_API_KEY` / `MODEL_API_KEY`, `WEBHOOK_SECRET`.

## Design notes

- **Caps are config.** Per-user daily, global daily, and quiz caps all live in `config.js`, not in handler code.
- **Prayer and adhkar cost nothing.** Prayer times come from AlAdhan (free, no key) with CDN caching; adhkar are bundled text.
- **No PDF parsing in the Worker.** The free plan gives 10 ms CPU per request; a PDF parser blows through it. PDFs go to an optional external extractor via `PDF_HANDOFF_URL`; without one the bot tells the user to paste the text.
- **No user content is stored.** Only daily counters, the chosen city, and quiz points.
- **10 ms CPU.** Handlers are string work and `fetch`; nothing heavy runs inline.
- **Webhook-first.** Workers cannot long-poll, so the bot is a webhook with a self-registration endpoint at `/admin/webhook`.

## Known limits

- KV free tier allows 1,000 writes/day, which is roughly 100–150 daily active users. Swap `src/store.js` for D1 when that binds.
- The global cap is a read-modify-write on one KV key, so it can overshoot slightly under concurrent traffic. It is a safety valve, not exact accounting.
- KV is eventually consistent: a leaderboard can lag a few seconds behind.
- Free model allowances change without notice. `MODEL_NAME` and `MODEL_PROVIDER` exist so that is a config edit, not a code change.

## Tests

```bash
npm test          # 24 scenarios, no network, no token
npm run local     # HTTP server that prints bot output instead of sending
```

Verified so far:

- `npm test`: 24/24 scenarios against the real handler with a stubbed network.
- `wrangler deploy --dry-run`: bundles for the Workers runtime, 143 KiB (24.7 KiB gzipped).
- `wrangler dev --local`: the Worker runs in workerd; `GET /` and `POST /webhook` answer.
- `test/kvcheck.js` in workerd: KV put/get with TTL, JSON round-trip with Arabic, prefix list, delete.
- Prayer times fetched live from AlAdhan during a local HTTP run.

Not verified: a real Telegram round trip and real model output, both waiting on credentials.

## License

MIT for the code. The adhkar data file carries its own provenance note — see `docs/quiz-sources.md`.
