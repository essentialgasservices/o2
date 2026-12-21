import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

/** Emits dist/sw.js with a precache list of every built file and a content-hash version. */
export function offlineServiceWorker(): Plugin {
  return {
    name: "o2:offline-sw",
    apply: "build",
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle).filter(
        (f) => !f.endsWith(".map") && f !== "sw.js" && !f.startsWith("_"),
      );
      const publicFiles = [
        "favicon.svg",
        "icon-192.png",
        "icon-512.png",
        "icon-maskable-512.png",
        "apple-touch-icon.png",
        "manifest.webmanifest",
      ];
      const urls = ["/", ...[...new Set([...files, ...publicFiles])].map((f) => `/${f}`)].sort();
      const hash = createHash("sha256");
      for (const f of files) {
        const item = bundle[f]!;
        hash.update(f);
        hash.update(item.type === "chunk" ? item.code : String(item.source));
      }
      const version = hash.digest("hex").slice(0, 12);
      const template = readFileSync(new URL("./sw-template.js", import.meta.url), "utf8");
      const source = template
        .replace("__VERSION__", version)
        .replace("__PRECACHE_URLS__", JSON.stringify(urls, null, 2));
      this.emitFile({ type: "asset", fileName: "sw.js", source });
    },
  };
}
