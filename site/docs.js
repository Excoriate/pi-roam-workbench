const dialog = document.querySelector("dialog");
const input = dialog.querySelector("input");
const launch = document.getElementById("search");
const results = document.getElementById("results");
const menu = document.querySelector(".compact");

function search() {
	const words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
	const matches = globalThis.workbenchIndex.filter(({ label, heading, body }) =>
		words.every((word) => `${label} ${heading} ${body}`.toLowerCase().includes(word)),
	);
	// Prefer section names and whole words over fragments like “pin” in “typing”.
	function score({ heading, body }) {
		const title = heading.toLowerCase();
		const terms = body.toLowerCase().split(/[^a-z0-9]+/);
		return words.reduce(
			(sum, w) => sum + (title.includes(w) ? 10 : 0) + terms.filter((term) => term === w).length,
			0,
		);
	}
	matches.sort((a, b) => score(b) - score(a));
	dialog.querySelector("[role=status]").textContent = matches.length
		? `${matches.length} ${matches.length === 1 ? "result" : "results"}`
		: "No matches. Try “pin”, “weights” or “manifest”.";
	results.replaceChildren(
		...matches.map(({ label, heading, href, body }) => {
			const a = document.createElement("a");
			a.href = dialog.dataset.base + href;
			const group = document.createElement("small");
			group.textContent = label;
			a.append(group, heading);
			const pos = body.toLowerCase().indexOf(words[0]);
			if (words.length && pos >= 0) {
				const snippet = document.createElement("small");
				const start = Math.max(0, body.lastIndexOf(" ", Math.max(0, pos - 28)));
				snippet.textContent =
					(start ? "…" : "") + body.slice(start, start + 114).trim() + (body.length > start + 114 ? "…" : "");
				a.append(snippet);
			}
			return a;
		}),
	);
}
function showSearch() {
	menu.open = false;
	dialog.showModal();
	input.select();
	search();
}
const available = Array.isArray(globalThis.workbenchIndex);
launch.hidden = !available;
document.addEventListener("focusin", (event) => {
	if (!menu.contains(event.target)) menu.open = false;
});
launch.addEventListener("click", showSearch);
input.addEventListener("input", search);
input.addEventListener("keydown", (event) => {
	if (event.key === "Enter") {
		event.preventDefault();
		results.firstElementChild?.click();
	}
});
results.addEventListener("click", (event) => {
	if (event.target.closest("a")) dialog.close();
});
document.addEventListener("keydown", (event) => {
	if (available && event.key === "/" && !dialog.open && !event.metaKey && !event.altKey && !event.ctrlKey) {
		event.preventDefault();
		showSearch();
	}
	if (event.key === "Escape" && menu.open) {
		menu.open = false;
		menu.querySelector("summary").focus();
	}
});
document.addEventListener("click", (event) => {
	if (!menu.contains(event.target) || event.target.closest("a")) menu.open = false;
});
