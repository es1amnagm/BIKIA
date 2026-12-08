import io
import os
import tempfile
import unittest
from email.message import Message
from unittest.mock import patch

from barter_bot import service
from barter_bot.listing.contract import validate_media
from barter_bot.service import _read_listing_multipart


class HandlerStub:
    def __init__(self, body, content_type, chunked=False):
        if chunked:
            encoded = bytearray()
            for offset in range(0, len(body), 17):
                chunk = body[offset:offset + 17]
                encoded.extend(f"{len(chunk):X}\r\n".encode())
                encoded.extend(chunk)
                encoded.extend(b"\r\n")
            encoded.extend(b"0\r\n\r\n")
            body = bytes(encoded)
        self.rfile = io.BytesIO(body)
        self.headers = Message()
        self.headers["Content-Type"] = content_type
        if chunked:
            self.headers["Transfer-Encoding"] = "chunked"
        else:
            self.headers["Content-Length"] = str(len(body))


def multipart_body(boundary, media=None):
    parts = [
        ("session_id", None, None, b"session-1"),
        ("message_id", None, None, b"message-1"),
        ("text", None, None, "عندي خردة حديد".encode("utf-8")),
    ]
    parts.extend(media or [
        ("images", "pile.png", "image/png", b"image bytes"),
        ("videos", "pile.mp4", "video/mp4", b"video bytes"),
    ])
    body = bytearray()
    for name, filename, content_type, value in parts:
        body.extend(f"--{boundary}\r\n".encode())
        if filename:
            body.extend(
                f'Content-Disposition: form-data; name="{name}"; filename="{filename}"\r\n'.encode()
            )
            body.extend(f"Content-Type: {content_type}\r\n".encode())
        else:
            body.extend(f'Content-Disposition: form-data; name="{name}"\r\n'.encode())
        body.extend(b"\r\n")
        body.extend(value)
        body.extend(b"\r\n")
    body.extend(f"--{boundary}--\r\n".encode())
    return bytes(body)


class ListingMediaTransportTests(unittest.TestCase):
    def test_streams_files_to_temp_paths_with_actual_mime_types(self):
        boundary = "barter-boundary"
        handler = HandlerStub(
            multipart_body(boundary),
            f"multipart/form-data; boundary={boundary}",
        )
        fields, images, videos = _read_listing_multipart(handler)
        try:
            self.assertEqual(fields["session_id"], "session-1")
            self.assertEqual(fields["message_id"], "message-1")
            self.assertEqual(images[0].content_type, "image/png")
            self.assertEqual(videos[0].content_type, "video/mp4")
            self.assertEqual(images[0].data, b"image bytes")
            self.assertEqual(videos[0].size, len(b"video bytes"))
            self.assertTrue(images[0].temporary)
            self.assertTrue(videos[0].temporary)
        finally:
            for item in images + videos:
                item.cleanup()

    def test_rejects_mime_types_outside_the_listing_upload_policy(self):
        boundary = "barter-boundary"
        body = multipart_body(boundary).replace(
            b"Content-Type: image/png", b"Content-Type: image/gif"
        )
        handler = HandlerStub(body, f"multipart/form-data; boundary={boundary}")
        with self.assertRaisesRegex(ValueError, "invalid media type"):
            _read_listing_multipart(handler)

    def test_rejects_unsupported_video_mime_type(self):
        boundary = "barter-boundary"
        body = multipart_body(boundary).replace(
            b"Content-Type: video/mp4", b"Content-Type: video/x-msvideo"
        )
        handler = HandlerStub(body, f"multipart/form-data; boundary={boundary}")
        with self.assertRaisesRegex(ValueError, "invalid media type"):
            _read_listing_multipart(handler)

    def test_accepts_maximum_supported_media_counts_and_valid_listing_minimum(self):
        media = [
            ("images", f"image-{index}.png", "image/png", b"img")
            for index in range(10)
        ] + [
            ("videos", f"video-{index}.mp4", "video/mp4", b"vid")
            for index in range(2)
        ]
        boundary = "barter-boundary"
        handler = HandlerStub(
            multipart_body(boundary, media),
            f"multipart/form-data; boundary={boundary}",
        )
        _, images, videos = _read_listing_multipart(handler)
        try:
            self.assertEqual(len(images), 10)
            self.assertEqual(len(videos), 2)
            valid = [(item.filename, item.size) for item in images[:3]]
            valid_videos = [(videos[0].filename, videos[0].size)]
            self.assertEqual(validate_media(valid, valid_videos), [])
        finally:
            for item in images + videos:
                item.cleanup()

    def test_listing_contract_accepts_upload_limits_and_rejects_missing_or_oversized_media(self):
        at_limits = [
            (f"image-{index}.jpg", 10 * 1024 * 1024)
            for index in range(10)
        ]
        video_limits = [
            (f"video-{index}.mp4", 100 * 1024 * 1024)
            for index in range(2)
        ]
        self.assertEqual(validate_media(at_limits[:3], video_limits[:1]), [])
        self.assertTrue(validate_media(at_limits[:2], video_limits[:1]))
        self.assertTrue(validate_media(at_limits[:3], []))
        self.assertTrue(validate_media(
            [("too-large.jpg", 10 * 1024 * 1024 + 1)] + at_limits[1:3],
            video_limits[:1],
        ))
        self.assertTrue(validate_media(at_limits[:3], [("too-large.mp4", 100 * 1024 * 1024 + 1)]))

    def test_rejects_too_many_media_parts(self):
        media = [
            ("images", f"image-{index}.png", "image/png", b"img")
            for index in range(11)
        ]
        boundary = "barter-boundary"
        handler = HandlerStub(
            multipart_body(boundary, media),
            f"multipart/form-data; boundary={boundary}",
        )
        with self.assertRaisesRegex(ValueError, "too many media files"):
            _read_listing_multipart(handler)

        media = [
            ("videos", f"video-{index}.mp4", "video/mp4", b"vid")
            for index in range(3)
        ]
        handler = HandlerStub(
            multipart_body(boundary, media),
            f"multipart/form-data; boundary={boundary}",
        )
        with self.assertRaisesRegex(ValueError, "too many media files"):
            _read_listing_multipart(handler)

    def test_oversized_media_is_rejected_and_partial_temp_file_is_removed(self):
        boundary = "barter-boundary"
        body = multipart_body(
            boundary,
            [("images", "large.png", "image/png", b"0123456789")],
        )
        handler = HandlerStub(body, f"multipart/form-data; boundary={boundary}")
        created = []
        original_named_temp = tempfile.NamedTemporaryFile

        def capture_temp_file(*args, **kwargs):
            handle = original_named_temp(*args, **kwargs)
            created.append(handle.name)
            return handle

        with patch.object(service, "MAX_IMAGE_SIZE", 5), patch.object(
            service.tempfile, "NamedTemporaryFile", side_effect=capture_temp_file
        ):
            with self.assertRaisesRegex(ValueError, "multipart part too large"):
                _read_listing_multipart(handler)
        self.assertEqual(len(created), 1)
        self.assertFalse(os.path.exists(created[0]))

    def test_reads_chunked_multipart_streams(self):
        boundary = "barter-boundary"
        handler = HandlerStub(
            multipart_body(boundary),
            f"multipart/form-data; boundary={boundary}",
            chunked=True,
        )
        _, images, videos = _read_listing_multipart(handler)
        for item in images + videos:
            item.cleanup()
        self.assertEqual(len(images), 1)
        self.assertEqual(len(videos), 1)


if __name__ == "__main__":
    unittest.main()
