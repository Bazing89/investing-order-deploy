// Explicit API deployment; the website's existing build remains independent.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
async function main() {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!account || !token)
    throw new Error("Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN.");
  execFileSync(
    process.execPath,
    [path.join(__dirname, "build-lisa-worker.cjs")],
    { stdio: "inherit" },
  );
  const metadata = JSON.parse(
    fs.readFileSync(path.join(root, "workers/lisa/deployment.json"), "utf8"),
  );
  const name = metadata.name;
  delete metadata.name;
  if (!process.argv.includes("--initial")) delete metadata.migrations;
  const form = new FormData();
  form.append(
    "metadata",
    new Blob([JSON.stringify(metadata)], { type: "application/json" }),
  );
  form.append(
    "worker.js",
    new Blob([fs.readFileSync(path.join(root, ".lisa-build/worker.js"))], {
      type: "application/javascript+module",
    }),
    "worker.js",
  );
  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/workers/scripts/${encodeURIComponent(name)}`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    },
  );
  const result = await response.json();
  if (!response.ok || !result.success)
    throw new Error(
      `Cloudflare upload failed (${response.status}): ${JSON.stringify(result.errors)}`,
    );
  console.log(`Deployed ${name}.`);
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
