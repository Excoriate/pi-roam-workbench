// Standalone demo entry. Roam itself mounts the footer through web.tsx.
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { Walkthrough } from "../replay.tsx";

declare const sampleAnswer: string;
const target = document.querySelector("[data-player]");
if (!target) throw new Error("Missing demo frame");
createRoot(target).render(
	createElement(Walkthrough, {
		answer: { key: "demo", markdown: sampleAnswer },
		time: null,
		quote: null,
		arrived: false,
		copy: null,
		quoteButton: null,
		timeNode: null,
		BuiltIn: () => null,
	}),
);
