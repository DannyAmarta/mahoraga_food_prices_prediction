"""Small local web application for the experimental forecast service."""
from __future__ import annotations

import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

from food_price_service import PredictionError, load_artifact, predict

ROOT = Path(__file__).resolve().parent
ARTIFACT = Path(os.environ.get("FOOD_PRICE_ARTIFACT", ROOT / "artifacts" / "food_price_model.joblib"))
WEB = ROOT / "web"


class Handler(BaseHTTPRequestHandler):
    server_version = "FoodPriceForecast/1.0"

    def _send(self, status: int, body: bytes, content_type: str) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _json(self, status: int, payload: dict) -> None:
        self._send(status, json.dumps(payload, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8")

    def do_GET(self) -> None:  # noqa: N802
        route = urlparse(self.path).path
        if route == "/":
            path, mime = WEB / "index.html", "text/html; charset=utf-8"
        elif route == "/app.js":
            path, mime = WEB / "app.js", "text/javascript; charset=utf-8"
        elif route == "/style.css":
            path, mime = WEB / "style.css", "text/css; charset=utf-8"
        elif route == "/api/meta":
            try:
                artifact = load_artifact(ARTIFACT)
            except (FileNotFoundError, RuntimeError) as exc:
                return self._json(503, {"error": str(exc)})
            return self._json(200, {
                "commodities": artifact["commodities"],
                "last_data_date": artifact["last_data_date"],
                "max_horizon": artifact["max_horizon"],
                "calendar": artifact["calendar"],
                "caveat": artifact["caveat"],
            })
        else:
            return self._json(404, {"error": "Rute tidak ditemukan."})
        if not path.is_file():
            return self._json(404, {"error": "File antarmuka tidak ditemukan."})
        self._send(200, path.read_bytes(), mime)

    def do_POST(self) -> None:  # noqa: N802
        if urlparse(self.path).path != "/api/predict":
            return self._json(404, {"error": "Rute tidak ditemukan."})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > 4096:
                raise PredictionError("Isi permintaan kosong atau terlalu besar.")
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict):
                raise PredictionError("Format permintaan tidak valid.")
            artifact = load_artifact(ARTIFACT)
            result = predict(artifact, payload.get("commodity"), payload.get("horizon"))
            self._json(200, result)
        except PredictionError as exc:
            self._json(400, {"error": str(exc)})
        except (json.JSONDecodeError, UnicodeDecodeError, TypeError) as exc:
            self._json(400, {"error": f"Permintaan tidak valid: {exc}"})
        except FileNotFoundError as exc:
            self._json(503, {"error": str(exc)})
        except Exception as exc:  # keep internals in server logs, not the response
            self.log_error("Prediction failure: %s", exc)
            self._json(500, {"error": "Prediksi gagal. Periksa log server."})

    def log_message(self, fmt: str, *args) -> None:
        print("%s - %s" % (self.address_string(), fmt % args))


def main() -> None:
    host = os.environ.get("FOOD_PRICE_HOST", "127.0.0.1")
    port = int(os.environ.get("FOOD_PRICE_PORT", "8000"))
    server = ThreadingHTTPServer((host, port), Handler)
    print(f"Food price forecast app: http://{host}:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("Stopping server")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
