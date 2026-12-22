// Render the shipped player against a fixed reply. Supply only the host's translation boundary.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright";

const output = await mkdtemp(join(tmpdir(), "workbench-demo-"));
const markdown = await readFile("demo/answer.md", "utf8");
const frames = [];
try {
	await build({
		entryPoints: ["src/index.ts"],
		define: { sampleAnswer: "globalThis.sampleAnswer" },
		bundle: true,
		jsx: "automatic",
		outfile: join(output, "player.js"),
		plugins: [
			{
				name: "translations",
				setup(b) {
					b.onResolve({ filter: /^@earendil-works\/pi-roam\/v1(\/web)?$/ }, ({ path }) => ({
						path,
						namespace: "demo",
					}));
					b.onLoad({ filter: /.*/, namespace: "demo" }, () => ({
						contents: "export const plugin=()=>({messages:m=>m});export const useMessages=m=>({t:k=>m.en[k]});",
					}));
				},
			},
		],
	});
	const browser = await chromium.launch();
	try {
		const page = await browser.newPage({ viewport: { width: 980, height: 572 }, offline: true });
		page.setDefaultTimeout(5000);
		const mount = async (answer) => {
			await page.setContent(await readFile("demo/frame.html", "utf8"));
			await page.evaluate((value) => {
				globalThis.sampleAnswer = value;
			}, answer);
			await page.addStyleTag({ path: join(output, "player.css") });
			await page.addScriptTag({ path: join(output, "player.js") });
		};
		await mount(markdown);
		const main = page.locator("main");
		const shot = async (delay) => {
			assert.ok(
				await main.evaluate((el) => el.getBoundingClientRect().bottom < window.innerHeight),
				"clipped frame",
			);
			const path = join(output, `${frames.length}.png`);
			await page.screenshot({ path });
			frames.push("-delay", String(delay), path);
		};
		const button = (name) => main.getByRole("button", { name });
		await button("Walk through").click();
		await shot(155);
		await button("Next").click();
		await shot(135);
		await main.getByRole("checkbox").check();
		await button("Next").click();
		assert.doesNotMatch(await main.innerText(), /false|return n/);
		await shot(190);
		await button("Reveal exchange").click();
		assert.match(await main.innerText(), /return n < 3/);
		await shot(200);
		await button("Next").click();
		await shot(135);
		await button("Reveal exchange").click();
		assert.match(await main.innerText(), /return accepted/);
		await shot(255);
		const predict = main.getByRole("checkbox");
		await predict.uncheck();
		await button("Step 3 ·").click();
		await button("Pin step").click();
		await button("Next").click();
		assert.deepEqual(await main.locator("code").allTextContents(), ["return n < 3;", "return accepted ? 202 : 429;"]);
		assert.match(await main.innerText(), /Pinned 3/);
		const positions = () =>
			main.locator("code").evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().left));
		const desktop = await positions();
		assert.ok(desktop[0] < desktop[1]);
		await shot(310);
		await page.setViewportSize({ width: 320, height: 680 });
		assert.ok(await main.evaluate((el) => el.scrollWidth <= el.clientWidth));
		const mobile = await positions();
		assert.equal(mobile[0], mobile[1]);
		await button("Step 1 ·").click();
		assert.deepEqual(await main.locator("code").allTextContents(), ["return n < 3;", "const status = submit(3);"]);
		await predict.check();
		assert.doesNotMatch(await main.innerText(), /Pinned|return n|submit\(3\)|client.ts/);
		await predict.uncheck();
		await button("Pin step").click();
		await button("Next").click();
		await button("Unpin 1").click();
		assert.equal(await main.locator("code").count(), 1);
		await button("Pin step").click();
		await button("Hide walkthrough").click();
		await button("Walk through").click();
		assert.doesNotMatch(await main.innerText(), /Pinned|Unpin/);

		// The same caller can make two requests with different payloads.
		const key = "correlation_id".repeat(7);
		const calls = [0, 1].map((n) => `send(${key}, ${n});`);
		await mount(
			[
				"```mermaid\nsequenceDiagram\nA->>B: send 0\nB-->>A: ok\nA->>B: send 1\n```",
				`### Paso 3 — send.rs\n\x60\x60\x60rust\n${calls[1]}\n\x60\x60\x60`,
				`### Stap 1 — send.rs\n\x60\x60\x60rust\n${calls[0]}\n\x60\x60\x60`,
			].join("\n\n"),
		);
		await button("Walk through").click();
		await button("Pin step").click();
		await button("Step 3 ·").click();
		assert.deepEqual(await main.locator("code").allTextContents(), calls);
		assert.match(await main.innerText(), /Pinned 1[\s\S]*send 0[\s\S]*Step 3[\s\S]*send 1/);
		for (const block of await main.locator("pre").all()) {
			assert.ok(
				await block.evaluate((el) => {
					const text = el.querySelector("code").firstChild;
					const range = document.createRange();
					range.setStart(text, text.length - 1);
					range.setEnd(text, text.length);
					const last = range.getBoundingClientRect();
					const box = el.getBoundingClientRect();
					return (
						el.scrollWidth <= el.clientWidth &&
						last.width > 0 &&
						last.right <= box.right + 1 &&
						last.bottom <= box.bottom + 1
					);
				}),
				"long source line clipped",
			);
		}
	} finally {
		await browser.close();
	}
	if (!process.argv.includes("--check"))
		execFileSync("magick", [...frames, "-strip", "-loop", "0", "-layers", "Optimize", "demo/walkthrough.gif"]);
} finally {
	await rm(output, { recursive: true, force: true });
}
