import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { posix } from "node:path";
import { Marked, Renderer } from "marked";

const guides = [
	["", "Quick start", "README.md"],
	["actions/", "All actions", "docs/guides/actions.md"],
	["configuration/", "Settings & controls", "docs/guides/configuration.md"],
	["walkthroughs/", "Walkthroughs & fixes", "docs/guides/getting-started.md"],
	["access/", "Access & sharing", "docs/maintainers/security.md"],
	["contributing/", "Contribute", "CONTRIBUTING.md"],
	["development/", "Local development", "docs/guides/local-development.md"],
];
const home = "https://excoriate.github.io/pi-roam-workbench/";
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function render(markdown, { file, root, blob }) {
	const sections = [];
	let blocks = 0;
	const renderer = new Renderer();
	renderer.html = () => {
		throw new Error(`Raw HTML in ${file}`);
	};
	renderer.image = () => {
		throw new Error(`Unbundled image in ${file}`);
	};
	renderer.heading = function ({ depth, text, tokens }) {
		const id = text
			.toLowerCase()
			.replace(/[^a-z0-9 -]/g, "")
			.replace(/ +/g, "-");
		assert.ok(id && !sections.some((s) => s.id === id), text);
		sections.push({ id, text, depth });
		return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>`;
	};
	renderer.code = function (token) {
		const id = `sample-${++blocks}`;
		const pre = Renderer.prototype.code
			.call(this, token)
			.replace("<code", `<code id="${id}"`)
			.replace("\n</code>", "</code>");
		return `<div class="copy">${pre}<button type="button" data-copy="${id}" hidden>Copy</button></div>`;
	};
	renderer.link = function (token) {
		let href = token.href;
		if (href.startsWith(home)) href = root + href.slice(home.length);
		else if (!href.startsWith("https://") && !href.startsWith("#")) {
			const [name, anchor] = href.split("#");
			const path = posix.join(posix.dirname(file), name);
			assert.ok(/^[\w./-]+$/.test(path) && !path.startsWith("..") && !name.startsWith("/"), href);
			const doc = guides.find(([, , source]) => source === path);
			href = (doc ? `${root}docs/${doc[0]}` : blob + path) + (anchor ? `#${anchor}` : "");
		}
		return Renderer.prototype.link.call(this, { ...token, href });
	};
	const html = new Marked({ renderer }).parse(markdown);
	assert.equal(sections.filter((s) => s.depth === 1).length, 1);
	return { html, sections };
}

export async function buildDocs({ out, repo, ref, revision, tag, readme }) {
	const blob = `${repo}/blob/${ref}/`;
	const index = [];
	for (const [i, [slug, label, file]] of guides.entries()) {
		const root = slug ? "../../" : "../";
		const docs = `${root}docs/`;
		const markdown = slug
			? await readFile(file, "utf8")
			: "# Quick start\n\nWorkbench adds a menu beside the Pi Roam composer and a player below answers with a supported sequence. [Try the player](" +
				home +
				"#demo) with a sample answer, or follow these steps in Roam.\n\n" +
				readme.slice(readme.indexOf("## Install"), readme.indexOf("## Change the question"));
		const { html, sections } = render(markdown, { file, root, blob });
		// A heading inside a fenced example stays part of that example.
		let section;
		for (const token of new Marked().lexer(markdown)) {
			if (token.type === "heading") {
				const heading = sections.find((s) => s.text === token.text);
				section = { label, heading: heading.text, href: `${slug}#${heading.id}`, body: "" };
				index.push(section);
			} else if (section) {
				section.body += token.raw
					.replace(/\]\([^)]+\)/g, "]")
					.replace(/[`*|#]/g, "")
					.replace(/\s+/g, " ");
			}
		}
		const links = guides.map(
			([route, name], j) => `<a href="${docs}${route}" ${i === j ? 'aria-current="page"' : ""}>${esc(name)}</a>`,
		);
		const sidebar = `<h2>Using Workbench</h2>${links.slice(0, 5).join("")}<h2>Contributing</h2>${links.slice(5).join("")}`;
		const toc = sections
			.filter((s) => s.depth === 2)
			.map((s) => `<a href="#${s.id}">${esc(s.text)}</a>`)
			.join("");
		const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(label)} · Workbench for Pi Roam</title>
<meta name="revision" content="${revision}">
<meta name="theme-color" content="#091522">
<link rel="canonical" href="${home}docs/${slug}">
<link rel="icon" href="${root}mark.svg">
<link rel="stylesheet" href="${root}site.css">
<link rel="stylesheet" href="${root}docs.css">
<script defer src="${root}copy.js"></script>
<script defer src="${root}search-index.js"></script>
<script defer src="${root}docs.js"></script>
</head>
<body>
<a class="skip" href="#content">Skip to the guide</a>
<header><nav class="wrap" aria-label="Main">
<a class="brand" href="${root}"><img width="44" height="44" alt="" src="${root}mark.svg">Workbench</a>
<a href="${root}#demo">Demo</a>
<a href="${docs}" class="current">Docs</a>
<a href="${docs}contributing/" class="guide">Contribute</a>
<a href="${repo}">GitHub <span aria-hidden="true">↗</span></a>
</nav></header>
<div class="bar"><div class="wrap">
<details class="compact"><summary>Guides</summary><div>${sidebar}${toc ? `<h2>On this page</h2>${toc}` : ""}</div></details>
<a class="release" href="${repo}/releases/tag/${tag}">Workbench ${tag} ↗</a>
<button id="search" type="button" hidden>Search docs <kbd>/</kbd></button>
</div></div>
<dialog aria-label="Search documentation" data-base="${docs}">
<form method="dialog"><input type="search" aria-label="Search docs" placeholder="Search docs" autocomplete="off"><button type="submit">Close</button></form>
<p role="status"></p><div id="results"></div>
</dialog>
<div class="wrap layout">
<aside aria-label="All guides">${sidebar}</aside>
<main id="content">
<div class="eyebrow">${i < 5 ? "Using Workbench" : "Contributing"} · ${tag}</div>
<article>${html}</article>
<div class="pager">${i ? `<a href="${docs}${guides[i - 1][0]}">← ${esc(guides[i - 1][1])}</a>` : ""}${i + 1 < guides.length ? `<a rel="next" href="${docs}${guides[i + 1][0]}">${esc(guides[i + 1][1])} →</a>` : ""}</div>
<a class="muted" href="${blob}${file}">View source on GitHub ↗</a>
</main>
<aside aria-label="On this page">${toc ? "<h2>On this page</h2>" : ""}${toc}</aside>
</div>
<footer><div class="wrap"><a class="brand" href="${root}">Workbench</a><a href="${docs}">Docs</a><a href="${repo}/issues">Issues</a><a href="${root}licenses.txt">Licenses</a></div></footer>
</body></html>`;
		const folder = `${out}/docs/${slug}`;
		await mkdir(folder, { recursive: true });
		await writeFile(`${folder}index.html`, page);
	}
	await writeFile(`${out}/search-index.js`, `globalThis.workbenchIndex = ${JSON.stringify(index)};`);
}
