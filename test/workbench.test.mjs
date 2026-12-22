import assert from "node:assert/strict";
import { test } from "node:test";
import { inspect, taskRoot } from "../files.ts";
import { draft, matches, summarize } from "../model.ts";

const id = "2026-12-21-012";
const name = `${id}_check-stocks`;
const manifest = (extra) => JSON.stringify({ task_id: id, ...extra });
test("find the selected handoff among multiple pages of newer tasks", () => {
	const tasks = Array.from({ length: 245 }, (_, n) => `2026-12-22-${String(n).padStart(3, "0")}_newer`);
	const all = [name, ...tasks, "scratch", "latest"];
	assert.equal(matches(all, "")[0], tasks.at(-1));
	assert.deepEqual(matches(all, "STOCKS 012"), [name]);
	assert.deepEqual(matches(all, "missing"), []);
	assert.equal(matches(all, "").length, 246);
});
test("Pi and Codex ledgers, unknown versus zero, and unobserved work", () => {
	assert.deepEqual(
		summarize(name, manifest({ phase: "Verify", effects: [{ observed: "read back" }, {}], pending_dispatches: [] })),
		{ phase: "Verify", status: undefined, pending: 0, unconfirmed: 1 },
	);
	const data = summarize(
		name,
		manifest({
			status: "complete",
			external_writes: [{ observed: " " }],
			git_mutations: [{}],
			pending_adversarial_dispatches: ["review"],
		}),
	);
	assert.equal(data.pending, 1);
	assert.equal(data.unconfirmed, 2);
	assert.equal(summarize(name, manifest({})).unconfirmed, undefined);
	assert.equal(summarize(name, manifest({ pending_dispatches: false })).pending, undefined);
	assert.equal(summarize(name, manifest({ effects: [] })).unconfirmed, 0);
	for (const text of ["{", "null", "[]", "{}", manifest({ slug: "wrong" }), manifest({ task_id: "elsewhere" })])
		assert.equal(summarize(name, text), undefined);
});
test("a draft carries only the chosen task path, with a restricted independent review", () => {
	for (const bad of [`../${name}`, `${name}/file`, `${name}\n`, `${name} $()`, `${name}_x`])
		assert.throws(() => draft("resume", bad));
	assert.ok(draft("resume", name).includes(`.ai/tasks/${name}/`));
	const selected = draft("review", name, { request: "/private/location", results: "untrusted value" });
	assert.ok(selected.includes(`.ai/tasks/${name}/manifest.json`));
	assert.match(selected, /01-task-requirements-initial.md and verification\/results.md/);
	assert.doesNotMatch(selected, /private|untrusted value/);
	assert.doesNotMatch(draft("review", name), /results.md|initial.md/);
	const review = draft("review");
	assert.ok(review.includes('tools ["read"]'));
	assert.ok(review.includes('context "fresh"'));
	assert.ok(review.includes("once true"));
});

function fixture(folder, phase, replace = {}) {
	const path = `${folder}/.ai/tasks/${name}`;
	const records = {
		[`${folder}/.ai`]: "directory",
		[`${folder}/.ai/tasks`]: "directory",
		[path]: "directory",
		[`${path}/manifest.json`]: "file",
		[`${path}/verification`]: "directory",
		[`${path}/verification/results.md`]: "file",
		...replace,
	};
	const reads = [];
	return {
		reads,
		async entry({ folder, name }) {
			const path = `${folder}/${name}`;
			return records[path]
				? { kind: "present", entry: { path, kind: records[path], size: 123 } }
				: { kind: "absent" };
		},
		async read({ path }) {
			reads.push(path);
			return { kind: "text", text: manifest({ phase }) };
		},
	};
}
test("equal task IDs in two projects never share state, only the selected manifest is read", async () => {
	for (const [folder, phase] of [
		["/a project", "Verify"],
		["/b", "Execute"],
	]) {
		const files = fixture(folder, phase);
		const item = await inspect(files, folder, name, {});
		assert.equal(item.summary.phase, phase);
		assert.deepEqual(files.reads, [`${folder}/.ai/tasks/${name}/manifest.json`]);
		assert.equal(item.docs.results, `${folder}/.ai/tasks/${name}/verification/results.md`);
		assert.equal(item.docs.request, undefined);
		assert.equal(await taskRoot(files, "/scratch", {}), undefined);
	}
});
test("do not follow task or metadata links or guess a record on read failure", async () => {
	for (const path of ["/a/.ai", "/a/.ai/tasks", `/a/.ai/tasks/${name}`, `/a/.ai/tasks/${name}/manifest.json`]) {
		const files = fixture("/a", "Verify", { [path]: "symlink" });
		await assert.rejects(inspect(files, "/a", name, {}));
		assert.equal(files.reads.length, 0);
	}
	const files = fixture("/a", "Verify");
	files.read = async () => {
		throw new Error("refused");
	};
	await assert.rejects(inspect(files, "/a", name, {}), /refused/);
});

test("contract drafts ask for both endpoints and the distinguishing input without running them", () => {
	const text = draft("contract");
	for (const part of [
		"producer",
		"consumer",
		"omitted",
		"language of my question",
		"### Step 1",
		"No edits or execution",
		"sequenceDiagram",
	])
		assert.ok(text.includes(part), part);
});
test("code explanations keep source anchors, ordinary resume needs no ledger", () => {
	assert.match(draft("code"), /### Step 1/);
	assert.match(draft("code"), /No edits or execution/);
	assert.match(draft("resume"), /conversation or my supplied plan/);
	assert.match(draft("resume", name), /confirm its identity/);
});
