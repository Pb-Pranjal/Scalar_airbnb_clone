"""Build a local HTML review sheet for downloaded Nestly photo pools."""
from __future__ import annotations

import argparse
from html import escape
import os
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
POOL_ROOT = ROOT / "frontend" / "public" / "listings" / "pool"
DEFAULT_OUTPUT = ROOT / "photo-contact-sheet.html"
THEMES = (
    "beach", "pool-villa", "mountain-cabin", "fort-haveli", "backwater-houseboat",
    "treehouse", "farm", "lake", "city-design", "tiny-home", "mansion", "countryside",
)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT,
                        help=f"output HTML path (default: {DEFAULT_OUTPUT})")
    args = parser.parse_args()
    output = args.output.resolve()

    sections: list[str] = []
    counts: dict[str, int] = {}
    for theme in THEMES:
        theme_dir = POOL_ROOT / theme
        photos = sorted(theme_dir.glob("*.jpg"), key=lambda path: path.name.lower()) if theme_dir.exists() else []
        counts[theme] = len(photos)
        cards = []
        for photo in photos:
            relative = Path("frontend") / "public" / "listings" / "pool" / theme / photo.name
            image_src = Path(os.path.relpath(ROOT / relative, output.parent)).as_posix()
            cards.append(
                '<figure class="card">'
                f'<a href="{escape(image_src, quote=True)}"><img loading="lazy" src="{escape(image_src, quote=True)}" alt="{escape(theme)} {escape(photo.name)}"></a>'
                f'<figcaption>{escape(theme)}/{escape(photo.name)}<br><span>{photo.stat().st_size / 1024:.1f} KB</span></figcaption>'
                '</figure>'
            )
        empty = '<p class="empty">No JPG photos found for this theme yet.</p>' if not cards else ''
        sections.append(f'<section><h2>{escape(theme)} <small>({len(photos)} photos)</small></h2>{empty}'
                        f'<div class="grid">{"".join(cards)}</div></section>')

    body = "\n".join(sections)
    html = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Nestly photo pool review</title>
<style>
*{{box-sizing:border-box}}body{{margin:0;padding:28px;background:#f7f7f7;color:#222;font:15px/1.45 system-ui,sans-serif}}
h1{{margin:0 0 6px}}.intro{{color:#666;margin:0 0 28px}}section{{margin:30px 0}}h2{{font-size:20px;margin:0 0 12px;text-transform:capitalize}}h2 small{{font-size:13px;color:#777;font-weight:400}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}}.card{{margin:0;background:white;border:1px solid #ddd;border-radius:10px;overflow:hidden}}
.card img{{display:block;width:100%;aspect-ratio:3/2;object-fit:cover;background:#e5e5e5}}figcaption{{padding:9px 11px;font-size:13px;overflow-wrap:anywhere}}figcaption span{{color:#777}}
.empty{{padding:24px;background:white;border-radius:10px;color:#666}}
</style></head><body><h1>Nestly photo pool review</h1>
<p class="intro">Open this file locally, review each image, and delete any unwanted JPG from its pool folder.</p>
{body}</body></html>'''
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(html, encoding="utf-8")
    print(f"Wrote {output}")
    for theme, count in counts.items():
        suffix = "  WARNING: fewer than 6 photos" if count < 6 else ""
        print(f"{theme}: {count} photos{suffix}")
    print(f"Total photos: {sum(counts.values())}")
    folder_bytes = sum(path.stat().st_size for path in POOL_ROOT.rglob("*") if path.is_file()) if POOL_ROOT.exists() else 0
    print(f"Total pool folder size: {folder_bytes / 1024 / 1024:.2f} MB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
