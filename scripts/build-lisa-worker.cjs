const fs = require("node:fs");
const path = require("node:path");
const { build } = require("esbuild");
const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "workers/lisa/deployment.json"), "utf8"),
);
fs.mkdirSync(path.join(root, ".lisa-build"), { recursive: true });
const bindings = manifest.bindings
  .map(
    (b) =>
      `${b.name}: ${b.type === "ai" ? "Ai" : `DurableObjectNamespace<import('../workers/lisa/worker').${b.class_name}>`};`,
  )
  .join("\n");
fs.writeFileSync(
  path.join(root, ".lisa-build/env.d.ts"),
  `// Generated from workers/lisa/deployment.json.\ndeclare namespace Cloudflare { interface Env {${bindings}} }\n`,
);
build({
  entryPoints: [path.join(root, "workers/lisa/worker.ts")],
  outfile: path.join(root, ".lisa-build/worker.js"),
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  external: ["cloudflare:workers"],
  minify: true,
  logLevel: "info",
}).catch(() => process.exit(1));
