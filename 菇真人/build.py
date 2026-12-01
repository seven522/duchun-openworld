"""Build offline editions of the world game and the mountain-gate duel."""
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
    "shadow-stage.js",
    "shadow-hero.js",
    "shadow-toad.js",
    "shadow-play.js",
    "vfx-engine.js",
    "spine-hero-data.js",
    "spine-rig.js",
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


def bundle(html, out, scripts, assets):
    scripts_block = []
    if assets:
        scripts_block.append(f"<script>window.GzrAssets = {json.dumps(assets, ensure_ascii=False)};</script>")
    for name in scripts:
        tag = f'<script src="{name}"></script>'
        assert tag in html, f"Missing script tag {tag}"
        html = html.replace("  " + tag, "").replace(tag, "")
        scripts_block.append(f"<script>\n/* === {name} === */\n{read_text(ROOT / name)}\n</script>")

    html = html.replace("</body>", "\n".join(scripts_block) + "\n</body>")
    out.write_text(html, encoding="utf-8")
    print(f"Built {out} ({out.stat().st_size:,} bytes, {len(assets)} embedded images)")


def build():
    assets = collect_assets()
    html = read_text(ROOT / "index.html")
    for name in ("style.css", "world-art.css", "herbarium.css"):
        tag = f'<link rel="stylesheet" href="{name}" />'
        assert tag in html, f"Missing stylesheet {name}"
        html = html.replace(tag, f"<style>\n{read_text(ROOT / name)}\n</style>")
    bundle(html, OUT, JS_ORDER, assets)

    duel_scripts = [name for name in JS_ORDER if name not in {"art-renderer.js", "map-renderer.js", "combat-spells.js", "spine-hero-data.js", "spine-rig.js", "app.js"}]
    duel = read_text(ROOT / "mire-duel.html")
    duel = duel.replace('<link rel="stylesheet" href="shadow-duel.css" />', f"<style>\n{read_text(ROOT / 'shadow-duel.css')}\n</style>")
    shadow_edition = ROOT.parent / "菇真人·菌影戏.html"
    bundle(duel, shadow_edition, [*duel_scripts, "mire-duel.js"], {})
    # Keep the earlier desktop play link opening the current encounter.
    (ROOT.parent / "菇真人·山门试剑.html").write_bytes(shadow_edition.read_bytes())


if __name__ == "__main__":
    build()
