import assert from "node:assert/strict";
import { messages } from "../messages.ts";
import { actions, summarize } from "../model.ts";

import { sequence } from "../trace.ts";

export const routes = [
	"docs/",
	"docs/actions/",
	"docs/configuration/",
	"docs/walkthroughs/",
	"docs/access/",
	"docs/contributing/",
	"docs/development/",
];

export async function checkMotion(page) {
	const packet = page.locator(".packet");
	const pause = page.getByRole("button", { name: "Pause animation" });
	assert.ok(await packet.isHidden());
	await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
	await page.emulateMedia({ reducedMotion: "no-preference" });
	const moved = (previous) =>
		page.waitForFunction((before) => {
			const current = document.querySelector(".packet").getAttribute("transform");
			return current && current !== before;
		}, previous);
	await moved(null);
	await moved(await packet.getAttribute("transform"));
	await pause.click();
	const stopped = await packet.getAttribute("transform");
	await page.evaluate(
		() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
	);
	assert.equal(await packet.getAttribute("transform"), stopped);
	await page.getByRole("button", { name: "Play animation" }).click();
	await moved(stopped);
	// Preserve the question for visitors who watch a full loop before trying Predict first.
	for (const step of [1, 2, 3, 0]) {
		await page.locator(`[data-step="${step}"]`).waitFor();
		assert.doesNotMatch(await page.locator(".phase").innerText(), /false|429/i);
	}
	await page.emulateMedia({ reducedMotion: "reduce" });
	await pause.waitFor({ state: "hidden" });
	assert.ok(await packet.isHidden());
}

export async function checkGuides(page, url, source, ref) {
	const ids = new Map();
	const links = new Set();
	for (const path of ["", ...routes]) {
		const response = await page.goto(url + path);
		assert.ok(response.ok());
		assert.equal(
			await page.locator("meta[name=revision]").getAttribute("content"),
			process.env.GITHUB_SHA ?? "local",
		);
		const anchors = await page.locator("[id]").evaluateAll((nodes) => nodes.map((node) => node.id));
		assert.equal(new Set(anchors).size, anchors.length, path);
		ids.set(url + path, anchors);
		for (const href of await page.locator("a").evaluateAll((nodes) => nodes.map((node) => node.href)))
			links.add(href);
		if (!path) continue;
		assert.equal(await page.locator("article h1").count(), 1);
		assert.ok(
			(await page.getByText("View source on GitHub").getAttribute("href")).startsWith(
				`https://github.com/Excoriate/pi-roam-workbench/blob/${ref}/`,
			),
		);
		for (const width of [1440, 1024, 768, 390, 320]) {
			await page.setViewportSize({ width, height: 800 });
			assert.ok(
				await page.evaluate(
					() =>
						document.documentElement.scrollWidth <= innerWidth &&
						[...document.querySelectorAll("pre,table")].every((node) => node.scrollWidth <= node.clientWidth + 1),
				),
				`Overflow on ${path} at ${width}`,
			);
		}
		if (path === "docs/actions/") {
			const english = messages.translations.find((item) => item.locale === "en").messages;
			const expected = [...Object.keys(actions), "canvas", "board"].map((key) => english[key]);
			const labels = await page.locator("tbody tr td:first-child").allTextContents();
			assert.deepEqual(labels.sort(), expected.sort());
		}
		if (path === "docs/walkthroughs/") {
			const answer = await page.locator("#when-the-player-stays-hidden ~ .copy code").first().textContent();
			assert.deepEqual(
				sequence(answer).map((step) => step.sample?.code),
				["const accepted = queue(3);", "return n < 3;"],
			);
			assert.deepEqual(sequence(answer.replaceAll("Job_API", "Job-API")), []);
		}
		if (path === "docs/configuration/") {
			for (const [file, lines] of [
				["manifest.json", 1],
				["01-task-requirements-initial.md", 2],
				["verification/results.md", 1],
			]) {
				const bounds = await page.getByText(file, { exact: true }).evaluate((el) => el.getClientRects().length);
				assert.ok(bounds <= lines, `${file} wraps to ${bounds} lines at 320px`);
			}
			const [example, full] = await page.locator(".language-json").allTextContents();
			assert.deepEqual(summarize("2026-12-21-012_check-stocks", full), {
				phase: "Review",
				status: "Ready",
				pending: 0,
				unconfirmed: 1,
			});
			assert.ok(summarize("2026-12-21-012_check-stocks", example));
			assert.equal(summarize("2026-12-21-013_check-stocks", example), undefined);
		}
	}
	for (const href of links) {
		const [target, fragment] = href.split("#");
		if (target === `${url}licenses.txt`) continue;
		if (!target.startsWith(url)) {
			assert.ok(target.startsWith("https://"), href);
			continue;
		}
		assert.ok(ids.has(target) && (!fragment || ids.get(target).includes(fragment)), href);
	}
	await page.goto(`${url}docs/`);
	assert.equal(await page.locator("#sample-1").textContent(), source);
	await page.evaluate(() => {
		navigator.clipboard.writeText = async () => {
			throw new Error("Permission denied");
		};
	});
	await page.locator('[data-copy="sample-1"]').click();
	await page.getByText("Select and copy manually").waitFor();
	assert.equal(await page.evaluate(() => window.getSelection().toString()), source);
	await page.keyboard.press("/");
	const query = page.getByRole("searchbox");
	await query.fill("zz-nothing");
	await page.getByText(/No matches/).waitFor();
	for (const [word, destination] of [
		["configure", "configuration"],
		["privacy", "access"],
		["sharing", "access"],
		["configuration", "configuration"],
	]) {
		await query.fill(word);
		const first = await page.locator("#results a").first().getAttribute("href");
		assert.ok(first.includes(`docs/${destination}/`), word);
	}
	await query.fill("weights");
	await query.press("Enter");
	await page.waitForURL(`${url}docs/configuration/#set-up-a-decision-board`);
	await page.locator(".compact summary").click();
	await page.locator(".compact").getByRole("link", { name: "Contribute", exact: true }).click();
	await page.waitForURL(`${url}docs/contributing/`);
	const menu = page.locator(".compact");
	await menu.locator("summary").click();
	await menu.locator("a").last().focus();
	await page.keyboard.press("Tab");
	assert.ok(!(await menu.evaluate((node) => node.open)));
	await page.getByText("Search docs", { exact: false }).first().click();
	await page.keyboard.press("Escape");
	await page.locator("dialog").waitFor({ state: "hidden" });
	console.log(
		`Checked ${routes.length} guides, ${links.size} distinct link destinations, action labels, manifest, motion, search and manual copy.`,
	);
}
