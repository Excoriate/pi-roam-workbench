import assert from "node:assert/strict";
import { once } from "node:events";
import { readdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, relative, sep } from "node:path";
import { chromium } from "playwright";
import { checkGuides, checkMotion, routes } from "./check-guides.mjs";

const directory = "node_modules/.cache/workbench-site";
const prefix = "/pi-roam-workbench/";
const files = [
	"index.html",
	"site.css",
	"site.js",
	"mark.svg",
	"copy.js",
	"docs.css",
	"docs.js",
	"search-index.js",
	...routes.map((route) => `${route}index.html`),
	"player.css",
	"player.js",
	"preview.png",
	"sans.woff2",
	"licenses.txt",
];
const types = {
	".css": "text/css",
	".html": "text/html; charset=utf-8",
	".js": "text/javascript",
	".woff2": "font/woff2",
	".svg": "image/svg+xml",
	".png": "image/png",
	".txt": "text/plain; charset=utf-8",
};
const entries = await readdir(directory, { withFileTypes: true, recursive: true });
assert.deepEqual(
	entries
		.filter((entry) => entry.isFile())
		.map((entry) => relative(directory, join(entry.parentPath, entry.name)).split(sep).join("/"))
		.sort(),
	files.sort(),
);
assert.ok(entries.every((entry) => entry.isDirectory() || entry.isFile()));
const server = createServer(async (req, res) => {
	const path = new URL(req.url, "http://localhost").pathname;
	const name = path.slice(prefix.length) + (path.endsWith("/") ? "index.html" : "");
	if (!path.startsWith(prefix) || !files.includes(name)) return res.writeHead(404).end();
	res.setHeader("Content-Type", types[extname(name)]);
	res.end(await readFile(`${directory}/${name}`));
});
const live = process.env.PAGES_URL;
if (!live) {
	server.listen(0, "127.0.0.1");
	await once(server, "listening");
}
const url = live ?? `http://127.0.0.1:${server.address().port}${prefix}`;
const { version } = JSON.parse(await readFile("plugin.json", "utf8"));
const source = `git:github.com/Excoriate/pi-roam-workbench@v${version}`;
const browser = await chromium.launch();
try {
	const page = await browser.newPage({ reducedMotion: "reduce" });
	page.setDefaultTimeout(6000);
	const errors = [];
	page.on("pageerror", (error) => errors.push(error.message));
	page.on("requestfailed", (request) => errors.push(request.url()));
	page.on("response", (response) => {
		if (!response.ok() || !response.url().startsWith(url)) errors.push(response.url());
	});
	// Capture what would reach the clipboard without changing the developer's clipboard.
	await page.addInitScript(() => {
		Object.defineProperty(navigator, "clipboard", {
			value: {
				writeText: async (text) => {
					window.copied = text;
				},
			},
		});
	});
	await page.goto(url);
	assert.equal(await page.locator("meta[name=revision]").getAttribute("content"), process.env.GITHUB_SHA ?? "local");
	assert.equal(await page.locator("#source").textContent(), source);
	assert.deepEqual(
		await page
			.locator("a[href^='#']")
			.evaluateAll((anchors) => anchors.filter((a) => !document.getElementById(a.hash.slice(1))).map((a) => a.hash)),
		[],
	);
	assert.equal(
		await page
			.locator("nav a")
			.first()
			.evaluate((a) => getComputedStyle(a).outlineStyle),
		"none",
	);
	await page.keyboard.press("Tab");
	assert.ok(await page.locator(".skip:focus-visible").count());
	await page.keyboard.press("Enter");
	const player = page.locator("[data-player]");
	const button = (name) => player.getByRole("button", { name });
	const predict = player.getByRole("checkbox");
	await button("Hide walkthrough").waitFor();
	assert.equal(await predict.isChecked(), false);
	for (const width of [1440, 768, 390, 320]) {
		await page.setViewportSize({ width, height: 800 });
		const fits = async () =>
			assert.ok(
				await page.evaluate(
					() =>
						document.documentElement.scrollWidth <= innerWidth &&
						[...document.querySelectorAll("pre,[data-player]")].every(
							(node) => node.scrollWidth <= node.clientWidth + 1,
						),
				),
				`Overflow at ${width}`,
			);
		await fits();
		await predict.press("Space");
		await button("Step 3 ·").press("Enter");
		assert.doesNotMatch(await player.innerText(), /false|return n/);
		await button("Reveal exchange").press("Enter");
		assert.match(await player.innerText(), /false[\s\S]*return n < 3;/);
		await predict.uncheck();
		await button("Pin step").click();
		await button("Next").click();
		assert.deepEqual(await player.locator("code").allTextContents(), [
			"return n < 3;",
			"return accepted ? 202 : 429;",
		]);
		await fits();
		await button("Hide walkthrough").click();
		await button("Walk through").click();
		assert.equal(await player.locator("code").count(), 1);
	}
	for (const id of ["source", "prompt"]) {
		await page.locator(`[data-copy="${id}"]`).click();
		assert.equal(await page.evaluate(() => window.copied), await page.locator(`#${id}`).textContent());
	}
	await page.locator('a[href="#help"]').click();
	await page.locator("#help[open]").waitFor();
	const guide = await readFile("docs/guides/getting-started.md", "utf8");
	const ref = process.env.GITHUB_SHA ?? "main";
	const link = page.locator('#help a[href$="#when-the-steps-appear-without-code"]');
	assert.equal(await link.getAttribute("href"), "docs/walkthroughs/#when-the-steps-appear-without-code");
	const recovery = guide.split("## When the steps appear without code")[1]?.split("\n## ")[0];
	assert.ok(recovery?.includes("### Step 2 — queue.ts"));
	await page.locator("#help summary").click();
	await page.locator('a[href="#help"]').click();
	await page.locator("#help[open]").waitFor();
	await checkMotion(page);
	await checkGuides(page, url, source, ref);
	assert.deepEqual(errors, []);
	const plain = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
	await plain.goto(`${url}#install`);
	assert.equal(await plain.locator("#source").innerText(), source);
	assert.ok(await plain.locator("[data-copy]").first().isHidden());
	assert.match(await plain.locator("[data-player]").innerText(), /429/);
	assert.ok(await plain.locator(".transport").isHidden());
	await plain.goto(`${url}docs/`);
	assert.equal(await plain.locator("#sample-1").textContent(), source);
	await plain.locator(".compact summary").click();
	await plain.locator(".compact").getByRole("link", { name: "Install", exact: true }).click();
	await plain.locator("#install").click({ trial: true });
	await plain.locator(".compact").getByRole("link", { name: "All actions" }).click();
	await plain.locator("article table").first().waitFor();
	const interrupted = await browser.newPage();
	await interrupted.route("**/search-index.js", (route) => route.abort());
	await interrupted.goto(`${url}docs/configuration/`);
	await interrupted.keyboard.press("/");
	assert.ok(await interrupted.locator("#search").isHidden());
	assert.ok(await interrupted.locator("dialog").isHidden());
	await interrupted.locator("aside a[aria-current]").waitFor();
	console.log(
		`Passed: ${url} at ${process.env.GITHUB_SHA ?? "local"} · player, keyboard, copy payloads, help, narrow screens and static install.`,
	);
} finally {
	await browser.close();
	server.close();
}
