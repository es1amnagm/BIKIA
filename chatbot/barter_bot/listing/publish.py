"""Publish one finished listing through the platform's own route.

Contract read on 2026-12-08 from bikia-mern:
  Server/src/features/Listing/listing.routes.js lines 215-233
      router.use(verifyAccessToken); router.use(allowedTo("OWNER","ADMIN","SELLER"))
      POST /  ->  upload.fields([{name:"images",maxCount:10},{name:"videos",maxCount:2}])
                  validateSchema(createListingSchema), requireFixedPriceListing,
                  validateListingFiles, createListingController
  Server/src/features/Listing/create/listing.controller.js
      201 {success: true, message: "Listing created successfully", data: <serialized listing>}
      media files are uploaded to Cloudinary by the server; the client only sends bytes
  Server/src/features/Listing/create/listing.service.js
      the created row is written with status "PENDING_AI_REVIEW", so it reaches the platform's
      review queue and not the public marketplace until an admin approves it

The account's own access token is the only credential used: the route reads userId and companyId
from the token, so a listing is always created under the account that confirmed it.
"""
from __future__ import annotations

import json
import mimetypes
import urllib.error
import urllib.request
import uuid
from typing import Any, Iterable, Mapping, Sequence

from .checks import MediaItem

PUBLISH_PATH = "/api/listings"
USER_AGENT = "barter-bot/1.0"

SESSION_AR = "الجلسة انتهت، لازم تسجل دخول تاني وبعدها نكمل النشر."
GENERIC_AR = "المنصة رفضت الإعلان، والرسالة اللي رجعت منها تحت."
UNREACHABLE_AR = "مش قادر أوصل للمنصة دلوقتي، فالإعلان لسه متنشرش."
CREATED_AR = "الإعلان اتنشر ووصل لمراجعة المنصة."
PROCESSING_AR = "لسه مش قادر أكد النشر؛ الطلب ممكن يكون اتسجل. استنى تحقق الحالة أو أعد المحاولة من نفس الزر."


def _media_item(value: Any, field_name: str) -> MediaItem:
    if isinstance(value, MediaItem):
        return value
    filename, content = value
    content_type = mimetypes.guess_type(filename)[0]
    if not content_type:
        content_type = "image/jpeg" if field_name == "images" else "video/mp4"
    return MediaItem(filename, content, content_type=content_type)


def _safe_filename(filename: str) -> str:
    return "".join("_" if char in '\r\n"\\/' else char for char in filename)


def _file_chunks(item: MediaItem, chunk_size: int = 64 * 1024) -> Iterable[bytes]:
    if item.content is not None:
        for offset in range(0, len(item.content), chunk_size):
            yield item.content[offset:offset + chunk_size]
        return
    if not item.path:
        raise ValueError("media file is missing")
    with open(item.path, "rb") as handle:
        while True:
            chunk = handle.read(chunk_size)
            if not chunk:
                break
            yield chunk


def _multipart_parts(fields: Mapping[str, Any], images: Sequence[Any],
                     videos: Sequence[Any], boundary: str) -> Iterable[bytes]:
    for name, value in fields.items():
        if value is None or value == "":
            continue
        yield f"--{boundary}\r\n".encode()
        yield f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode()
        yield str(value).encode("utf-8")
        yield b"\r\n"
    for field_name, items in (("images", images), ("videos", videos)):
        for value in items:
            item = _media_item(value, field_name)
            filename = _safe_filename(item.filename)
            content_type = item.content_type or mimetypes.guess_type(filename)[0] or "application/octet-stream"
            yield f"--{boundary}\r\n".encode()
            yield (f'Content-Disposition: form-data; name="{field_name}"; filename="{filename}"\r\n'
                   f"Content-Type: {content_type}\r\n\r\n").encode("utf-8")
            yield from _file_chunks(item)
            yield b"\r\n"
    yield f"--{boundary}--\r\n".encode()


class _MultipartBody:
    def __init__(self, fields: Mapping[str, Any], images: Sequence[Any],
                 videos: Sequence[Any], boundary: str):
        self.fields = fields
        self.images = images
        self.videos = videos
        self.boundary = boundary
        self.length = self._length()

    def _length(self) -> int:
        size = len(f"--{self.boundary}--\r\n".encode())
        for name, value in self.fields.items():
            if value is not None and value != "":
                size += len(f"--{self.boundary}\r\n".encode())
                size += len(f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode())
                size += len(str(value).encode("utf-8")) + 2
        for field_name, items in (("images", self.images), ("videos", self.videos)):
            for value in items:
                item = _media_item(value, field_name)
                filename = _safe_filename(item.filename)
                content_type = item.content_type or mimetypes.guess_type(filename)[0] or "application/octet-stream"
                header = (f"--{self.boundary}\r\n"
                          f'Content-Disposition: form-data; name="{field_name}"; filename="{filename}"\r\n'
                          f"Content-Type: {content_type}\r\n\r\n").encode("utf-8")
                size += len(header) + item.size + 2
        return size

    def __iter__(self):
        return iter(_multipart_parts(self.fields, self.images, self.videos, self.boundary))


def _multipart(fields: Mapping[str, Any], images: Sequence[Any],
               videos: Sequence[Any]) -> tuple[bytes, str]:
    boundary = "----barterbot" + uuid.uuid4().hex
    return b"".join(_multipart_parts(fields, images, videos, boundary)), \
        f"multipart/form-data; boundary={boundary}"


def read_answer(status: int, raw: bytes) -> dict[str, Any]:
    """Their envelope, turned into one result the flow can act on."""
    try:
        body = json.loads((raw or b"").decode("utf-8") or "null")
    except (UnicodeDecodeError, json.JSONDecodeError):
        body = None
    body = body if isinstance(body, Mapping) else {}
    data = body.get("data") if isinstance(body.get("data"), Mapping) else {}
    message = body.get("message") if isinstance(body.get("message"), str) else None
    listing_id = data.get("id") if isinstance(data.get("id"), str) else None
    state = body.get("state") or data.get("state")
    if status == 202 or state == "PROCESSING" or status >= 500 or status == 408:
        return {"ok": False, "status": status, "state": "PROCESSING",
                "listing_id": None, "listing_status": None,
                "message_ar": PROCESSING_AR, "their_message": message}
    if status in (200, 201) and body.get("success") is not False and listing_id:
        return {"ok": True, "status": status, "listing_id": listing_id,
                "listing_status": data.get("status"), "message_ar": CREATED_AR,
                "their_message": message, "warnings": body.get("warnings"),
                "state": "COMPLETED"}
    if status in (401, 403):
        return {"ok": False, "status": status, "listing_id": None, "listing_status": None,
                "message_ar": SESSION_AR, "their_message": message, "state": "FAILED"}
    return {"ok": False, "status": status, "listing_id": None, "listing_status": None,
            "message_ar": GENERIC_AR, "their_message": message, "state": "FAILED"}


class PublishClient:
    """Sends one finished listing to POST /api/listings as the account that confirmed it."""

    def __init__(self, base_url: str, timeout: float = 90.0,
                 post: Any = None):
        self.base_url = (base_url or "").rstrip("/")
        self.timeout = timeout
        self._post = post or self._http_post

    @staticmethod
    def _http_post(url: str, body: Iterable[bytes], content_type: str, headers: dict,
                   timeout: float) -> tuple[int, bytes]:
        request = urllib.request.Request(url, data=body, method="POST",
                                         headers={"Content-Type": content_type,
                                                  "Content-Length": str(body.length),
                                                  "User-Agent": USER_AGENT, **headers})
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                return response.status, response.read()
        except urllib.error.HTTPError as err:
            return err.code, err.read() or b""

    def publish(self, fields: Mapping[str, Any], images: Sequence[Any],
                videos: Sequence[Any], access_token: str,
                idempotency_key: str | None = None) -> dict[str, Any]:
        if not access_token:
            return {"ok": False, "status": 0, "listing_id": None, "listing_status": None,
                    "message_ar": SESSION_AR, "their_message": None, "state": "FAILED"}
        idempotency_key = idempotency_key or str(uuid.uuid4())
        boundary = "----barterbot" + uuid.uuid4().hex
        body = _MultipartBody(fields, images, videos, boundary)
        content_type = f"multipart/form-data; boundary={boundary}"
        headers = {
            "Accept": "application/json",
            "Authorization": "Bearer " + access_token,
            "Idempotency-Key": idempotency_key,
        }
        try:
            status, raw = self._post(self.base_url + PUBLISH_PATH, body, content_type,
                                     headers, self.timeout)
        except Exception:                                    # refused, DNS, timeout
            return {"ok": False, "status": 0, "state": "PROCESSING", "listing_id": None,
                    "listing_status": None, "message_ar": PROCESSING_AR, "their_message": None,
                    "idempotency_key": idempotency_key}
        answer = read_answer(status, raw)
        answer["idempotency_key"] = idempotency_key
        return answer
