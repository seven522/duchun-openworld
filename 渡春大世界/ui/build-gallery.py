"""Build the standalone screenshot reader from an exported set of game captures."""

import argparse
import base64
import json
from pathlib import Path


# The order follows the player's journey from arriving at the ferry to ascension.
# The desktop image is the primary plate. Pocket-sized plates are attached when captured.
PLATES = [
    ("origin", "入世出身", "入世行旅", "选择自己的来处，查看随身灵石与开局机缘。", "origin"),
    ("map", "山河舆图", "入世行旅", "在大地图上赶路、追踪目标，随时查看身边的灵兽。", "map"),
    ("beasts", "灵兽养成", "修行手册", "选中一只灵兽，查看体征、投喂口粮，安排它出战。", "desktop-beasts"),
    ("sanctuary", "修行空间", "修行手册", "在这里破境、孵卵、照料灵田，也能给灵兽安排差事。", "desktop-sanctuary"),
    ("alchemy", "炼丹行囊", "修行手册", "按丹方核对手中灵材，再从行囊查看炼成的丹药。", "desktop-alchemy"),
    ("bounties", "悬赏榜", "修行手册", "查看各处悬赏的来历、条件和赏金。", "desktop-bounties"),
    ("dex", "异兽图鉴", "修行手册", "翻看各兽的画像、五行与出没之地。", "desktop-dex"),
    ("town", "白榆渡", "渡口见闻", "进镇休整，为灵兽补回气血，再去看当地的行市。", "desktop-town"),
    ("market", "渡口集市", "渡口见闻", "逐项对照存货与买卖价，挑选下次出行的补给。", "desktop-market"),
    ("npc", "江湖同行", "渡口见闻", "与道友饮茶、换物或切磋。交情渐深，便能邀其同行。", "desktop-npc"),
    ("omen", "途中奇遇", "渡口见闻", "路上偶遇一桩事。身上带的物品会影响你能做的选择。", "desktop-omen"),
    ("auction", "万宝拍卖会", "渡口见闻", "看清当下谁在领拍，再决定举牌、直接买下或留住灵石。", "auction"),
    ("rift", "太虚灵隙", "斗法登圣", "进入灵隙逐层斗法，破隙后可以挑选仙法祝福。", "desktop-rift"),
    ("battle", "斗法", "斗法登圣", "留意敌我气血与蓄力，择机护阵、放招或收服。", "desktop-battle"),
    ("result", "斗法结算", "斗法登圣", "战局落定，查看这一场斗法的结果与所得。", "desktop-result"),
    ("saint", "万兽登圣", "斗法登圣", "为登圣灵兽敕封圣号，读一读消息传到各城后的回响。", "desktop-saint"),
]


def embed_jpeg(path):
    raw = path.read_bytes()
    if not raw.startswith(b"\xff\xd8\xff") or not raw.endswith(b"\xff\xd9"):
        raise ValueError(f"Invalid or incomplete JPEG: {path}")
    return "data:image/jpeg;base64," + base64.b64encode(raw).decode("ascii")


def collect(directory):
    plates = []
    missing = []
    for key, title, chapter, caption, stem in PLATES:
        desktop = directory / (stem + ".jpg")
        if not desktop.is_file():
            missing.append(desktop.name)
            continue
        plate = dict(key=key, title=title, chapter=chapter, caption=caption, desktop=embed_jpeg(desktop))
        mobile_stem = "mobile-fresh" if key == "origin" else "mobile-" + key
        mobile = directory / (mobile_stem + ".jpg")
        if mobile.is_file():
            plate["mobile"] = embed_jpeg(mobile)
        plates.append(plate)
    if missing:
        raise SystemExit("Missing desktop captures: " + ", ".join(missing))
    return plates


HTML = r"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>渡春大世界 · 界面图录</title>
<style>
:root{color-scheme:light;--sheet:#f6f2e7;--ink:#29342b;--sub:#565f51;--line:#cfcbb9;--jade:#355d4e;--red:#8e4a37;--serif:"Noto Serif CJK SC","Source Han Serif SC","Songti SC",SimSun,serif;--sans:"PingFang SC","Microsoft YaHei",sans-serif}
*{box-sizing:border-box}
body{margin:0;color:var(--ink);background:var(--sheet);font:15px/1.55 var(--sans)}
button,select{font:inherit}
button{color:inherit;cursor:pointer}
button:focus-visible,select:focus-visible,a:focus-visible{outline:3px solid #467663;outline-offset:2px}
[hidden]{display:none!important}
.layout{max-width:1760px;margin:0 auto}
.mast{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 clamp(16px,3.4vw,60px);padding:18px 0 15px;border-bottom:1px solid #aaa893}
.book-name{display:flex;align-items:center;gap:12px;color:var(--ink);font:700 clamp(20px,2vw,26px)/1.2 var(--serif);letter-spacing:.08em}
.seal{display:inline-grid;place-items:center;width:34px;height:35px;background:var(--red);color:#fff6dc;font:700 24px/1 var(--serif);border-radius:2px;outline:1px solid #edd4b1;outline-offset:-3px;transform:rotate(-3deg)}
.book-type{font:400 14px var(--serif);letter-spacing:.09em;color:var(--sub)}
.count{font:500 14px/1.2 Georgia,serif;letter-spacing:.07em;font-variant-numeric:tabular-nums;color:var(--sub);white-space:nowrap}
.count b{color:var(--red);font-size:19px}
.mast-actions{display:flex;align-items:center;gap:clamp(10px,2vw,26px)}
.play{display:inline-flex;align-items:center;gap:7px;background:var(--jade);color:#fff9e8;border:1px solid var(--jade);border-radius:2px;text-decoration:none;padding:7px 12px;font:600 14px/1.4 var(--serif);white-space:nowrap}
.play:hover{background:#284a3e}
.spread{display:grid;grid-template-columns:clamp(150px,14vw,216px) minmax(0,1fr);gap:clamp(22px,3.1vw,55px);padding:clamp(16px,2vw,33px) clamp(16px,3.4vw,60px) 22px}
.catalog{position:sticky;align-self:start;top:12px;max-height:calc(100dvh - 95px);overflow:auto;scrollbar-width:thin;scrollbar-color:#c1bdac transparent;padding-right:5px}
.catalog h2{font:700 17px/1.4 var(--serif);margin:0 0 11px;color:var(--ink);letter-spacing:.12em}
.catalog h3{font:500 11px/1.5 var(--sans);color:var(--sub);margin:13px 0 4px;padding:0 8px;letter-spacing:.08em}
.catalog button{display:flex;align-items:baseline;gap:8px;text-align:left;width:100%;padding:5px 8px 5px 10px;background:transparent;border:0;border-left:2px solid transparent;color:#414c40;font:500 14px/1.4 var(--serif)}
.catalog button span{font:11px Georgia,serif;color:#686e5f;min-width:15px;font-variant-numeric:tabular-nums}
.catalog button:hover{background:#eeeada}
.catalog button[aria-current=page]{background:#e4e9dd;border-left-color:var(--jade);color:#204b3c;font-weight:700}
.leaf{min-width:0}
.leaf-head{display:flex;align-items:center;justify-content:space-between;gap:12px 20px;margin-bottom:13px}
.chapter{color:var(--red);font:600 12px/1.4 var(--sans);letter-spacing:.08em;margin:0 0 4px}
h1{font:700 clamp(26px,3.2vw,43px)/1.16 var(--serif);letter-spacing:.04em;margin:0;overflow-wrap:anywhere}
.device{display:flex;gap:0;padding:2px;background:#eee9db;border:1px solid #b9bba6;border-radius:3px}
.device button{background:transparent;border:0;padding:6px 12px;font-size:13px;color:var(--sub);border-radius:2px;white-space:nowrap}
.device button[aria-pressed=true]{background:var(--jade);color:#fff9e8}
.plate{display:block;width:100%;background:#e8e6d9;border:1px solid #abae9b;padding:0;line-height:0;cursor:zoom-in;box-shadow:0 3px 9px #263c2b12}
.plate img{display:block;width:100%;height:auto;max-height:calc(100dvh - 235px);object-fit:contain}
.plate.pocket{background:#e1e4d8}
.plate.pocket img{max-height:min(68dvh,760px);width:auto;max-width:100%;margin:auto}
.description{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:10px 0 12px;min-height:48px;border-bottom:1px solid var(--line)}
.description p{margin:0;color:var(--sub);line-height:1.6;font-size:14px}
.enlarge,.pager button,.dialog-top button{border:1px solid #adb09c;background:transparent;color:var(--jade);border-radius:2px;padding:6px 11px;font-size:13px;white-space:nowrap;min-height:35px}
.enlarge:hover,.pager button:hover:not(:disabled),.dialog-top button:hover{background:#e3e8db;border-color:var(--jade)}
.pager{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-top:12px}
.pager button{font-family:var(--serif);font-size:15px}
.pager button:disabled{color:#6f7365;border-color:#c9cabb;background:transparent;border-style:dashed;cursor:default}
.mobile-contents{display:none}
dialog{width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:none;color:var(--ink);background:var(--sheet)}
dialog::backdrop{background:#243327de}
dialog[open]{display:flex;flex-flow:column}
.dialog-top{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px clamp(13px,3vw,44px);border-bottom:1px solid var(--line)}
.dialog-top h2{font:700 19px/1.3 var(--serif);margin:0}
.zoom-scroll{flex:1;min-height:0;overflow:auto;background:#d9dccd;overscroll-behavior:contain}
.zoom-scroll img{display:block;width:max-content;max-width:none;height:auto;margin:0 auto}
.sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(min-width:1650px){.catalog button{padding-block:7px}}
@media(max-width:740px){
 .mast{margin:0 13px;padding:12px 0 9px}.seal{width:30px;height:30px;font-size:21px}.book-name{gap:8px;font-size:20px}.book-type{font-size:13px}.play{min-height:39px;padding:7px 9px}
 .spread{display:block;padding:12px 13px 20px}.catalog{display:none}
 .mobile-contents{display:block;margin:0 0 18px}.mobile-contents select{height:41px;max-width:100%;width:100%;border:1px solid #b5b6a3;border-radius:2px;background:#edeadd;color:var(--ink);padding:5px 10px;font:600 15px var(--serif)}
 .leaf-head{margin-bottom:12px;gap:7px}.device button{min-height:35px;padding:5px 9px}.plate img{max-height:none}.plate.pocket img{max-height:62dvh}
 .description{padding:12px 0;align-items:start;gap:8px}.description p{font-size:13px}.enlarge,.pager button,.dialog-top button{min-height:42px}.pager{margin-top:12px}
}
@media(max-width:355px){.book-type{display:none}.spread{padding-inline:9px}.device button{padding-inline:6px}}
@media(max-height:570px) and (min-width:741px){.plate img{max-height:none}.catalog{max-height:calc(100dvh - 22px)}}
</style>
</head>
<body><div class="layout">
<header class="mast"><div class="book-name"><span class="seal" aria-hidden="true">渡</span><span>渡春大世界</span><span class="book-type">界面图录</span></div><div class="mast-actions"><span class="count"><b id="number"></b> / <span id="total"></span></span><a class="play" href="./渡春大世界试玩.html" target="_blank" rel="noopener">进入游戏 <span aria-hidden="true">↗</span></a></div></header>
<div class="spread">
<aside class="catalog"><h2 id="contents-heading">目录</h2><nav id="catalog" aria-labelledby="contents-heading"></nav></aside>
<main class="leaf">
<label class="mobile-contents"><span class="sr">目录 · 选择界面</span><select id="select"></select></label>
<div class="leaf-head"><div><p class="chapter" id="chapter"></p><h1 id="plate-title"></h1></div>
<div class="device" id="device" role="group" aria-label="截屏设备"><button type="button" data-mode="desktop">桌面</button><button type="button" data-mode="mobile">手机</button></div></div>
<button type="button" class="plate" id="plate" aria-label="放大当前截图"><img id="picture" alt=""></button>
<div class="description"><p id="caption"></p><button type="button" class="enlarge" id="enlarge">查看原图</button></div>
<nav aria-label="翻页" class="pager"><button id="prev" type="button">← 上一页</button><button id="next" type="button">下一页 →</button></nav>
<span id="status" class="sr" role="status" aria-live="polite"></span>
</main></div></div>
<dialog id="zoom" aria-labelledby="zoom-title"><div class="dialog-top"><h2 id="zoom-title"></h2><button type="button" id="close">返回图录</button></div><div class="zoom-scroll" id="zoom-scroll" tabindex="0" aria-label="原始尺寸截图，可滚动查看"><img id="zoom-img" alt=""></div></dialog>
<script type="application/json" id="data">__GALLERY_DATA__</script>
<script>
(() => {
 "use strict";
 const plates = JSON.parse(document.getElementById("data").textContent);
 document.getElementById("data").remove();
 const byId = id => document.getElementById(id);
 const catalog = byId("catalog"), select = byId("select"), devices = byId("device");
 const picture = byId("picture"), plateButton = byId("plate"), zoom = byId("zoom");
 const buttons = [];
 let slot = 0, preferred = matchMedia("(max-width:740px)").matches ? "mobile" : "desktop";
 let currentChapter = "", options;
 const pad = n => String(n).padStart(2,"0");
 byId("total").textContent = pad(plates.length);
 plates.forEach((plate, i) => {
   if (plate.chapter !== currentChapter) {
     const heading = document.createElement("h3");
     heading.textContent = plate.chapter;
     catalog.append(heading);
     options = document.createElement("optgroup");
     options.label = plate.chapter;
     select.append(options);
     currentChapter = plate.chapter;
   }
   const button = document.createElement("button"), numeral = document.createElement("span");
   button.type = "button";
   numeral.textContent = pad(i+1);
   numeral.setAttribute("aria-hidden","true");
   button.append(numeral, document.createTextNode(plate.title));
   button.addEventListener("click", () => go(i));
   catalog.append(button);
   buttons.push(button);
   options.append(new Option(plate.title, String(i)));
 });
 function indexOfHash() { return Math.max(0,plates.findIndex(plate => "#" + plate.key === location.hash)); }
 function mode() { return preferred === "mobile" && plates[slot].mobile ? "mobile" : "desktop"; }
 function show() {
   const plate = plates[slot], activeMode = mode(), deviceName = activeMode === "mobile" ? "手机" : "桌面";
   byId("chapter").textContent = plate.chapter;
   byId("plate-title").textContent = plate.title;
   byId("caption").textContent = plate.caption;
   byId("number").textContent = pad(slot+1);
   byId("prev").disabled = slot === 0;
   byId("next").disabled = slot === plates.length-1;
   select.value = String(slot);
   buttons.forEach((button, i) => i === slot ? button.setAttribute("aria-current","page") : button.removeAttribute("aria-current"));
   const sidebar = catalog.parentElement, active = buttons[slot].getBoundingClientRect(), sidebarBox = sidebar.getBoundingClientRect();
   if (sidebar.clientHeight && active.bottom > sidebarBox.bottom) sidebar.scrollTop += active.bottom-sidebarBox.bottom;
   else if (sidebar.clientHeight && active.top < sidebarBox.top) sidebar.scrollTop += active.top-sidebarBox.top;
   for (const button of devices.querySelectorAll("button")) button.setAttribute("aria-pressed",String(button.dataset.mode === activeMode));
   devices.hidden = !plate.mobile;
   picture.alt = plate.title + " · " + deviceName + "实机画面";
   picture.src = plate[activeMode];
   plateButton.classList.toggle("pocket",activeMode === "mobile");
   byId("status").textContent = "第 " + (slot+1) + " 页，" + plate.title + "，" + deviceName;
   document.title = plate.title + " · 渡春大世界界面图录";
 }
 function go(i) {
   if (i < 0 || i >= plates.length || i === slot) return;
   location.hash = plates[i].key;
 }
 function zoomImage() {
   byId("zoom-title").textContent = plates[slot].title;
   byId("zoom-img").alt = picture.alt;
   byId("zoom-img").src = picture.src;
   zoom.showModal();
   byId("zoom-scroll").scrollTo(0,0);
 }
 devices.addEventListener("click",e => { if(e.target.dataset.mode) { preferred=e.target.dataset.mode; show(); } });
 select.addEventListener("change",() => go(Number(select.value)));
 byId("prev").addEventListener("click",() => go(slot-1));
 byId("next").addEventListener("click",() => go(slot+1));
 byId("enlarge").addEventListener("click",zoomImage);
 plateButton.addEventListener("click",zoomImage);
 byId("close").addEventListener("click",() => zoom.close());
 zoom.addEventListener("close",() => byId("zoom-img").removeAttribute("src"));
 window.addEventListener("hashchange",() => { slot=indexOfHash(); show(); });
 window.addEventListener("keydown", e => {
   if (zoom.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.tagName === "SELECT") return;
   if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); go(slot + (e.key === "ArrowRight" ? 1 : -1)); }
 });
 slot=indexOfHash(); show();
})();
</script>
</body></html>"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="directory containing the final desktop and mobile JPEGs")
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[2] / "渡春大世界·界面总览.html")
    args = parser.parse_args()
    plates = collect(args.directory)
    payload = json.dumps(plates, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    html = HTML.replace("__GALLERY_DATA__", payload)
    args.output.write_text(html, encoding="utf-8")
    mobile_count = sum("mobile" in p for p in plates)
    print(f"{args.output} ({len(plates)} pages, {mobile_count} mobile captures, {args.output.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
