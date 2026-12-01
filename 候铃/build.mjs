import { readFileSync, writeFileSync } from "node:fs";

const local = (name) => new URL(name, import.meta.url);
const read = (name) => readFileSync(local(name), "utf8");
const scripts = [];
let html = read("index.html")
  .replace(/<link rel="stylesheet" href="([^"]+)">/, (_, file) =>
    "<style>\n" + read(file) + "\n</style>")
  .replace(/src="([^"]+\.webp)"/g, (_, file) =>
    'src="data:image/webp;base64,' + readFileSync(local(file)).toString("base64") + '"')
  .replace(/<script src="([^"]+)" defer><\/script>/g, (_, file) => {
    scripts.push(read(file).replace(/<\/script/gi, "<\\/script"));
    return "";
  });
html = html.replace("</body>", () =>
  scripts.map((code) => "<script>\n" + code + "\n</script>").join("\n") + "\n</body>");
writeFileSync(local("../候铃试玩.html"), html, "utf8");
