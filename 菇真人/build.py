"""Bundle D:/疯狂病毒/菇真人/ (including unified Phase 2 artwork) into standalone 菇真人试玩.html."""
from pathlib import Path
import base64
import json

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "菇真人试玩.html"
ASSETS_DIR = ROOT / "assets"

JS_ORDER = [
    "data.js",
    "art-renderer.js",
    "systems.js",
    "audio.js",
    "combat-spells.js",
    "vfx-engine.js",
    "battle-engine.js",
    "world-sim.js",
    "map-renderer.js",
    "app.js",
]


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8-sig")


def collect_assets() -> dict:
    assets = {}
    if not ASSETS_DIR.is_dir():
        return assets
    for p in sorted(ASSETS_DIR.iterdir()):
        if not p.is_file() or p.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
            continue
        if p.stat().st_size < 100:
            continue
        ext = "jpeg" if p.suffix.lower() in {".jpg", ".jpeg"} else p.suffix.lower().lstrip(".")
        b64 = base64.b64encode(p.read_bytes()).decode("ascii")
        assets[p.stem] = f"data:image/{ext};base64,{b64}"
    return assets


def build():
    html = read_text(ROOT / "index.html")
    css = read_text(ROOT / "style.css")
    assets = collect_assets()

    html = html.replace('<link rel="stylesheet" href="style.css" />', f"<style>\n{css}\n</style>")

    scripts_block = []
    if assets:
        scripts_block.append(f"<script>window.GzrAssets = {json.dumps(assets, ensure_ascii=False)};</script>")
    for name in JS_ORDER:
        tag = f'<script src="{name}"></script>'
        assert tag in html, f"Missing script tag {tag}"
        html = html.replace(tag, "")
        scripts_block.append(f"<script>\n/* === {name} === */\n{read_text(ROOT / name)}\n</script>")

    html = html.replace("</body>", "\n".join(scripts_block) + "\n</body>")
    OUT.write_text(html, encoding="utf-8")
    print(f"Built {OUT} ({OUT.stat().st_size:,} bytes, {len(assets)} embedded images)")


if __name__ == "__main__":
    build()
