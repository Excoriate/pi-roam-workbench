import { githubTags, parse } from "@earendil-works/elanor-markdown/core";

// Read a small, unambiguous subset of finished answers. Roam still renders the original.
type Sample = { title: string; code: string };
export type Exchange = { from: string; to: string; label: string; sample?: Sample };

// Use the same block boundaries as the transcript. A diagram inside a quote,
// a collapsed element or a code example cannot own the footer of this answer.
function sections(markdown: string) {
	const blocks = parse(markdown, { allowedTags: githubTags, breaks: true });
	let diagram: string[] | undefined;
	const samples = new Map<number, Sample | undefined>();
	let inWalkthrough = false;
	for (const [index, block] of blocks.entries()) {
		if (block.type === "diagram") {
			const source = block.source
				.split("\n")
				.map((line) => line.trim())
				.filter(Boolean);
			if (source[0] === "sequenceDiagram") {
				if (diagram) return;
				diagram = source.slice(1);
				inWalkthrough = true;
			} else if (source.some((line) => line.includes("sequenceDiagram"))) return;
		}
		if (block.type === "codeBlock" && block.open) return;
		if (!inWalkthrough || block.type !== "heading") continue;
		const heading = block.children[0];
		const step =
			block.depth === 3 && block.children.length === 1 && heading?.type === "text"
				? /^Step ([1-9]\d?)(?: [—–-] (.{1,140}))?$/.exec(heading.value)
				: null;
		if (!step) {
			inWalkthrough = false;
			continue;
		}
		const number = Number(step[1]);
		const excerpt = blocks[index + 1];
		if (
			!samples.has(number) &&
			excerpt?.type === "codeBlock" &&
			excerpt.language &&
			excerpt.code.trim() &&
			excerpt.code.length <= 1200 &&
			excerpt.code.split("\n").length <= 12
		) {
			samples.set(number, { title: step[2] ?? "", code: excerpt.code });
		} else samples.set(number, undefined);
	}
	if (diagram) return { diagram, samples };
}

export function sequence(markdown: string): Exchange[] {
	if (markdown.length > 64000 || !markdown.includes("sequenceDiagram")) return [];
	const parsed = sections(markdown);
	if (!parsed) return [];
	const body = parsed.diagram;
	const names = new Map<string, string>();
	const steps: Exchange[] = [];
	for (const line of body) {
		if (line.length > 240 || /;|<\/?[a-zA-Z][^>]*>/.test(line)) return [];
		if (line === "autonumber" && !steps.length) continue;
		const declaration = /^(?:participant|actor)\s+(\w+)(?:\s+as\s+(.+))?$/.exec(line);
		if (declaration?.[1] && !steps.length) {
			if (names.has(declaration[1])) return [];
			names.set(declaration[1], declaration[2] || declaration[1]);
			continue;
		}
		const message = /^(\w+)\s*--?>>\s*(\w+)\s*:\s*(.+)$/.exec(line);
		if (!message?.[1] || !message[2] || !message[3] || steps.length >= 24) return [];
		const [, from, to, label] = message;
		if (!names.has(from)) names.set(from, from);
		if (!names.has(to)) names.set(to, to);
		const sample = parsed.samples.get(steps.length + 1);
		steps.push(sample ? { from, to, label, sample } : { from, to, label });
	}
	if (steps.length < 2) return [];
	// If aliases collide with another participant, use distinct IDs throughout.
	const labels = new Set(Array.from(names.values(), (name) => name.replace(/\s+/g, " ").trim()));
	if (labels.size < names.size) return steps;
	return steps.map((step) => ({
		...step,
		from: names.get(step.from) ?? step.from,
		to: names.get(step.to) ?? step.to,
	}));
}

// A row implies neighbors. Never draw one across a fork, a skip or a self-call.
export function route(steps: readonly Exchange[]) {
	const names = [...new Set(steps.flatMap(({ from, to }) => [from, to]))];
	if (names.length < 3 || names.length > 5) return;
	const seen = new Set<number>();
	for (const { from, to } of steps) {
		const a = names.indexOf(from),
			b = names.indexOf(to);
		if (Math.abs(a - b) !== 1) return;
		seen.add(Math.min(a, b));
	}
	if (seen.size === names.length - 1) return names;
}
