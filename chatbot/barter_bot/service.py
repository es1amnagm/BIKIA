"""HTTP service and adapter entry point (standard library only).

Adapter contract (what a platform backend or a Telegram/WhatsApp relay calls):
    handle_message(session_id: str, text: str, button: str | None = None,
                   account: dict | None = None) -> dict
    {"replies": [str], "buttons": [{"id", "label"}], "intent": str|None, "confidence": float|None,
     "action": None | {"type": "create_listing"|"search_listings"|"barter_offer"|"price_reference", ...},
     "state": str}
`action` is the structured result for the backend to act on; the bot itself never publishes anything.
`account` is the signed-in account the message came from: {"user_id", "roles", "company_id",
"token"}. It is optional and only read when present. With it, the bot serves a seller or an owner
too, through the role-scoped action registry; without it the bot is the buyer assistant it was.
The token is used for that call and never stored.

HTTP:  POST /message  {"session_id": "...", "text": "...", "button": "optional id", "account": {...}}   GET /health
Message text is never logged. Sessions live in memory only and expire after SESSION_TTL seconds.
"""
import base64
import hmac
import io
import json
import os
import re
import tempfile
import threading
import time
import urllib.request
from email.message import Message
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from .dialogue import Bot, Session
from .intent import IntentClassifier
from .retrieval import PriceRetriever

ROOT = Path(__file__).resolve().parent.parent
# Defaults so the service starts with only the two key files in place.
DEFAULT_BIKIA_API_URL = "http://localhost:3000"
DEFAULT_AI_SERVICE_URL = ("https://bikia-ai.livelyplant-d5aa6c4e.francecentral.azurecontainerapps.io")
# The keys live in the repo for the team, so a first run needs nothing set.
KEYS_DIR = ROOT / "keys"
DEFAULT_AI_KEY_FILE = KEYS_DIR / "ai_key.txt"
DEFAULT_LLM_KEY_FILE = KEYS_DIR / "llm_key.txt"


def key_file_for(env_name, default_path):
    """The key file to read: the env var when it is set, else the one beside the package."""
    value = (os.environ.get(env_name) or "").strip()
    return value or str(default_path)

SESSION_TTL = 1800
MAX_SESSIONS = 5000
MAX_BODY = 8 * 1024
MAX_LISTING_BODY = 24 * 1024 * 1024
MAX_LISTING_MULTIPART_BODY = 300 * 1024 * 1024 + 256 * 1024
MAX_IMAGE_SIZE = 10 * 1024 * 1024
MAX_VIDEO_SIZE = 100 * 1024 * 1024
MAX_ID = 128
CATEGORY_TTL = 600


def _listing_search():
    """The marketplace search the buyer flow calls, or None when no base URL is configured.

    BIKIA_API_URL is the public marketplace API (the bot only reads listings).
    BIKIA_API_TOKEN is optional: the route is public today.
    AI_SERVICE_URL points at our own AI service; when it is set the client asks its
    semantic endpoint first and falls back to the platform's text search silently.
    """
    base = (os.environ.get("BIKIA_API_URL") or DEFAULT_BIKIA_API_URL).strip()
    if not base:
        return None
    from .listings_client import ListingsClient

    key_file = key_file_for("AI_API_KEY_FILE", DEFAULT_AI_KEY_FILE)

    def _key():
        if not key_file:
            return None
        try:
            with open(key_file, encoding="utf-8") as handle:
                return handle.read().strip() or None
        except OSError:                     # a missing key file means no key, not a crash
            return None

    return ListingsClient(
        base,
        token=(os.environ.get("BIKIA_API_TOKEN") or None),
        semantic_url=(os.environ.get("AI_SERVICE_URL") or DEFAULT_AI_SERVICE_URL),
        ai_search_url=(os.environ.get("AI_SEARCH_URL") or DEFAULT_AI_SERVICE_URL),
        ai_key_provider=_key if key_file else None,
    ).search


class _RequestBodyReader:
    def __init__(self, handler, limit):
        self.stream = handler.rfile
        self.limit = limit
        self.total = 0
        self.remaining = None
        self.chunk_remaining = 0
        self.finished = False
        self.chunked = "chunked" in (handler.headers.get("Transfer-Encoding") or "").lower()
        if self.chunked:
            return
        try:
            self.remaining = int(handler.headers.get("Content-Length", "0"))
        except ValueError:
            raise ValueError("bad content-length")
        if self.remaining <= 0:
            raise ValueError("body size")
        if self.remaining > limit:
            raise ValueError("body size")

    def _next_chunk(self):
        if self.finished:
            return False
        line = self.stream.readline(128)
        if not line.endswith(b"\r\n"):
            raise ValueError("invalid chunked body")
        try:
            size = int(line.split(b";", 1)[0].strip(), 16)
        except ValueError:
            raise ValueError("invalid chunked body")
        if size == 0:
            while True:
                trailer = self.stream.readline(8192)
                if trailer in (b"\r\n", b"\n", b""):
                    break
                if not trailer.endswith(b"\r\n"):
                    raise ValueError("invalid chunked trailer")
            self.finished = True
            return False
        self.chunk_remaining = size
        return True

    def read(self, size):
        out = bytearray()
        while len(out) < size:
            if self.chunked:
                if self.chunk_remaining == 0 and not self._next_chunk():
                    break
                count = min(size - len(out), self.chunk_remaining)
            else:
                if self.remaining <= 0:
                    break
                count = min(size - len(out), self.remaining)
            chunk = self.stream.read(count)
            if not chunk:
                raise ValueError("incomplete request body")
            self.total += len(chunk)
            if self.total > self.limit:
                raise ValueError("body size")
            out.extend(chunk)
            if self.chunked:
                self.chunk_remaining -= len(chunk)
                if self.chunk_remaining == 0 and self.stream.read(2) != b"\r\n":
                    raise ValueError("invalid chunked body")
            else:
                self.remaining -= len(chunk)
        return bytes(out)


class _MultipartReader:
    def __init__(self, source):
        self.source = source
        self.buffer = bytearray()

    def _fill(self):
        chunk = self.source.read(64 * 1024)
        if not chunk:
            return False
        self.buffer.extend(chunk)
        return True

    def read_line(self, limit=8192):
        while True:
            index = self.buffer.find(b"\r\n")
            if index >= 0:
                line = bytes(self.buffer[:index])
                del self.buffer[:index + 2]
                return line
            if len(self.buffer) > limit:
                raise ValueError("multipart header too large")
            if not self._fill():
                raise ValueError("incomplete multipart body")

    def copy_until(self, delimiter, destination, limit):
        size = 0
        while True:
            index = self.buffer.find(delimiter)
            if index >= 0:
                if size + index > limit:
                    raise ValueError("multipart part too large")
                destination.write(self.buffer[:index])
                size += index
                del self.buffer[:index + len(delimiter)]
                return size
            safe = max(0, len(self.buffer) - len(delimiter) + 1)
            if safe:
                if size + safe > limit:
                    raise ValueError("multipart part too large")
                destination.write(self.buffer[:safe])
                size += safe
                del self.buffer[:safe]
            if not self._fill():
                raise ValueError("incomplete multipart body")

    def drain(self):
        self.buffer.clear()
        while self.source.read(64 * 1024):
            pass


def _multipart_field(headers, name):
    message = Message()
    message["content-disposition"] = headers.get("content-disposition", "")
    return message.get_param(name, header="content-disposition")


def _read_listing_multipart(handler):
    content = Message()
    content["content-type"] = handler.headers.get("Content-Type", "")
    boundary = content.get_param("boundary", header="content-type")
    if not boundary or not re.fullmatch(r"[A-Za-z0-9'()+_,./:=?-]{1,70}", boundary):
        raise ValueError("invalid multipart boundary")
    try:
        boundary_bytes = boundary.encode("ascii")
    except UnicodeEncodeError:
        raise ValueError("invalid multipart boundary")

    source = _RequestBodyReader(handler, MAX_LISTING_MULTIPART_BODY)
    reader = _MultipartReader(source)
    delimiter = b"\r\n--" + boundary_bytes
    expected_start = b"--" + boundary_bytes
    if reader.read_line() != expected_start:
        raise ValueError("invalid multipart boundary")

    fields = {}
    images = []
    videos = []
    files = []
    allowed_mimes = {
        "images": {"image/jpeg", "image/png", "image/webp"},
        "videos": {"video/mp4", "video/quicktime", "video/webm"},
    }
    counts = {"images": 0, "videos": 0}
    try:
        while True:
            headers = {}
            while True:
                line = reader.read_line()
                if not line:
                    break
                key, separator, value = line.partition(b":")
                if not separator:
                    raise ValueError("invalid multipart header")
                headers[key.decode("ascii").strip().lower()] = value.decode("latin-1").strip()

            name = _multipart_field(headers, "name")
            filename = _multipart_field(headers, "filename")
            if not name:
                raise ValueError("multipart field is missing a name")
            if filename is not None:
                if name not in allowed_mimes:
                    raise ValueError("unexpected file field")
                if not filename or len(filename) > 255 or "/" in filename or "\\" in filename:
                    raise ValueError("invalid media filename")
                counts[name] += 1
                max_count = 10 if name == "images" else 2
                if counts[name] > max_count:
                    raise ValueError("too many media files")
                content_type = (headers.get("content-type") or "").split(";", 1)[0].strip().lower()
                if content_type not in allowed_mimes[name]:
                    raise ValueError("invalid media type")
                max_size = MAX_IMAGE_SIZE if name == "images" else MAX_VIDEO_SIZE
                handle = tempfile.NamedTemporaryFile(
                    prefix="bikia-bot-media-", suffix=Path(filename).suffix, delete=False
                )
                path = handle.name
                try:
                    with handle:
                        size = reader.copy_until(delimiter, handle, max_size)
                    if size <= 0:
                        raise ValueError("media file is empty")
                    from .listing.checks import MediaItem
                    item = MediaItem(filename, None, path, content_type, True)
                    files.append(item)
                    (images if name == "images" else videos).append(item)
                except Exception:
                    if os.path.exists(path):
                        os.unlink(path)
                    raise
            else:
                if name not in ("session_id", "message_id", "text") or name in fields:
                    raise ValueError("unexpected or repeated multipart field")
                value = io.BytesIO()
                field_limit = 4000 if name == "text" else 128
                reader.copy_until(delimiter, value, field_limit)
                try:
                    fields[name] = value.getvalue().decode("utf-8")
                except UnicodeDecodeError:
                    raise ValueError("multipart text must be UTF-8")

            ending = reader.read_line()
            if ending == b"--":
                break
            if ending:
                raise ValueError("invalid multipart boundary")

        reader.drain()
    except Exception:
        for item in files:
            item.cleanup()
        raise

    if not fields.get("session_id") or not fields.get("message_id"):
        for item in files:
            item.cleanup()
        raise ValueError("session_id and message_id are required")
    if len(fields["session_id"]) > MAX_ID or len(fields["message_id"]) > 128:
        for item in files:
            item.cleanup()
        raise ValueError("session or message id is too long")
    return fields, images, videos


class Engine:
    def __init__(self, prices=None, model=None, search=None, composer=None, actions=None,
                 demands=None, listing=None):
        if search is None:
            search = _listing_search()
        if demands is None:
            from .demand import DemandAlerts
            demands = DemandAlerts.from_env()   # off unless DEMAND_ALERT_ENABLED is set
        if composer is None:
            from .composer import Composer
            composer = Composer.from_env()
        self.bot = Bot(PriceRetriever(prices or ROOT / "data" / "prices.csv"),
                       IntentClassifier.load(model or ROOT / "barter_bot" / "intent_model.json"),
                       search=search, composer=composer, demands=demands)
        self.actions = actions
        self.listing = listing
        self.sessions = {}
        self.lock = threading.Lock()          # guards the dicts below, never a network call
        self._locks = {}                      # one lock per session, so a slow turn blocks only itself
        self._tokens = {}                 # user_id -> access token, this process only
        self._categories_cache = []
        self._categories_at = 0.0
        self._listing_messages = {}

    def _turn_lock(self, key):
        """The lock for one session. Held across a whole turn, so a session stays in order."""
        with self.lock:
            lock = self._locks.get(key)
            if lock is None:
                if len(self._locks) >= MAX_SESSIONS:
                    for k in [k for k, v in self._locks.items() if not v.locked()]:
                        del self._locks[k]
                        if len(self._locks) < MAX_SESSIONS // 2:
                            break
                lock = self._locks[key] = threading.Lock()
            return lock

    def action_flow(self):
        """Built on first use, so a run with no accounts never pays for the registry."""
        if self.actions is None:
            with self.lock:
                if self.actions is None:
                    from .actions.flow import ActionFlow
                    self.actions = ActionFlow.from_env()
        return self.actions

    def listing_flow(self):
        """Built on first use, and only when both service URLs are configured."""
        if self.listing is None:
            with self.lock:
                if self.listing is None:
                    self._build_listing_flow()
        return self.listing

    def _build_listing_flow(self):
        base = (os.environ.get("BIKIA_API_URL") or DEFAULT_BIKIA_API_URL).strip().rstrip("/")
        ai = (os.environ.get("AI_SERVICE_URL") or DEFAULT_AI_SERVICE_URL).strip().rstrip("/")
        if not base or not ai:
            return None
        from .listing import draft as draft_mod
        from .listing import flow as listing_flow
        from .listing import publish as publish_mod
        from .listing import vision as vision_mod

        key_file = key_file_for("AI_API_KEY_FILE", DEFAULT_AI_KEY_FILE)
        key = None
        if key_file:
            try:
                with open(key_file, encoding="utf-8") as handle:
                    key = handle.read().strip() or None
            except OSError:                 # a missing key file means no key, not a crash
                key = None
        self.listing = listing_flow.ListingFlow(
            draft_mod.DraftStore(),
            vision_mod.ImageVerdictClient(ai, api_key=key),
            publish_mod.PublishClient(base),
            categories=self._categories,
            token_for=self._token_for,
        )

    def _listing_turn(self, actor, text, button):
        """A seller in the listing context goes to the listing flow, and nowhere else.

        That is a seller with a listing already open, a seller opening one, or a press on the
        publish button. Everything else falls through to the action registry and the buyer bot.
        """
        if not set(actor.roles).intersection({"OWNER", "ADMIN", "SELLER"}):
            return None
        flow = self.listing_flow()
        if flow is None:
            return None
        from .listing.flow import starts_listing

        intake = flow.intake(actor.user_id)
        open_listing = bool(intake.fields or intake.images or intake.videos) and not intake.published
        publishing = isinstance(button, str) and button.startswith("publish_listing:")
        if not (open_listing or publishing or starts_listing(text)):
            return None
        if actor.token:
            self._remember_token(actor.user_id, actor.token)
        if publishing:
            _, draft_id, draft_token = button.split(":", 2)
            result = flow.confirm(actor.user_id, draft_id, draft_token)
            return {"replies": [result.get("reply_ar") or ""], "buttons": [],
                    "published": bool(result.get("ok")),
                    "listing_id": (result.get("published") or {}).get("listing_id"),
                    "warnings": (result.get("published") or {}).get("warnings"),
                    "publish_state": result.get("state") or ("COMPLETED" if result.get("ok") else "FAILED"),
                    "idempotency_key": result.get("idempotency_key"),
                    "state": "listing"}
        answer = flow.step(actor.user_id, text or "")
        return {"replies": [answer.get("reply_ar") or ""],
                "buttons": answer.get("buttons") or [],
                "missing": answer.get("missing"),
                "needs_media": bool(answer.get("needs_media")),
                "blocked": bool(answer.get("blocked")),
                "draft_id": answer.get("draft_id"),
                "intent": "create_listing",
                "state": "listing"}

    def _remember_token(self, user_id, access_token):
        """Hold the seller's token for this process only, and only for its own account."""
        from .listing.identity import token_user_id

        token = str(access_token)
        if token_user_id(token) != user_id:
            raise ValueError("the access token does not belong to this account")
        with self.lock:
            if len(self._tokens) >= 500 and user_id not in self._tokens:
                self._tokens.pop(next(iter(self._tokens)))
            self._tokens[user_id] = token

    def _token_for(self, user_id):
        return self._tokens.get(user_id, "")

    def _categories(self):
        """The platform's own category list, cached, and an empty list when it cannot be read."""
        now = time.time()
        if self._categories_cache and now - self._categories_at < CATEGORY_TTL:
            return self._categories_cache
        base = (os.environ.get("BIKIA_API_URL") or DEFAULT_BIKIA_API_URL).strip().rstrip("/")
        rows = []
        if base:
            try:
                request = urllib.request.Request(base + "/api/listings/categories",
                                                 headers={"Accept": "application/json"})
                with urllib.request.urlopen(request, timeout=8) as response:
                    body = json.loads(response.read().decode("utf-8") or "null")
                data = body.get("data") if isinstance(body, dict) else body
                if isinstance(data, list):
                    rows = [{"id": str(row.get("id")), "name": str(row.get("name"))}
                            for row in data
                            if isinstance(row, dict) and row.get("id") and row.get("name")]
            except Exception:
                rows = []
        self._categories_cache = rows
        self._categories_at = now
        return rows

    @staticmethod
    def _media_item(row):
        from .listing.checks import MediaItem

        if not isinstance(row, dict):
            raise ValueError("each media item must be an object")
        name = str(row.get("filename") or "").strip()
        if not name or "/" in name or "\\" in name:
            raise ValueError("each media item needs a plain filename")
        content = row.get("content_b64")
        if content:
            try:
                return MediaItem(name, base64.b64decode(content, validate=True),
                                 content_type=row.get("content_type"))
            except Exception:
                raise ValueError("content_b64 is not valid base64")
        path = str(row.get("path") or "").strip()
        if path:
            return MediaItem(name, None, path, row.get("content_type"))
        raise ValueError("each media item needs content_b64 or path")

    def handle_listing_message(self, user_id, text, images=None, videos=None,
                               access_token=None, message_id=None):
        """One seller message for a listing. The token lives in this process and nowhere else."""
        flow = self.listing_flow()
        if flow is None:
            raise ValueError("listing flow needs BIKIA_API_URL and AI_SERVICE_URL")
        if not isinstance(user_id, str) or not user_id or len(user_id) > MAX_ID:
            raise ValueError("user_id must be a non-empty string up to 128 chars")
        if not isinstance(text, str):
            raise ValueError("text must be a string")
        from .listing.checks import MediaItem

        media = [row if isinstance(row, MediaItem) else self._media_item(row)
                 for row in (images or [])]
        videos_media = [row if isinstance(row, MediaItem) else self._media_item(row)
                        for row in (videos or [])]
        if message_id is not None and (
            not isinstance(message_id, str) or not message_id or len(message_id) > 128
        ):
            raise ValueError("message_id must be a non-empty string up to 128 chars")
        if access_token:
            self._remember_token(user_id, access_token)
        with self._turn_lock("listing:" + user_id):
            cache_key = (user_id, message_id) if message_id else None
            now = time.time()
            with self.lock:
                self._listing_messages = {
                    key: value for key, value in self._listing_messages.items()
                    if now - value[0] <= SESSION_TTL
                }
                if cache_key and cache_key in self._listing_messages:
                    for item in media + videos_media:
                        item.cleanup()
                    return self._listing_messages[cache_key][1]
            result = flow.step(user_id, text, media, videos_media)
            if cache_key:
                with self.lock:
                    if len(self._listing_messages) >= MAX_SESSIONS:
                        self._listing_messages.pop(next(iter(self._listing_messages)))
                    self._listing_messages[cache_key] = (now, result)
            return result

    def handle_listing_publish(self, user_id, draft_id, token, access_token=None,
                               idempotency_key=None):
        flow = self.listing_flow()
        if flow is None:
            raise ValueError("listing flow needs BIKIA_API_URL and AI_SERVICE_URL")
        if not isinstance(user_id, str) or not user_id or not isinstance(draft_id, str):
            raise ValueError("user_id and draft_id are required")
        if access_token:
            self._remember_token(user_id, access_token)
        with self._turn_lock("listing:" + user_id):
            draft = flow.store.get(draft_id)
            if draft and idempotency_key and draft.idempotency_key != idempotency_key:
                raise ValueError("idempotency key does not match the listing draft")
            result = flow.confirm(user_id, draft_id, str(token or ""))
            if result.get("ok"):
                self._tokens.pop(user_id, None)
            result.setdefault("idempotency_key", idempotency_key)
            return result

    def _session(self, sid):
        now = time.time()
        with self.lock:
            return self._session_locked(sid, now)

    def _session_locked(self, sid, now):
        if len(self.sessions) >= MAX_SESSIONS:
            for k in [k for k, v in self.sessions.items() if now - v.touched > SESSION_TTL]:
                del self.sessions[k]
            if len(self.sessions) >= MAX_SESSIONS:
                oldest = min(self.sessions, key=lambda k: self.sessions[k].touched)
                del self.sessions[oldest]
        s = self.sessions.get(sid)
        if s is None or now - s.touched > SESSION_TTL:
            s = self.sessions[sid] = Session()
        return s

    def handle_message(self, session_id, text, button=None, account=None):
        if not isinstance(session_id, str) or not session_id or len(session_id) > MAX_ID:
            raise ValueError("session_id must be a non-empty string up to 128 chars")
        if not isinstance(text, str) or (button is not None and not isinstance(button, str)):
            raise ValueError("text and button must be strings")
        lock = self._turn_lock(session_id)
        if account is not None:
            from .actions.registry import Account
            actor = Account.from_dict(account) if isinstance(account, dict) else account
            with lock:
                listing = self._listing_turn(actor, text, button)
                answered = None if listing is not None else self.action_flow().handle(
                    actor, session_id, text, button)
            if listing is not None:
                return listing
            if answered is not None:
                return answered
        with lock:
            return self.bot.handle(self._session(session_id), text, button).to_dict()


def make_handler(engine):
    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):          # no access log: bodies and ids stay out of logs
            pass

        def _send(self, code, obj):
            body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            self._send(200, {"status": "ok"}) if self.path == "/health" else self._send(404, {"error": "not found"})

        def _proxy_account(self, require_seller=False):
            expected = (os.environ.get("BARTER_BOT_PROXY_SECRET") or "").strip()
            if not expected:
                raise RuntimeError("trusted bot proxy is not configured")
            supplied = self.headers.get("X-Bikia-Bot-Proxy-Secret", "")
            if not hmac.compare_digest(supplied, expected):
                raise PermissionError("trusted bot proxy authentication failed")
            user_id = self.headers.get("X-Bikia-User-Id", "")
            access_token = self.headers.get("X-Bikia-Access-Token", "")
            if not user_id or len(user_id) > MAX_ID:
                raise PermissionError("authenticated user is required")
            from .listing.identity import token_user_id
            if token_user_id(access_token) != user_id:
                raise PermissionError("access token does not match authenticated user")
            try:
                roles = json.loads(self.headers.get("X-Bikia-User-Roles", "[]"))
            except json.JSONDecodeError:
                raise PermissionError("authenticated roles are invalid")
            if not isinstance(roles, list) or not all(isinstance(role, str) for role in roles):
                raise PermissionError("authenticated roles are invalid")
            roles = [role.strip().upper() for role in roles]
            if require_seller and not set(roles).intersection({"OWNER", "ADMIN", "SELLER"}):
                raise PermissionError("listing creation is not permitted for this account")
            return {
                "user_id": user_id,
                "roles": roles,
                "company_id": self.headers.get("X-Bikia-Company-Id") or None,
                "token": access_token,
            }

        def do_POST(self):
            routes = {"/message": MAX_BODY, "/listing/message": MAX_LISTING_BODY,
                      "/listing/publish": MAX_BODY}
            if self.path not in routes:
                return self._send(404, {"error": "not found"})
            try:
                account = self._proxy_account(require_seller=self.path != "/message")
            except RuntimeError as error:
                return self._send(503, {"error": str(error)})
            except PermissionError as error:
                return self._send(403, {"error": str(error)})

            if self.path == "/listing/message" and (
                self.headers.get("Content-Type", "").lower().startswith("multipart/form-data")
            ):
                try:
                    fields, images, videos = _read_listing_multipart(self)
                    answer = engine.handle_listing_message(
                        account["user_id"], fields.get("text", ""), images, videos,
                        account["token"], fields["message_id"])
                except ValueError as error:
                    status = 413 if "too large" in str(error) or str(error) == "body size" else 400
                    return self._send(status, {"error": str(error)[:200]})
                out = {
                    "replies": [answer.get("reply_ar") or ""],
                    "buttons": answer.get("buttons") or [],
                    "missing": answer.get("missing"),
                    "needs_media": bool(answer.get("needs_media")),
                    "blocked": bool(answer.get("blocked")),
                    "draft_id": answer.get("draft_id"),
                }
                return self._send(200, out)

            limit = routes[self.path]
            try:
                source = _RequestBodyReader(self, limit)
                raw = source.read(limit + 1)
                if source.chunked and source.read(1):
                    raise ValueError("body size")
                if source.total > limit:
                    return self._send(413, {"error": "body size"})
                data = json.loads(raw.decode("utf-8"))
                if not isinstance(data, dict):
                    raise ValueError("body must be an object")
                if self.path == "/message":
                    session_id = data.get("session_id")
                    if not isinstance(session_id, str) or not session_id or len(session_id) > MAX_ID:
                        raise ValueError("session_id must be a non-empty string up to 128 chars")
                    out = engine.handle_message(data.get("session_id"), data.get("text", ""),
                                               data.get("button"), account)
                elif self.path == "/listing/message":
                    answer = engine.handle_listing_message(
                        account["user_id"], data.get("text", ""), data.get("images"),
                        data.get("videos"), account["token"], data.get("message_id"))
                    out = {"replies": [answer.get("reply_ar") or ""],
                           "buttons": answer.get("buttons") or [],
                           "missing": answer.get("missing"),
                           "needs_media": bool(answer.get("needs_media")),
                           "blocked": bool(answer.get("blocked")),
                           "draft_id": answer.get("draft_id")}
                else:
                    answer = engine.handle_listing_publish(
                        account["user_id"], data.get("draft_id"), data.get("token"),
                        account["token"], data.get("idempotency_key"))
                    out = {"replies": [answer.get("reply_ar") or ""],
                           "ok": bool(answer.get("ok")),
                           "state": answer.get("state") or ("COMPLETED" if answer.get("ok") else "FAILED"),
                           "idempotency_key": answer.get("idempotency_key"),
                           "listing_id": (answer.get("published") or {}).get("listing_id"),
                           "warnings": (answer.get("published") or {}).get("warnings")}
            except (ValueError, UnicodeDecodeError) as e:
                status = 413 if str(e) == "body size" else 400
                return self._send(status, {"error": str(e)[:200]})
            self._send(200, out)
    return H


def main():
    host = os.environ.get("BARTER_BOT_HOST", "127.0.0.1")
    port = int(os.environ.get("BARTER_BOT_PORT", "8080"))
    srv = ThreadingHTTPServer((host, port), make_handler(Engine()))
    print(f"barter-bot listening on {host}:{port}")
    srv.serve_forever()

if __name__ == "__main__":
    main()
