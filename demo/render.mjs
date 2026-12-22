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
		define: { sampleAnswer: JSON.stringify(markdown) },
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
		await page.setContent(await readFile("demo/frame.html", "utf8"));
		await page.addStyleTag({ path: join(output, "player.css") });
		await page.addScriptTag({ path: join(output, "player.js") });
		const main = page.locator("main");
		const shot = async (delay) => {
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
		await page.setViewportSize({ width: 320, height: 680 });
		assert.ok(await main.evaluate((el) => el.scrollWidth <= el.clientWidth));
	} finally {
		await browser.close();
	}
	if (!process.argv.includes("--check"))
		execFileSync("magick", [...frames, "-strip", "-loop", "0", "-layers", "Optimize", "demo/walkthrough.gif"]);
} finally {
	await rm(output, { recursive: true, force: true });
}
