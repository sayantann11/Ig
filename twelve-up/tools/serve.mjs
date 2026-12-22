// Serves dist/ and opens a browser on it. Uses the machine's own Chrome when Playwright's is not installed.
import { preview } from "vite";
import { chromium } from "playwright";
export async function open() {
  const server = await preview({ preview: { port: 0, host: "127.0.0.1" }, logLevel: "error" });
  const url = server.resolvedUrls.local[0], args = ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
  const browser = await chromium.launch({ args }).catch(() => chromium.launch({ args, channel: "chrome" }));
  return { url, browser, close: async () => { await browser.close(); await server.close(); } };
}
