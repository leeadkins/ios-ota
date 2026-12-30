const fs = require("node:fs"),
  crypto = require("node:crypto"),
  cp = require("node:child_process");
const assert = require("node:assert/strict");
const dir =
  process.env.IOS_OTA_STORE ||
  process.env.HOME + "/Library/Application Support/ios-ota";
const key = fs.readFileSync(dir + "/key", "utf8");
const row = fs
  .readdirSync(dir)
  .filter((n) => n.endsWith(".json"))
  .map((n) => JSON.parse(fs.readFileSync(dir + "/" + n)))
  .sort((a, b) => b.saved - a.saved)[0];
async function verify(origin, base) {
  const prefix = base + "/" + key + "/";
  const index = await fetch(prefix);
  assert.equal(index.status, 200);
  const page = await index.text();
  assert(page.includes("Build Library"));
  assert.equal((await fetch(base + "/")).status, 404);
  assert.equal((await fetch(prefix + "key")).status, 404);
  assert.equal((await fetch(prefix + "build/" + row.id)).status, 200);
  const link = decodeURIComponent(page.match(/url=([^']+)'/)[1]);
  assert(link.startsWith(origin + "/" + key + "/"));
  const manifest = await (await fetch(link.replace(origin, base))).text();
  const output = cp.execFileSync(
    "/usr/bin/plutil",
    ["-convert", "json", "-o", "-", "-"],
    { input: manifest },
  );
  const item = JSON.parse(output).items[0];
  const asset = item.assets[0].url;
  assert.equal(item.metadata["bundle-identifier"], row.bundle);
  assert.equal(asset, origin + "/" + key + "/" + row.id + "/app.ipa");
  const address = asset.replace(origin, base);
  const head = await fetch(address, { method: "HEAD" });
  assert.equal(Number(head.headers.get("content-length")), row.size);
  const data = await fetch(address);
  const hash = crypto.createHash("sha256");
  for await (const part of data.body) hash.update(part);
  assert.equal(hash.digest("hex"), row.id);
  console.log("Verified page, access controls, manifest and IPA", row.size);
}
if (process.argv[2].startsWith("https:"))
  verify(process.argv[2], process.argv[2]);
else {
  const child = cp.spawn(
    process.argv[2],
    ["--serve", dir, "https://test.invalid"],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  child.stdout.once("data", (port) =>
    verify(
      "https://test.invalid",
      "http://127.0.0.1:" + String(port).trim(),
    ).finally(() => child.kill()),
  );
}
