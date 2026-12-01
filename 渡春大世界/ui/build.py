"""Build the standalone atlas edition from the adjacent game source and the UI overlays."""
from pathlib import Path
import base64
import json
import re

UI = Path(__file__).resolve().parent
GAME = UI.parent
OUT = GAME.parent / "渡春大世界·山河界面.html"
ASSETS = {}


def read(path):
    return path.read_text(encoding="utf-8-sig")


def once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Expected one occurrence of {old!r}, found {text.count(old)}")
    return text.replace(old, new, 1)


def include_asset(name):
    if name not in ASSETS:
        candidates = [root / name for root in (GAME, GAME.parent / "渡春", GAME.parent / "灵兽坊")]
        file = next(p for p in candidates if p.is_file() and p.stat().st_size > 100)
        ext = {"jpg": "jpeg"}.get(file.suffix[1:], file.suffix[1:])
        ASSETS[name] = f"data:image/{ext};base64," + base64.b64encode(file.read_bytes()).decode("ascii")
    return "window.AtlasAssets[" + json.dumps(name) + "]"

def menu_copy(src):
    # These pictograms prefix written labels in the original interface. Strip the
    # prefixes while preserving glyph-only controls, item icons and keyboard hints.
    signs = "🏮⚡🧭🎯💑⛵🔒🐾🔥⚗📜👑📣🔨🌀🤝⚔🌱📖🧙⚒📍🗺🛡✨💎🔮🏆🛒🎁💰🍵💬🐉🪷🎲🏔🏯🪙⏳🌙📦🌿🪄📯"
    return re.sub("[" + re.escape(signs) + "]\ufe0f? +", "", src)


def make_app(src):
    src = once(src, 'let state = Sim.load() || Sim.createWorld("dockhand");',
               'const restoredGame = Sim.load();\n  let chosenJourney = Boolean(restoredGame);\n  let state = restoredGame || Sim.createWorld("dockhand");')
    start = src.index('el("originGrid").innerHTML = D.ORIGINS.map')
    finish = src.index('el("originModal").classList.remove("hidden");', start)
    src = src[:start] + "window.AtlasOrigin.render(D, chosenJourney, state.originId);\n    " + src[finish:]
    src = once(src, "function closeOriginModal() {", "function closeOriginModal() {\n    if (!chosenJourney) return;")
    src = once(src, "state = Sim.createWorld(card.dataset.pickOrigin);", "chosenJourney = true;\n      state = Sim.createWorld(card.dataset.pickOrigin);")
    src = once(src, "saveAccum = 0;\n        Sim.save(state);", "saveAccum = 0;\n        if (chosenJourney) Sim.save(state);")
    src = src.replace("Sim.save(state);", "saveJourney();")
    src = once(src, "let savedSpeedBeforeModal = 1;", "let savedSpeedBeforeModal = state.speed || 1;\n  let worldSpeedBeforeModal = null;")
    src = once(src, "function pauseForModal() {",
               "function saveJourney() {\n    if (chosenJourney) Sim.save(worldSpeedBeforeModal === null ? state : { ...state, speed: worldSpeedBeforeModal });\n  }\n\n  function pauseForModal() {\n    if (worldSpeedBeforeModal === null) worldSpeedBeforeModal = state.speed;")
    src = once(src, "state.speed = savedSpeedBeforeModal || 1;\n      syncSpeedButtons();",
               "state.speed = worldSpeedBeforeModal ?? state.speed;\n      worldSpeedBeforeModal = null;\n      syncSpeedButtons();")
    src = once(src, "state = Sim.createWorld(card.dataset.pickOrigin);\n      selectedBeastUid",
               "state = Sim.createWorld(card.dataset.pickOrigin);\n      worldSpeedBeforeModal = state.speed;\n      savedSpeedBeforeModal = state.speed;\n      selectedBeastUid")
    src = once(src, "state.speed = spd;\n    if (spd > 0)", "state.speed = spd;\n    saveJourney();\n    if (spd > 0)")
    src = once(src, '  refreshHud();\n  requestAnimationFrame(frame);\n})();',
               '  refreshHud();\n  if (!chosenJourney) openOriginModal();\n  requestAnimationFrame(frame);\n})();')
    src = src.replace('if (openDrawerTab === "sanctuary") renderDrawerBody(false);',
                      'if (openDrawerTab === "sanctuary" && state.speed > 0) renderDrawerBody(false);')
    src = once(src, 'AudioFX.isEnabled() ? "🔊" : "🔇"', 'AudioFX.isEnabled() ? "有声" : "静音"')
    # Preserve native Space/Enter on buttons. In particular Enter on the edition's
    # map/menus must never fire the engine's global "enter nearest settlement" shortcut.
    src = once(src, 'if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;',
               'if (e.target.matches?.("input,select,textarea") || (e.target.closest?.("button,summary") && (e.code === "Enter" || e.code === "Space"))) return;')
    src = src.replace("喂兽升Lv.2 → 首次进化", "将灵兽养至二级，试着进化")
    return re.sub(r'"(assets/[\w-]+\.(?:jpg|webp|png))"', lambda m: include_asset(m[1]), menu_copy(src))


def make_map(src):
    anchor = 'buildTerrain(terrainCanvas.getContext("2d"), D.MAP_W, D.MAP_H, terrainScale);'
    src = once(src, anchor, anchor + "\n    window.AtlasCartography.decorate(terrainCanvas, terrainScale);")
    src = once(src, "const terrainScale = 0.4;", "const terrainScale = 0.75;")
    palette = {
        "#1d201c":"#f2eddf", "#151715":"#e9e4d6", "#0e100e":"#e0d9c8",
        "235, 230, 215, 0.032":"77, 82, 68, 0.065",
        "18, 25, 27, 0.92":"111, 139, 127, 0.42",
        "44, 64, 70, 0.52":"152, 178, 165, 0.37",
        "92, 126, 134, 0.24":"177, 197, 177, 0.23",
        "196, 214, 218, 0.14":"193, 208, 192, 0.22",
        "42, 62, 68, 0.42":"107, 140, 130, 0.33",
        "222, 214, 196, 0.18":"97, 87, 68, 0.38",
        "235, 228, 212, 0.065":"91, 91, 69, 0.17",
        "235, 228, 212, 0.25":"104, 94, 73, 0.42",
        "214, 198, 168, 0.10":"145, 120, 88, 0.18",
        "42, 46, 44, 0.74":"104, 115, 100, 0.16",
        "16, 18, 16, 0.08":"112, 123, 103, 0.04",
        "235, 230, 215, 0.55":"42, 60, 50, 0.96",
        "235, 230, 215, 0.16":"76, 92, 77, 0.26",
        "235, 230, 215, 0.5":"46, 66, 57, 0.7",
        "243, 239, 230, 0.42":"129, 49, 38, 0.75",
        "243, 239, 230, 0.78":"143, 55, 40, 0.95"
    }
    for old, new in palette.items():
        src = src.replace(old, new)
    # Contrast for landmarks and harvestable items on light parchment.
    src = once(src, '// Traditional ink pavilion roof emblem\n        g.fillStyle = "#f3efe6";',
               '// Traditional ink pavilion roof emblem\n        g.fillStyle = "#423e31";')
    src = once(src, 'g.fillStyle = "#141614";\n        g.fillRect(-3, 5, 6, 7);',
               'g.fillStyle = "#f4eede";\n        g.fillRect(-3, 5, 6, 7);')
    src = src.replace('rgba(243, 239, 230, 0.85)" : "rgba(243, 239, 230, 0.36)', 'rgba(87, 69, 53, 0.7)" : "rgba(97, 88, 66, 0.45)')
    src = once(src, 'g.fillStyle = "#f3efe6";\n        g.beginPath();\n        g.moveTo(0, -7);',
               'g.fillStyle = "#3f6553";\n        g.beginPath();\n        g.moveTo(0, -7);')
    src = once(src, 'drawLabelPill(g, 0, lm.radius + 16, lm.name,', 'drawLabelPill(g, near ? -55 : 0, lm.radius + 16, lm.name,')
    return src


def build():
    html = read(GAME / "index.html")
    html = re.sub(r"<title>.*?</title>", "<title>渡春 · 山河</title>", html)
    start = html.index('>', html.index('<div id="app"')) + 1
    end = html.index('<section id="drawerModal"')
    html = html[:start] + "\n" + read(UI / "map-shell.html") + "\n" + html[end:]
    html = re.sub(r'<section id="originModal".*?</section>', lambda _: read(UI / "origin-shell.html"), html, count=1, flags=re.S)
    labels = dict(drawerModal="修行手册", auctionModal="九州万宝拍卖会")
    titles = dict(
        townModal="townTitle", battleModal="battleTitle", saintModal="saintBeastTitle",
        riftModal="riftTitle", npcModal="npcModalName", omenModal="omenTitle",
        storyModal="storyTitle", expeditionModal="expeditionTitle",
        tournamentModal="tournamentTitle", letterModal="letterTitle"
    )
    for modal in [*labels, *titles]:
        label = f'aria-label="{labels[modal]}"' if modal in labels else f'aria-labelledby="{titles[modal]}"'
        html = once(html, f'<section id="{modal}"', f'<section id="{modal}" role="dialog" aria-modal="true" {label}')
    html = menu_copy(html)
    styles = [GAME / "style.css", UI / "map.css", UI / "panels.css", UI / "origin.css"]
    html = once(html, '<link rel="stylesheet" href="style.css">', "<style>\n" + "\n".join(map(read, styles)) + "\n</style>")
    scripts = []
    include_asset("ui/cartography.webp")
    for script in re.findall(r'<script src="([^"]+)" defer></script>', html):
        src = read(GAME / script)
        if script == "world-sim.js":
            src = once(src, '"duchun.openworld.v1"', '"duchun.atlas.v1"')
            src = once(src, "const raw = localStorage.getItem(STORAGE_KEY);",
                       'const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("duchun.openworld.v1");')
        if script == "map-renderer.js":
            scripts.append(read(UI / "cartography.js"))
            src = make_map(src)
        if script == "app.js":
            scripts.append(read(UI / "origin.js"))
            src = make_app(src)
        scripts.append(src)
    scripts.extend(read(UI / name) for name in ["panels.js", "map-ui.js", "dialogs.js"])
    scripts.insert(0, "window.AtlasAssets = " + json.dumps(ASSETS, separators=(",", ":")) + ";")
    html = re.sub(r'\s*<script src="[^"]+" defer></script>', "", html)
    # Replacement via a callable preserves dollar signs and JS escapes in embedded code.
    blocks = "\n".join("<script>\n" + re.sub(r"</script", r"<\\/script", js, flags=re.I) + "\n</script>" for js in scripts)
    html = once(html, "</body>", blocks + "\n</body>")
    OUT.write_text(html, encoding="utf-8")
    print(f"{OUT} ({OUT.stat().st_size:,} bytes, {len(ASSETS)} illustrations)")


if __name__ == "__main__":
    build()
