const { webkit } = require("playwright-core"),
  fs = require("fs"),
  os = require("os"),
  cp = require("child_process"),
  assert = require("assert");
const dir = fs.mkdtempSync(os.tmpdir() + "/ota-test-"),
  key = "a".repeat(48);
fs.writeFileSync(dir + "/key", key);
const rows = [
  "Offline mode",
  "Navigation",
  "Initial preview",
];
for (let i = 0; i < rows.length; i++) {
  const id = String(i).repeat(64);
  fs.writeFileSync(
    dir + "/" + id + ".json",
    JSON.stringify({
      id,
      label: rows[i],
      saved: 1798647000 - i * 7200,
      size: 97546068,
      title: "Example",
      bundle: "com.example.demo",
      version: "1.0.4",
      build: String(23 - i),
      expiry: i == 2 ? 1 : 2000000000,
    }),
  );
}
const server = cp.spawn(
  process.argv[2],
  ["--serve", dir, "https://test.invalid"],
  { stdio: ["ignore", "pipe", "inherit"] },
);
server.stdout.once("data", async (port) => {
  let browser;
  try {
    const url = "http://127.0.0.1:" + String(port).trim() + "/" + key + "/";
    browser = await webkit.launch({ executablePath: process.env.WEBKIT });
    for (const width of [390, 320, 960]) {
      const p = await browser.newPage({ viewport: { width, height: 844 } });
      await p.goto(url);
      await p.screenshot({ path: os.tmpdir() + "/ota-" + width + ".png" });
      console.log(width, await p.locator("body").innerText());
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.equal(await p.locator(".install").count(), 2);
    }
  } finally {
    if (browser) await browser.close();
    server.kill();
    fs.rmSync(dir, { recursive: true });
  }
});
