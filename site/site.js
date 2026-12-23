// Open the real footer once. Visitors can collapse it and start again.
const player = document.querySelector("[data-player]");
const open = () => {
	const button = player.querySelector("button[aria-expanded=false]");
	if (!button) return;
	observer.disconnect();
	button.click();
};
const observer = new MutationObserver(open);
observer.observe(player, { childList: true });
open();

for (const button of document.querySelectorAll("[data-copy]")) {
	if (!navigator.clipboard?.writeText) continue;
	const label = button.textContent;
	const code = document.getElementById(button.dataset.copy);
	button.hidden = false;
	button.setAttribute("aria-live", "polite");
	let timer;
	button.addEventListener("click", async () => {
		clearTimeout(timer);
		try {
			await navigator.clipboard.writeText(code.textContent);
			button.textContent = "Copied";
		} catch {
			const range = document.createRange();
			range.selectNodeContents(code);
			const selection = window.getSelection();
			selection.removeAllRanges();
			selection.addRange(range);
			button.textContent = "Select and copy manually";
		}
		timer = setTimeout(() => {
			button.textContent = label;
		}, 3000);
	});
}
function openHelp() {
	if (location.hash === "#help") document.getElementById("help").open = true;
}
window.addEventListener("hashchange", openHelp);
openHelp();
