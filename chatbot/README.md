# Barter chatbot service

Standalone HTTP service, Python standard library only (3.10+). It talks to the platform API
over HTTP and does not import anything from `Server/`.

## Run

```
python run_service.py
```

Listens on `127.0.0.1:8080` by default.

No install step: Python 3.10+ and the standard library only.

`ffmpeg` is needed only for video listings. It is resolved from `PATH`; when it is missing,
videos are marked unverified instead of failing the request. Photo listings need nothing.

## Configuration

The service URLs have defaults. Configure credentials through protected one-line files or the
corresponding `*_API_KEY_FILE` environment variables. Do not commit key files or print their
contents. Without the model key, replies use fixed templates; AI-backed search and media checks
require the AI key.

| variable | default | what it is |
| --- | --- | --- |
| `AI_API_KEY_FILE` | `keys/ai_key.txt` | path to a one-line file holding the AI service bearer key |
| `LLM_API_KEY_FILE` | `keys/llm_key.txt` | path to a one-line file holding the model key |
| `BIKIA_API_URL` | `http://localhost:3000` | base URL of the platform API, no `/api` suffix (their Server listens on `PORT`, which is 3000 in `Server/.env.example`) |
| `AI_SERVICE_URL` | `https://bikia-ai.livelyplant-d5aa6c4e.francecentral.azurecontainerapps.io` | AI service, used for the listing image check |
| `AI_SEARCH_URL` | `https://bikia-ai.livelyplant-d5aa6c4e.francecentral.azurecontainerapps.io` | AI service, used for semantic listing search |
| `LLM_PROVIDER` | `groq` | model provider |
| `LLM_MODEL` | `qwen/qwen3.8-27b` | model name |
| `BIKIA_API_TOKEN` | unset | optional fixed token for the listings route, which is public today |
| `BARTER_BOT_HOST` | `127.0.0.1` | bind address; set `0.0.0.0` if the caller is not on the same host |
| `BARTER_BOT_PORT` | `8080` | bind port |
| `BARTER_BOT_PROXY_SECRET` | unset | shared secret required by the authenticated Express-to-bot routes; configure the same value in `Server` and this service |
| `DEMAND_ALERT_ENABLED` | off | demand alerts, off unless set |
| `DEMAND_ALERT_URL` | unset | where demand alerts are posted |

The bot talks to their backend at `BIKIA_API_URL` and every route sits under `/api` (`/api/listings`, `/api/chats`, and so on). If their Server runs on another port, set `PORT` there and `BIKIA_API_URL` here to the same number.

Set `BARTER_BOT_URL` in the Server when the bot is not available at `http://127.0.0.1:8080`.
The shared proxy secret protects the internal identity headers; do not expose the bot service
directly to browsers or public networks.

## Endpoints

```
GET  /health
POST /message           JSON: {"session_id", "text", "button"?}
POST /listing/message   multipart: session_id, message_id, text, images[], videos[]
POST /listing/publish   JSON: {"session_id", "draft_id", "token", "idempotency_key"}
```

The bot routes other than `/health` require trusted identity and the shared proxy secret from the
Express server. Listing publishing uses the seller's access token and a stable idempotency key.
Listings continue through the platform's authenticated `POST /api/listings` validation and media
upload rules.

The text proxy timeout is 20 seconds; media intake is allowed up to 10 minutes. Publishing uses a
110-second Express timeout and a 90-second platform request timeout. If the result is ambiguous,
the same idempotency key can be retried and checked through the authenticated listing-status route.
The Server's `listing_creation_idempotency` Prisma migration must be applied through the normal
deployment migration process before enabling bot publishing.

No CORS headers are sent, so calls have to come from the platform server, not from a browser
page.

Run the standard-library tests from this directory with
`python -B -m unittest discover -s tests -v`.
