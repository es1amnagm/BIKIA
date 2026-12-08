import json
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from barter_bot.listing.checks import MediaItem
from barter_bot.listing.publish import PublishClient


class PublishHandler(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def do_POST(self):
        length = int(self.headers["Content-Length"])
        self.server.request_body = self.rfile.read(length)
        self.server.request_headers = self.headers
        response = json.dumps({
            "success": True,
            "data": {"id": "listing-123", "status": "PENDING_AI_REVIEW"},
            "warnings": {"message": "Some videos failed to upload"},
        }).encode()
        self.send_response(201)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(response)))
        self.end_headers()
        self.wfile.write(response)


class PublishClientStreamTests(unittest.TestCase):
    def test_streams_file_media_with_auth_idempotency_and_response_warnings(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), PublishHandler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with tempfile.TemporaryDirectory() as directory:
                image_path = Path(directory) / "image.png"
                video_path = Path(directory) / "video.mov"
                image_path.write_bytes(b"image-bytes")
                video_path.write_bytes(b"video-bytes")

                result = PublishClient(
                    f"http://127.0.0.1:{server.server_port}",
                    timeout=3,
                ).publish(
                    {"title": "Scrap material"},
                    [MediaItem("image.png", path=str(image_path), content_type="image/png")],
                    [MediaItem("video.mov", path=str(video_path), content_type="video/quicktime")],
                    access_token="test-access-token",
                    idempotency_key="7c7f5a46-f7ac-420f-932a-f8f7166a4283",
                )

                body = server.request_body
                headers = server.request_headers
                self.assertEqual(headers["Authorization"], "Bearer test-access-token")
                self.assertEqual(
                    headers["Idempotency-Key"],
                    "7c7f5a46-f7ac-420f-932a-f8f7166a4283",
                )
                self.assertEqual(int(headers["Content-Length"]), len(body))
                self.assertIn(b'filename="image.png"', body)
                self.assertIn(b"Content-Type: image/png", body)
                self.assertIn(b'filename="video.mov"', body)
                self.assertIn(b"Content-Type: video/quicktime", body)
                self.assertEqual(result["state"], "COMPLETED")
                self.assertEqual(result["listing_id"], "listing-123")
                self.assertEqual(result["listing_status"], "PENDING_AI_REVIEW")
                self.assertEqual(result["warnings"]["message"], "Some videos failed to upload")
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=3)


if __name__ == "__main__":
    unittest.main()
