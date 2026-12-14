// Packs dist/ into one self-contained page: dist-single/index.html
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
let h = readFileSync("dist/index.html", "utf8"); const a = readdirSync("dist/assets");
const css = readFileSync("dist/assets/" + a.find(f => f.endsWith(".css")), "utf8"), js = readFileSync("dist/assets/" + a.find(f => f.endsWith(".js")), "utf8").replace(/<\/script/g, "<\\/script");
h = h.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`).replace(/<script type="module"[^>]*><\/script>/, "").replace("</body>", () => `<script type="module">${js}</script>\n</body>`);
mkdirSync("dist-single", { recursive: true }); writeFileSync("dist-single/index.html", h); console.log((h.length / 1024).toFixed(0) + " KB", a);
