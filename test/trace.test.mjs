import assert from "node:assert/strict";
import { test } from "node:test";
import { route, sequence } from "../trace.ts";

const fenced = (body) => `Intro\n\n\x60\x60\x60mermaid\nsequenceDiagram\n${body}\n\x60\x60\x60\n\nConclusion`;
const valid = "participant T as Total\nT->>S: sum([-2, 1])\nS-->>T: -1";
test("replay preserves alias, direction and signed values", () => {
	assert.deepEqual(sequence(fenced(valid)), [
		{ from: "Total", to: "S", label: "sum([-2, 1])" },
		{ from: "S", to: "Total", label: "-1" },
	]);
	assert.equal(sequence(fenced(valid).replaceAll("\n", "\r\n")).length, 2);
});
test("duplicate aliases never collapse two lifelines into one", () => {
	for (const participants of ["participant A as B", "actor A as Queue\nactor B as Queue"]) {
		const steps = sequence(fenced(`${participants}\nA->>B: Ping\nB-->>A: Pong`));
		assert.deepEqual(steps, [
			{ from: "A", to: "B", label: "Ping" },
			{ from: "B", to: "A", label: "Pong" },
		]);
	}
});
test("comparisons and object values remain readable in the walkthrough", () => {
	const steps = sequence(fenced("A->>B: x > 2\nB-->>A: {x: 2}\nA->>B: x < 3"));
	assert.deepEqual(
		steps.map((step) => step.label),
		["x > 2", "{x: 2}", "x < 3"],
	);
});
test("reject ambiguous, non-linear, multiple and oversized traces", () => {
	for (const bad of [
		"",
		"sequenceDiagram",
		fenced(valid) + fenced(valid),
		fenced(`${valid}\nNote over T: delay`),
		fenced(`par x\n${valid}\nend`),
		fenced(`${valid}\nS->>T: <img>`),
		fenced("S->>T: a\n".repeat(25)),
		fenced(valid).replace("mermaid", "text"),
		fenced(valid).slice(0, -18),
	])
		assert.deepEqual(sequence(bad), []);
});

const sample = "### Step 2 — sum.ts:5\n\n```ts\nreturn a + b;\n```";
const code = "```js\nreturn 2*x\n```";
const map = "```mermaid\nflowchart LR\nT --> S\n```";
test("excerpts and a context map coexist with one sequence, by step number only", () => {
	for (const other of [map, code, code.replaceAll("```", "~~~")]) {
		for (const text of [`${other}\n${fenced(valid)}`, `${fenced(valid)}\n${other}`]) {
			const steps = sequence(`${text}\n${sample}`);
			assert.equal(steps.length, 2);
			assert.equal(steps[0].sample, undefined);
			assert.deepEqual(steps[1].sample, { title: "sum.ts:5", language: "ts", code: "return a + b;" });
		}
	}
});
test("follow one value across source, wire and consumer without guessing the syntax", () => {
	const trace = fenced("Client->>Transport: retries = 0\nTransport->>Handler: {}\nHandler->>Store: retries = 3");
	const samples = [
		["Paso", "client.go:4", "go", 'Retries int `json:"retries,omitempty"`'],
		["Stap", "body", "json", "{}"],
		["Étape", "handler.py:8", "python", 'retries = body.get("retries", 3)'],
	];
	const text = samples.map(([prefix, title, tag, code], i) =>
		[`### ${prefix} ${i + 1} — \`\`${title}\`\``, `\`\`\`${tag}`, code, "```"].join("\n"),
	);
	const steps = sequence([trace, ...text].join("\n\n"));
	assert.deepEqual(
		steps.map((s) => s.sample),
		samples.map(([, title, language, code]) => ({ title, language, code })),
	);
});
test("translated steps preserve later samples and source spelling across Unicode variants", () => {
	const read = (heading) => sequence([fenced(valid), `### ${heading}`, code, sample].join("\n\n"));
	const file = "re\u0301sultat.go";
	for (const word of ["ÉTAPE", "Étape".normalize("NFD"), "ADIM", "Adım"]) {
		for (const suffix of [":5", "#L5"]) {
			const steps = read(`${word}\u00a01 — \`${file}\`${suffix}`);
			assert.equal(steps[0].sample?.title, file + suffix);
			assert.equal(steps[1].sample?.title, "sum.ts:5");
		}
	}
	for (const other of ["Setup", "Step 1 — `file` ignored", "`Step` 1", "Step 1 — `file`:5 and more"]) {
		assert.ok(read(other).every((step) => !step.sample));
	}
});
test("a language before an inline symbol preserves the exact snippets on either side", () => {
	const trace = fenced("Emitter->>Wire: limit = 0\nWire->>Reader: {}\nReader-->>Caller: limit = 5");
	const parts = [
		"### Step 1 — Go · `Limit`\n```go\nLimit int\n```",
		"### Step 2 — JSON · `body`\nA description.\n\n```json\n{}\n```",
		'### Step 3 — Python · `dict.get`\n```python\nbody.get("limit", 5)\n```',
	];
	const steps = sequence([trace, ...parts].join("\n\n"));
	assert.deepEqual(
		steps.map((step) => step.sample),
		[
			{ title: "Go · Limit", language: "go", code: "Limit int" },
			undefined,
			{ title: "Python · dict.get", language: "python", code: 'body.get("limit", 5)' },
		],
	);
});
test("inline source and value in a return heading keep both its snippet and the next step", () => {
	const trace = fenced("A->>B: submit(0)\nB->>C: retries(0)\nC-->>B: 3\nB->>D: queue(3)");
	const next = "### Step 4 — `queue(3)`\n```ts\nreturn queue(retries(n));\n```";
	const read = (heading) => sequence([trace, `### ${heading}`, "```ts\nreturn n || 3;\n```", next].join("\n\n"));
	for (const [heading, title] of [
		["Step 3 — `retries` returns `3`", "retries returns 3"],
		["Step 3 — `retries` returns `3`.", "retries returns 3."],
		["Paso 3 — TS · `retries` devuelve `3`", "TS · retries devuelve 3"],
	]) {
		assert.deepEqual(
			read(heading).map((step) => step.sample),
			[
				undefined,
				undefined,
				{ title, language: "ts", code: "return n || 3;" },
				{ title: "queue(3)", language: "ts", code: "return queue(retries(n));" },
			],
		);
	}
	for (const heading of [
		"Step `3` — `retries` returns `3`",
		"Step 3 — `retries` [returns](https://example.org) `3`",
		"Step 3 — `retries` returns `3` ignored",
		`Step 3 — \`retries\` returns \`${"3".repeat(140)}\``,
	]) {
		assert.ok(read(heading).every((step) => !step.sample));
	}
});
test("retain punctuation in language tags and reject titles that disguise a step number", () => {
	for (const language of ["c++", "c#", "objective-c", "hcl", "sql", "rust", "bash", "yaml", "elixir"]) {
		const steps = sequence(`${fenced(valid)}\n${sample.replace("```ts", `\`\`\`${language}`)}`);
		assert.equal(steps[1].sample.language, language);
	}
	for (const text of [
		sample.replace("Step 2", "`Step 2`"),
		sample.replace("Step 2", "Step `2`"),
		sample.replace("sum.ts:5", "[file](https://example.org)"),
	]) {
		assert.equal(sequence(`${fenced(valid)}\n${text}`)[1].sample, undefined);
	}
});
test("no association for duplicate, remote, oversized or unlabelled excerpts", () => {
	for (const text of [
		`${sample}\n${sample}`,
		sample.replace("sum.ts:5", "source\nOther topic"),
		sample.replace("a + b", "x".repeat(1201)),
		sample.replace("```ts", "```"),
		code,
		sample.replace("Step 2", "Step 22"),
	]) {
		const steps = sequence(`${fenced(valid)}\n${text}`);
		assert.equal(steps.length, 2);
		assert.ok(steps.every((s) => s.sample === undefined));
	}
});
test("replay never promotes quoted examples, ambiguous sequences or unclosed fences", () => {
	for (const text of [
		`\`\`\`\`md\n${fenced(valid)}\n\`\`\`\``,
		`${fenced(valid)}\n${fenced(valid)}`,
		`${fenced(valid)}\n\`\`\`js`,
		fenced(valid).replace("mermaid", "Mermaid"),
		fenced(valid).replace("mermaid", "mmd"),
		fenced(valid) + "x".repeat(64000),
	])
		assert.deepEqual(sequence(text), []);
});

test("the path overview shows return trips without inventing neighbors", () => {
	const steps = sequence(fenced("A->>B: start\nB->>C: ask\nC-->>B: no\nB-->>A: end"));
	assert.deepEqual(route(steps), ["A", "B", "C"]);
	for (const event of [
		{ from: "C", to: "A" },
		{ from: "B", to: "B" },
		{ from: "F", to: "G" },
	]) {
		assert.equal(route([...steps, event]), undefined);
	}
});

test("substeps, other sections and superseded explanations cannot lend source", () => {
	for (const heading of ["Step 2.1", "Step 1–2", "Step 2/3"]) {
		const steps = sequence([fenced(valid), sample.replace("Step 2", heading)].join("\n"));
		assert.deepEqual(steps, sequence(fenced(valid)));
	}
	for (const parts of [
		[sample, fenced(valid)],
		[fenced(valid), "## Setup", sample],
		[fenced(valid), "<!-- older", sample, "-->"],
	]) {
		assert.deepEqual(sequence(parts.join("\n")), sequence(fenced(valid)));
	}
	for (const prefix of ["%% revised", "---\ntitle: After\n---"]) {
		assert.deepEqual(
			sequence(
				[fenced(valid), fenced(valid).replace("sequenceDiagram", `${prefix}\nsequenceDiagram`), sample].join("\n"),
			),
			[],
		);
	}
});

test("do not resurrect a superseded diagram from a comment", () => {
	assert.deepEqual(sequence(["<!-- historical", fenced(valid), "-->"].join("\n")), []);
	assert.equal(sequence([code.replace("return 2*x", "<!--"), fenced(valid)].join("\n")).length, 2);
});

test("follow Roam block boundaries for hidden markup, quotes and underlined sections", () => {
	const plain = sequence(fenced(valid));
	for (const section of ["Reproduce\n---------", "Reproduce\n=========", "## Reproduce"]) {
		assert.deepEqual(sequence([fenced(valid), section, sample].join("\n\n")), plain);
	}
	for (const element of ["pre", "details"]) {
		const wrap = (text) => `<${element}>\n${text}\n</${element}>`;
		assert.deepEqual(sequence(wrap(fenced(valid))), []);
		assert.deepEqual(sequence([fenced(valid), wrap(sample)].join("\n\n")), plain);
	}
	assert.deepEqual(
		sequence(
			fenced(valid)
				.split("\n")
				.map((line) => `> ${line}`)
				.join("\n"),
		),
		[],
	);
});
