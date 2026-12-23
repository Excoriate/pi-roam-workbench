import { join } from "node:path";
import { build } from "esbuild";

// Roam supplies translations in the app. Both standalone demos use English labels.
export function bundle(output, sampleAnswer = "globalThis.sampleAnswer") {
	return build({
		entryPoints: ["src/index.ts"],
		define: { sampleAnswer },
		bundle: true,
		minify: true,
		metafile: true,
		jsx: "automatic",
		outfile: join(output, "player.js"),
		plugins: [
			{
				name: "translations",
				setup(b) {
					b.onResolve({ filter: /^@earendil-works\/pi-roam\/v1(\/web)?$/ }, ({ path }) => ({
						path,
						namespace: "demo",
					}));
					b.onLoad({ filter: /.*/, namespace: "demo" }, () => ({
						contents: "export const plugin=()=>({messages:m=>m});export const useMessages=m=>({t:k=>m.en[k]});",
					}));
				},
			},
		],
	});
}
