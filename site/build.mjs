import assert from "node:assert/strict";
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { bundle } from "../demo/bundle.mjs";
import { buildDocs } from "./docs.mjs";

const read = (path) => readFile(path, "utf8");
const { version } = JSON.parse(await read("plugin.json"));
assert.equal(version, JSON.parse(await read("package.json")).version);
assert.match(version, /^\d+\.\d+\.\d+$/);
const tag = `v${version}`;
const repo = "https://github.com/Excoriate/pi-roam-workbench";
const source = `git:github.com/Excoriate/pi-roam-workbench@${tag}`;
const revision = process.env.GITHUB_SHA ?? "local";
assert.match(revision, /^(local|[0-9a-f]{40})$/);
// Retained sites must keep pointing to their own install instructions during release prep.
const ref = revision === "local" ? "main" : revision;
const readme = await read("README.md");
const [install, question] = [...readme.matchAll(/\x60{3}text\n([\s\S]*?)\n\x60{3}/g)].map((match) => match[1]);
assert.equal(install, source);
assert.ok(question?.includes("submit(3)"));
const prompt = question.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const values = { repo, tag, source, revision, prompt, layers: await read("site/layers.svg") };
const html = (await read("site/index.html")).replace(/\{\{(\w+)\}\}/g, (_, key) => {
	assert.ok(Object.hasOwn(values, key), key);
	return values[key];
});
const out = "node_modules/.cache/workbench-site";
await mkdir(out, { recursive: true });
await writeFile(`${out}/index.html`, html);
await buildDocs({ out, repo, ref, revision, tag, readme });
for (const file of ["site.css", "site.js", "copy.js", "docs.css", "docs.js"])
	await copyFile(`site/${file}`, `${out}/${file}`);
await copyFile("docs/brand/mark.svg", `${out}/mark.svg`);
const fonts = "node_modules/@earendil-works/elanor-fonts";
await copyFile(`${fonts}/files/NiphraSans-latin.woff2`, `${out}/sans.woff2`);
const { metafile } = await bundle(out, JSON.stringify(await read("demo/answer.md")));
const licenses = [await read("LICENSE"), await read(`${fonts}/licenses/niphra-sans.txt`)];
const packages = new Set();
for (const file of Object.keys(metafile.inputs)) {
	const dependency = file.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
	if (dependency) packages.add(dependency[1]);
}
for (const dir of packages) {
	const file = (await readdir(dir)).find((name) => /^license(\.md|\.txt)?$/i.test(name));
	assert.ok(file, `Missing license in ${dir}`);
	licenses.push(`${dir.slice(dir.lastIndexOf("node_modules/") + 13)}\n${await read(`${dir}/${file}`)}`);
}
await writeFile(`${out}/licenses.txt`, licenses.join("\n\n"));
const browser = await chromium.launch();
try {
	const page = await browser.newPage({
		viewport: { width: 1200, height: 630 },
		offline: true,
		reducedMotion: "reduce",
	});
	page.setDefaultTimeout(5000);
	await page.goto(pathToFileURL(resolve(out, "index.html")).href);
	await page.addStyleTag({
		content:
			"nav a:not(.brand),.links {display:none} .hero {height:550px;display:grid} .wrap {width:90%} .intro {padding:0} header {height:90px} .brand {font-size:30px}",
	});
	await page.evaluate(() => document.fonts.ready.then(() => true));
	await page.screenshot({ path: `${out}/preview.png` });
} finally {
	await browser.close();
}
console.log(`Built ${out} for ${tag} at ${revision}`);
