#!/usr/bin/env python3
"""
Fetch App Store metadata + download icons/screenshots into the repo (no hotlinking).

This script is intentionally "one-shot" and writes deterministic files so the
GitHub Pages site can stay fully static.
"""

from __future__ import annotations

import argparse
import io
import json
import math
import os
import re
import sys
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable, Optional


try:
    from PIL import Image
except Exception as e:  # pragma: no cover
    print(
        "Missing dependency: Pillow. Install with `python3 -m pip install pillow`.",
        file=sys.stderr,
    )
    raise


ITUNES_BASE = "https://itunes.apple.com/lookup"


def http_get_json(url: str) -> dict[str, Any]:
    with urllib.request.urlopen(url) as resp:
        data = resp.read()
    return json.loads(data.decode("utf-8"))


def http_get_bytes(url: str) -> bytes:
    with urllib.request.urlopen(url) as resp:
        return resp.read()


def slugify(s: str) -> str:
    s = s.strip().lower()
    s = re.sub(r"[’']", "", s)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "app"


def ensure_dir(p: Path) -> None:
    p.mkdir(parents=True, exist_ok=True)


def clamp(x: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, x))


def rgb_to_hex(rgb: tuple[int, int, int]) -> str:
    r, g, b = rgb
    return f"#{r:02x}{g:02x}{b:02x}"


def srgb_luminance(rgb: tuple[int, int, int]) -> float:
    def f(u: float) -> float:
        u = u / 255.0
        return u / 12.92 if u <= 0.04045 else ((u + 0.055) / 1.055) ** 2.4

    r, g, b = rgb
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def choose_text_color(bg: tuple[int, int, int]) -> str:
    # WCAG-ish: pick white text on dark backgrounds and vice versa.
    return "#ffffff" if srgb_luminance(bg) < 0.35 else "#111111"


def kmeans_colors(
    pixels: list[tuple[int, int, int]],
    k: int = 3,
    iters: int = 8,
) -> list[tuple[int, int, int]]:
    if not pixels:
        return [(34, 34, 34)]
    # Deterministic init: spread across the list.
    centers = [pixels[(i * len(pixels)) // k] for i in range(k)]
    for _ in range(iters):
        buckets: list[list[tuple[int, int, int]]] = [[] for _ in range(k)]
        for p in pixels:
            best_i = 0
            best_d = 1e18
            for i, c in enumerate(centers):
                dr = p[0] - c[0]
                dg = p[1] - c[1]
                db = p[2] - c[2]
                d = dr * dr + dg * dg + db * db
                if d < best_d:
                    best_d = d
                    best_i = i
            buckets[best_i].append(p)
        new_centers: list[tuple[int, int, int]] = []
        for i, b in enumerate(buckets):
            if not b:
                new_centers.append(centers[i])
                continue
            r = sum(p[0] for p in b) / len(b)
            g = sum(p[1] for p in b) / len(b)
            b2 = sum(p[2] for p in b) / len(b)
            new_centers.append((int(r), int(g), int(b2)))
        centers = new_centers
    return centers


def saturation(rgb: tuple[int, int, int]) -> float:
    r, g, b = [x / 255.0 for x in rgb]
    mx, mn = max(r, g, b), min(r, g, b)
    if mx == 0:
        return 0.0
    return (mx - mn) / mx


def derive_accent_from_icon(img: Image.Image) -> dict[str, str]:
    # Sample pixels from the icon and choose a saturated cluster as the accent.
    icon = img.convert("RGBA")
    w, h = icon.size
    step = max(1, int(math.sqrt((w * h) / 6000)))
    pixels: list[tuple[int, int, int]] = []
    for y in range(0, h, step):
        for x in range(0, w, step):
            r, g, b, a = icon.getpixel((x, y))
            if a < 200:
                continue
            # Drop near-white and near-black pixels to avoid boring accents.
            lum = srgb_luminance((r, g, b))
            if lum < 0.04 or lum > 0.97:
                continue
            pixels.append((r, g, b))

    centers = kmeans_colors(pixels, k=3, iters=8)
    # Prefer saturation, with a slight preference for mid luminance.
    def score(c: tuple[int, int, int]) -> float:
        sat = saturation(c)
        lum = srgb_luminance(c)
        return sat * 1.2 - abs(lum - 0.45) * 0.4

    centers = sorted(centers, key=score, reverse=True)
    accent = centers[0]
    # Secondary accent: a darker companion of the chosen accent.
    accent2 = (int(accent[0] * 0.65), int(accent[1] * 0.65), int(accent[2] * 0.65))
    return {
        "accent": rgb_to_hex(accent),
        "accent2": rgb_to_hex(accent2),
        "onAccent": choose_text_color(accent),
    }


def first_sentence(text: str, max_len: int = 180) -> str:
    text = re.sub(r"\s+", " ", (text or "").strip())
    if not text:
        return ""
    # Split on sentence-ish boundaries and skip "sentences" that are too short
    # (some listings start with just the app name).
    sentences = re.split(r"(?<=[.!?])\s+", text)
    s = ""
    for cand in sentences[:4]:
        cand = cand.strip()
        if len(cand) >= 40:
            s = cand
            break
    if not s:
        s = sentences[0].strip()
    if len(s) <= max_len:
        return s
    return (s[: max_len - 1].rstrip() + "…").strip()


def best_artwork_url(r: dict[str, Any]) -> Optional[str]:
    for key in ("artworkUrl512", "artworkUrl100", "artworkUrl60"):
        if r.get(key):
            return str(r[key])
    return None


def upgrade_mzstatic_size(url: str, candidates: list[str]) -> list[str]:
    """
    Given a mzstatic image URL, return candidate URLs with larger sizes.
    Apple URLs end with a size-ish tail like .../320x480bb.jpg.
    """
    base = url.rsplit("/", 1)[0]
    return [f"{base}/{c}" for c in candidates]


def download_first_ok(urls: Iterable[str]) -> tuple[str, bytes]:
    last_err: Optional[Exception] = None
    for u in urls:
        try:
            return u, http_get_bytes(u)
        except Exception as e:
            last_err = e
            continue
    raise RuntimeError(f"All download attempts failed. Last error: {last_err}")


def save_image_variants(
    *,
    raw: bytes,
    out_base: Path,
    widths: list[int],
    fmt: str,
    quality: int,
    strip_alpha_bg: Optional[tuple[int, int, int]] = None,
) -> None:
    img = Image.open(io.BytesIO(raw))
    if strip_alpha_bg is not None and img.mode in ("RGBA", "LA"):
        bg = Image.new("RGB", img.size, strip_alpha_bg)
        bg.paste(img, mask=img.split()[-1])
        img = bg
    else:
        img = img.convert("RGB")

    for w in widths:
        scale = w / img.size[0]
        h = int(round(img.size[1] * scale))
        resized = img.resize((w, h), Image.Resampling.LANCZOS)
        out_path = out_base.with_name(f"{out_base.stem}-{w}.{fmt}")
        if fmt == "webp":
            resized.save(out_path, "WEBP", quality=quality, method=6)
        else:
            pil_fmt = "JPEG" if fmt.lower() in ("jpg", "jpeg") else fmt.upper()
            resized.save(out_path, pil_fmt, quality=quality, optimize=True, progressive=True)


@dataclass
class AppSpec:
    track_id: int
    website: Optional[str] = None
    featured: bool = False
    coming_soon: bool = False
    repo_page: Optional[str] = None  # e.g. "/volliq/"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--country", default="us")
    parser.add_argument(
        "--out-dir",
        default="appstore-assets",
        help="Output directory (relative to repo root).",
    )
    parser.add_argument("--limit-shots", type=int, default=6)
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[1]
    out_dir = repo_root / args.out_dir
    ensure_dir(out_dir)

    apps: list[AppSpec] = [
        AppSpec(6821212934, featured=True, repo_page="/volliq/"),
        AppSpec(6833699460, featured=True, repo_page="/honeydinner/"),
        # Spotter is intentionally omitted here (not live on the App Store yet).
        AppSpec(6771521607, website="https://pepyeah.com"),
        AppSpec(6773212380),
        AppSpec(6782519300),
        AppSpec(6826293552),
    ]

    all_apps: list[dict[str, Any]] = []
    missing: list[int] = []

    for spec in apps:
        url = f"{ITUNES_BASE}?id={spec.track_id}&country={args.country}"
        j = http_get_json(url)
        if j.get("resultCount", 0) < 1:
            missing.append(spec.track_id)
            continue
        r = j["results"][0]

        track_id = int(r["trackId"])
        name = str(r.get("trackName") or "").strip()
        slug = slugify(name) if name else str(track_id)
        app_out = out_dir / slug
        ensure_dir(app_out)

        # Metadata
        artwork_url = best_artwork_url(r)
        screenshot_urls = [str(u) for u in r.get("screenshotUrls", [])][: args.limit_shots]
        description = first_sentence(str(r.get("description") or ""))
        track_view_url = str(r.get("trackViewUrl") or "")

        # Icon
        accent_info: dict[str, str] = {"accent": "#222222", "accent2": "#111111", "onAccent": "#ffffff"}
        icon_rel = None
        if artwork_url:
            icon_candidates = upgrade_mzstatic_size(artwork_url, ["1024x1024bb.png", "1024x1024bb.jpg", "512x512bb.png", "512x512bb.jpg"])
            used_url, icon_raw = download_first_ok(icon_candidates)
            icon_src = app_out / "icon-src"
            icon_src.write_bytes(icon_raw)

            icon_img = Image.open(io.BytesIO(icon_raw))
            accent_info = derive_accent_from_icon(icon_img)

            # Variants
            save_image_variants(
                raw=icon_raw,
                out_base=app_out / "icon",
                widths=[128, 256, 512],
                fmt="png",
                quality=90,
                strip_alpha_bg=(255, 255, 255),
            )
            icon_rel = f"/{args.out_dir}/{slug}/icon-256.png"
        else:
            used_url = None

        # Screenshots
        shots: list[dict[str, str]] = []
        shot_size_candidates = [
            "1290x2796bb.jpg",
            "1284x2778bb.jpg",
            "1320x2868bb.jpg",
            "1242x2688bb.jpg",
            "1125x2436bb.jpg",
            "1080x2340bb.jpg",
            "640x960bb.jpg",
            "320x480bb.jpg",
        ]
        for i, s in enumerate(screenshot_urls, start=1):
            candidates = upgrade_mzstatic_size(s, shot_size_candidates)
            try:
                _, raw = download_first_ok(candidates)
            except Exception:
                continue

            base = app_out / f"shot-{i}"
            # Save web variants (webp for size + jpg fallback)
            save_image_variants(raw=raw, out_base=base, widths=[360, 720], fmt="webp", quality=78)
            save_image_variants(raw=raw, out_base=base, widths=[360, 720], fmt="jpg", quality=82)
            shots.append(
                {
                    "webp360": f"/{args.out_dir}/{slug}/shot-{i}-360.webp",
                    "webp720": f"/{args.out_dir}/{slug}/shot-{i}-720.webp",
                    "jpg360": f"/{args.out_dir}/{slug}/shot-{i}-360.jpg",
                    "jpg720": f"/{args.out_dir}/{slug}/shot-{i}-720.jpg",
                }
            )

        all_apps.append(
            {
                "trackId": track_id,
                "name": name,
                "slug": slug,
                "description": description,
                "trackViewUrl": track_view_url,
                "website": spec.website,
                "repoPage": spec.repo_page,
                "featured": bool(spec.featured),
                "accent": accent_info["accent"],
                "accent2": accent_info["accent2"],
                "onAccent": accent_info["onAccent"],
                "icon": icon_rel,
                "screenshots": shots,
            }
        )

    # Write site-consumable data file.
    data_out = out_dir / "apps.json"
    data_out.write_text(json.dumps({"apps": all_apps, "missing": missing}, indent=2) + "\n", encoding="utf-8")

    print(f"Wrote {data_out.relative_to(repo_root)} with {len(all_apps)} apps.")
    if missing:
        print("Missing lookups for:", ", ".join(str(x) for x in missing))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

