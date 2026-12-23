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

function openHelp() {
	if (location.hash === "#help") document.getElementById("help").open = true;
}
document.querySelector('a[href="#help"]').addEventListener("click", () => {
	document.getElementById("help").open = true;
});
window.addEventListener("hashchange", openHelp);
openHelp();

// One path for both the painted wire and the moving signal. Stop consuming frames
// off screen, and preserve the reader's explicit pause across tab changes.
const diagram = document.querySelector(".diagram");
const transport = diagram.querySelector(".transport");
const toggle = transport.querySelector("button");
const packet = diagram.querySelector(".packet");
const wire = diagram.querySelector("#wire");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const phases = [
	"Caller sends a request",
	"Submit asks the queue",
	"Queue sends its decision",
	"Submit returns a status",
];
const points = [0, 0.235, 0.549, 0.865, 1];
const length = wire.getTotalLength();
let elapsed = 0;
let last;
let frame;
let visible = false;
let paused = false;
function tick(now) {
	if (last !== undefined) elapsed = (elapsed + Math.min(now - last, 100)) % 10400;
	last = now;
	const step = Math.floor(elapsed / 2600);
	const t = Math.min(1, (elapsed / 2600 - step) * 1.32);
	const fraction = points[step] + (points[step + 1] - points[step]) * t * t * (3 - 2 * t);
	const { x, y } = wire.getPointAtLength(fraction * length);
	packet.setAttribute("transform", `translate(${x} ${y})`);
	packet.style.opacity = String(Math.min(1, elapsed / 240, (10400 - elapsed) / 350));
	if (diagram.dataset.step !== String(step)) {
		diagram.dataset.step = String(step);
		transport.querySelector(".phase").textContent = phases[step];
	}
	frame = requestAnimationFrame(tick);
}
function resume() {
	cancelAnimationFrame(frame);
	last = undefined;
	transport.hidden = motion.matches;
	if (!paused && visible && !document.hidden && !motion.matches) frame = requestAnimationFrame(tick);
}
toggle.addEventListener("click", () => {
	paused = !paused;
	const label = paused ? "Play animation" : "Pause animation";
	toggle.setAttribute("aria-label", label);
	toggle.title = label;
	resume();
});
document.addEventListener("visibilitychange", resume);
motion.addEventListener("change", resume);
new IntersectionObserver(([entry]) => {
	visible = entry.isIntersecting;
	resume();
}).observe(diagram);

new MutationObserver(() => {
	if (motion.matches) return;
	player.querySelector('[aria-live="polite"]')?.animate(
		[
			{ opacity: 0.55, transform: "translateY(5px)" },
			{ opacity: 1, transform: "translateY(0)" },
		],
		{ duration: 230, easing: "cubic-bezier(.2,.7,.2,1)" },
	);
}).observe(player, { subtree: true, childList: true, characterData: true });
