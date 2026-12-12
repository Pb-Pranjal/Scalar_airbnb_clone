"""Download optimized Nestly photo pools from Pixabay.

Run from any directory after setting PIXABAY_API_KEY in the environment:
    python backend/scripts/download_photos.py

Dependencies: python -m pip install Pillow requests
"""
from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from io import BytesIO
import json
import os
from pathlib import Path
import sys
import threading
import time
from typing import Any

try:
    import requests
    from PIL import Image
except ImportError as exc:
    print("Missing dependency. Install the script requirements with `python -m pip install Pillow requests`.", file=sys.stderr)
    raise SystemExit(2) from exc


ROOT = Path(__file__).resolve().parents[2]
POOL_ROOT = ROOT / "frontend" / "public" / "listings" / "pool"
CREDITS_PATH = POOL_ROOT / "credits.json"
API_URL = "https://pixabay.com/api/"
REQUEST_TIMEOUT_SECONDS = 15
RETRIES = 2
WORKERS = 3
TIME_LIMIT_SECONDS = 10 * 60
SEARCH_PAUSE_SECONDS = 1.0
PHOTOS_PER_THEME = 8
MAX_CANDIDATES_PER_THEME = 20
MAX_SEARCH_PAGES = 5
MAX_FILE_BYTES = 150 * 1024
MAX_TOTAL_BYTES = 40 * 1024 * 1024
PROGRESS_EVERY = 20

THEMES = {
    "beach": "goa beach villa",
    "pool-villa": "infinity pool villa",
    "mountain-cabin": "mountain cabin",
    "fort-haveli": "rajasthan haveli fort palace",
    "backwater-houseboat": "kerala houseboat backwaters",
    "treehouse": "treehouse in tropical forest",
    "farm": "india farm stay plantation",
    "lake": "lake house india",
    "city-design": "modern design apartment india",
    "tiny-home": "tiny house cabin india",
    "mansion": "heritage mansion india",
    "countryside": "countryside cottage india",
}

_progress_lock = threading.Lock()
_progress_count = 0
_seen_ids: set[int] = set()
_seen_lock = threading.Lock()
_search_pace_lock = threading.Lock()
_next_search_at = 0.0
_started_at = 0.0


class DownloadError(Exception):
    pass


def _remaining_seconds() -> float:
    return max(0.0, TIME_LIMIT_SECONDS - (time.monotonic() - _started_at))


def _pace_search_request() -> None:
    """Throttle every API attempt, including retries, to at most 60 starts/minute."""
    global _next_search_at
    with _search_pace_lock:
        now = time.monotonic()
        delay = max(0.0, _next_search_at - now)
        if delay:
            time.sleep(min(delay, _remaining_seconds()))
        if _remaining_seconds() <= 0:
            raise DownloadError("10-minute time limit reached")
        _next_search_at = time.monotonic() + SEARCH_PAUSE_SECONDS


def _retry_after_seconds(value: str | None, attempt: int) -> float:
    if value:
        try:
            return max(1.0, min(60.0, float(value)))
        except ValueError:
            try:
                date = parsedate_to_datetime(value)
                if date.tzinfo is None:
                    date = date.replace(tzinfo=timezone.utc)
                return max(1.0, min(60.0, (date - datetime.now(timezone.utc)).total_seconds()))
            except (TypeError, ValueError, OverflowError):
                pass
    return float(attempt + 1)


def _get_bytes(url: str, *, params: dict[str, Any] | None = None) -> bytes:
    """GET with a 15-second per-request timeout and two retries; never log request URLs."""
    last_error = "request failed"
    is_search = params is not None
    for attempt in range(RETRIES + 1):
        remaining = _remaining_seconds()
        if remaining <= 0:
            raise DownloadError("10-minute time limit reached")
        if is_search:
            _pace_search_request()
            remaining = _remaining_seconds()
        try:
            response = requests.get(url, params=params, timeout=min(REQUEST_TIMEOUT_SECONDS, remaining))
        except requests.RequestException as exc:
            # Do not include exception text: requests exceptions can contain a full URL.
            last_error = type(exc).__name__
            response = None
        if response is not None:
            if response.status_code == 429:
                last_error = "HTTP 429"
                retry_delay = _retry_after_seconds(response.headers.get("Retry-After"), attempt)
                response.close()
                if attempt < RETRIES and _remaining_seconds() > 0:
                    time.sleep(min(retry_delay, _remaining_seconds()))
                    continue
                break
            if response.status_code >= 400:
                last_error = f"HTTP {response.status_code}"
                response.close()
            else:
                try:
                    payload = response.content
                finally:
                    response.close()
                return payload
        if attempt < RETRIES and _remaining_seconds() > 0:
            time.sleep(min(float(attempt + 1), _remaining_seconds()))
    raise DownloadError(last_error)


def _claim_image_id(image_id: int) -> bool:
    with _seen_lock:
        if image_id in _seen_ids:
            return False
        _seen_ids.add(image_id)
        return True


def _search_theme(theme: str, query: str, api_key: str) -> tuple[list[dict[str, Any]], list[str]]:
    candidates: list[dict[str, Any]] = []
    failures: list[str] = []
    q = query[:100]
    for page in range(1, MAX_SEARCH_PAGES + 1):
        if len(candidates) >= MAX_CANDIDATES_PER_THEME or _remaining_seconds() <= 0:
            break
        params = {
            "key": api_key,
            "q": q,
            "image_type": "photo",
            "orientation": "horizontal",
            "safesearch": "true",
            "per_page": 20,
            "page": page,
        }
        try:
            payload = _get_bytes(API_URL, params=params)
        except DownloadError as exc:
            failures.append(f"{theme} search page {page}: {exc}")
            break
        try:
            data = json.loads(payload.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            failures.append(f"{theme} search page {page}: invalid JSON response")
            break

        hits = data.get("hits", []) if isinstance(data, dict) else []
        if not isinstance(hits, list):
            failures.append(f"{theme} search page {page}: response has no hits list")
            break
        for hit in hits:
            if not isinstance(hit, dict):
                continue
            try:
                image_id = int(hit.get("id"))
                width = int(hit.get("imageWidth", 0))
                height = int(hit.get("imageHeight", 0))
            except (TypeError, ValueError):
                continue
            image_url = hit.get("largeImageURL")
            if not image_id or not image_url or width < 1200 or height <= 0 or width <= height:
                continue
            if not _claim_image_id(image_id):
                continue
            candidates.append({
                "id": image_id,
                "image_url": image_url,
                "page_url": hit.get("pageURL", ""),
                "user": hit.get("user", "Unknown"),
                "width": width,
                "height": height,
            })
            if len(candidates) >= MAX_CANDIDATES_PER_THEME:
                break
        if not hits:
            break
    if len(candidates) < PHOTOS_PER_THEME:
        failures.append(f"{theme}: found only {len(candidates)} unique eligible images; need {PHOTOS_PER_THEME}")
    return candidates, failures


def _jpeg_under_limit(payload: bytes) -> bytes:
    try:
        with Image.open(BytesIO(payload)) as source:
            source.load()
            if source.width < 1200 or source.width <= source.height:
                raise DownloadError("image is under 1200px wide or is not landscape")
            image = source.convert("RGB")
    except DownloadError:
        raise
    except Exception as exc:
        raise DownloadError("download was not a readable image") from exc

    if image.width > 1200:
        new_height = max(1, round(image.height * 1200 / image.width))
        image = image.resize((1200, new_height), Image.Resampling.LANCZOS)

    while True:
        for quality in (86, 78, 70, 62, 54, 46, 40, 34):
            output = BytesIO()
            image.save(output, format="JPEG", quality=quality, optimize=True)
            result = output.getvalue()
            if len(result) < MAX_FILE_BYTES:
                return result
        if image.width <= 900:
            raise DownloadError("image could not be compressed below 150 KB")
        new_width = max(900, image.width - 80)
        new_height = max(1, round(image.height * new_width / image.width))
        image = image.resize((new_width, new_height), Image.Resampling.LANCZOS)


def _download_theme(theme: str, candidates: list[dict[str, Any]]) -> tuple[list[dict[str, str]], list[str]]:
    global _progress_count
    credits: list[dict[str, str]] = []
    failures: list[str] = []
    for candidate in candidates:
        if len(credits) >= PHOTOS_PER_THEME:
            break
        if _remaining_seconds() <= 0:
            failures.append(f"{theme}: remaining downloads skipped after 10-minute time limit")
            break
        filename = f"{len(credits) + 1}.jpg"
        destination = POOL_ROOT / theme / filename
        try:
            payload = _get_bytes(candidate["image_url"])
            optimized = _jpeg_under_limit(payload)
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(optimized)
            credits.append({
                "theme": theme,
                "file": f"{theme}/{filename}",
                "pixabay_page_url": candidate["page_url"],
                "uploader": candidate["user"],
            })
        except Exception as exc:
            try:
                destination.unlink(missing_ok=True)
            except OSError:
                pass
            reason = str(exc) if isinstance(exc, DownloadError) else type(exc).__name__
            failures.append(f"{theme}/{filename} (image id {candidate['id']}): {reason}")
        finally:
            with _progress_lock:
                _progress_count += 1
                if _progress_count % PROGRESS_EVERY == 0:
                    elapsed = int(time.monotonic() - _started_at)
                    print(f"Progress: {_progress_count} image files attempted ({elapsed}s elapsed)", flush=True)

    if len(credits) < PHOTOS_PER_THEME:
        failures.append(f"{theme}: saved {len(credits)} photos; target is {PHOTOS_PER_THEME}")
    return credits, failures


def main() -> int:
    global _started_at
    api_key = os.environ.get("PIXABAY_API_KEY", "").strip()
    if not api_key:
        print("PIXABAY_API_KEY is missing. Set it in your terminal environment, then rerun this script.", file=sys.stderr)
        return 2

    _started_at = time.monotonic()
    POOL_ROOT.mkdir(parents=True, exist_ok=True)
    print(f"Searching {len(THEMES)} themes, targeting {PHOTOS_PER_THEME} photos each (max 10 minutes).")

    candidates_by_theme: dict[str, list[dict[str, Any]]] = {}
    failures: list[str] = []
    for theme, query in THEMES.items():
        if _remaining_seconds() <= 0:
            failures.append("Global 10-minute time limit reached during searches")
            candidates_by_theme[theme] = []
            continue
        candidates, search_failures = _search_theme(theme, query, api_key)
        candidates_by_theme[theme] = candidates
        failures.extend(search_failures)
        print(f"Search ready: {theme} ({len(candidates)} unique eligible candidates)", flush=True)

    all_credits: list[dict[str, str]] = []
    executor = ThreadPoolExecutor(max_workers=WORKERS)
    futures = {executor.submit(_download_theme, theme, candidates): theme
               for theme, candidates in candidates_by_theme.items()}
    try:
        for future in as_completed(futures, timeout=max(0.1, _remaining_seconds())):
            try:
                credits, theme_failures = future.result()
                all_credits.extend(credits)
                failures.extend(theme_failures)
            except Exception as exc:
                failures.append(f"{futures[future]}: {type(exc).__name__}")
    except TimeoutError:
        failures.append("Global 10-minute time limit reached; unfinished theme downloads were skipped")
        for future in futures:
            future.cancel()
    finally:
        executor.shutdown(wait=False, cancel_futures=True)

    credits_payload = {
        "source": "Pixabay",
        "photos": sorted(all_credits, key=lambda item: (item["theme"], int(Path(item["file"]).stem))),
    }
    CREDITS_PATH.write_text(json.dumps(credits_payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    counts = {theme: 0 for theme in THEMES}
    for credit in all_credits:
        counts[credit["theme"]] += 1
    for theme, count in counts.items():
        suffix = "  WARNING: fewer than 6 photos" if count < 6 else ""
        print(f"{theme}: {count} photos{suffix}")

    image_files = [path for path in POOL_ROOT.rglob("*.jpg") if path.is_file()]
    total_bytes = sum(path.stat().st_size for path in image_files)
    oversized = [path for path in image_files if path.stat().st_size >= MAX_FILE_BYTES]
    if total_bytes > MAX_TOTAL_BYTES:
        failures.append(f"Photo pool is over 40 MB ({total_bytes / 1024 / 1024:.2f} MB)")
    if oversized:
        failures.extend(f"{path.relative_to(ROOT)}: not under 150 KB" for path in oversized)
    print(f"Saved {len(all_credits)} photos; total pool size {total_bytes / 1024 / 1024:.2f} MB.")
    if failures:
        print("Failures/skips:")
        for failure in failures:
            print(f"- {failure}")
        print("Review partial pools with python backend/scripts/build_photo_contact_sheet.py")
        return 1
    print(f"Credits saved to {CREDITS_PATH.relative_to(ROOT)} (contains no API key).")
    print("Next: run python backend/scripts/build_photo_contact_sheet.py")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
