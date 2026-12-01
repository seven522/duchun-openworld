import { existsSync, readFileSync, writeFileSync } from "node:fs";

const here = (p) => new URL(p, import.meta.url);
const readText = (p) => readFileSync(here(p), "utf8");
const scripts = [];

function resolveAsset(asset) {
  const localUrl = here(asset);
  if (existsSync(localUrl)) return localUrl;
  return here("../渡春/" + asset);
}

function mimeFor(assetPath) {
  if (assetPath.endsWith(".webp")) return "image/webp";
  if (assetPath.endsWith(".jpg") || assetPath.endsWith(".jpeg")) return "image/jpeg";
  if (assetPath.endsWith(".png")) return "image/png";
  return "application/octet-stream";
}

let html = readText("index.html")
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) =>
    "<style>\n" + readText(file) + "\n</style>")
  .replace(/<script src="([^"]+)" defer><\/script>/g, (_, file) => {
    const source = readText(file).replace(/assets\/[\w-]+\.(?:webp|jpg|jpeg|png)/g, (asset) => {
      const b64 = readFileSync(resolveAsset(asset)).toString("base64");
      return "data:" + mimeFor(asset) + ";base64," + b64;
    });
    scripts.push("<script>\n" + source.replace(/<\/script/gi, "<\\/script") + "\n</script>");
    return "";
  });

html = html.replace("</body>", () => scripts.join("\n") + "\n</body>");
const outUrl = here("../渡春大世界试玩.html");
writeFileSync(outUrl, html, "utf8");
console.log("Built standalone open-world demo:", outUrl.pathname, "size:", Buffer.byteLength(html, "utf8"), "bytes");
