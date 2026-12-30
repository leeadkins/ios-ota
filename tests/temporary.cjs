// Opt-in live smoke test. Never echo the private URL, even on failures.
const { spawn } = require("node:child_process");
const { createInterface } = require("node:readline");
const { createHash } = require("node:crypto");
const { once } = require("node:events");
const [binary, app, mode] = process.argv.slice(2);
if (!binary || !app) throw new Error("Pass executable and signed device .app");
const child = spawn(binary, [app, "--minutes", "1"], {
  stdio: ["ignore", "pipe", "inherit"],
});
const exit = once(child, "exit");
const lines = createInterface({ input: child.stdout });
const watchdog = setTimeout(() => child.kill("SIGTERM"), 160000);
async function test() {
  for await (const line of lines) {
    if (!line.startsWith("https://") || !line.endsWith("/")) continue;
    const url = new URL(line);
    if (url.pathname === "/") continue;
    if (!url.hostname.endsWith(".ts.net") || url.port === "10443")
      throw Error();
    const page = await (await fetch(url)).text();
    const manifest = decodeURIComponent(page.match(/url=([^']+)'/)[1]);
    if (!manifest.startsWith(line)) throw Error();
    const data = await (await fetch(manifest)).text();
    const ipa = data.match(/<key>url<\/key><string>([^<]+)<\/string>/)[1];
    if (!ipa.startsWith(line)) throw Error();
    const hash = createHash("sha256");
    const res = await fetch(ipa);
    for await (const chunk of res.body) hash.update(chunk);
    if (!ipa.endsWith("/" + hash.digest("hex") + "/app.ipa")) throw Error();
    console.log(
      "Private HTTPS manifest and IPA digest verified. Waiting for shutdown.",
    );
    if (mode !== "expiry") child.kill("SIGINT");
    const [code] = await exit;
    if (code !== 0) throw Error();
    console.log("Clean exit");
    return;
  }
  throw Error();
}
test()
  .catch((e) => {
    child.kill("SIGTERM");
    console.error("Temporary delivery check failed", e.stack.split("\n")[1]);
    process.exitCode = 1;
  })
  .finally(() => clearTimeout(watchdog));
