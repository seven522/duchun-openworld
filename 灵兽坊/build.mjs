import { readFileSync, writeFileSync } from "node:fs";

const here = (path) => new URL(path, import.meta.url);
const readText = (path) => readFileSync(here(path), "utf8");
const scripts = [];

// Keep the same startup order as the project page. The portable copy runs
// without a server and carries the four illustrations inside the document.
let html = readText("index.html")
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, file) =>
    "<style>\n" + readText(file) + "\n</style>")
  .replace(/<script src="([^"]+)" defer><\/script>/g, (_, file) => {
    const source = readText(file).replace(/assets\/[\w-]+\.webp/g, (asset) =>
      "data:image/webp;base64," + readFileSync(here(asset)).toString("base64"));
    scripts.push("<script>\n" + source.replace(/<\/script/gi, "<\\/script") + "\n</script>");
    return "";
  });
html = html.replace("</body>", () => scripts.join("\n") + "\n</body>");
writeFileSync(here("../灵兽坊试玩.html"), html, "utf8");
