import type { Context } from "@earendil-works/pi-roam/v1";
import type { Files } from "@earendil-works/pi-roam/v1/files";
import type { PlainAccess } from "@earendil-works/pi-roam/v1/web";
import { isTask, summarize } from "./model.ts";

export type Reader = Pick<PlainAccess<typeof Files>, "entry" | "read">;
export type DocumentName = "manifest" | "request" | "results";

async function child(files: Reader, folder: string, name: string, kind: "file" | "directory", ctx: Context) {
	const result = await files.entry({ folder, name }, ctx);
	if (result.kind === "absent") return undefined;
	if (result.entry.kind !== kind) throw new Error("Unexpected file type");
	return result.entry;
}

export async function taskRoot(files: Reader, folder: string, ctx: Context) {
	const ai = await child(files, folder, ".ai", "directory", ctx);
	return ai && (await child(files, ai.path, "tasks", "directory", ctx))?.path;
}

export async function inspect(files: Reader, folder: string, name: string, ctx: Context) {
	if (!isTask(name)) throw new Error("Invalid task folder");
	const root = await taskRoot(files, folder, ctx);
	const task = root && (await child(files, root, name, "directory", ctx));
	if (!task) throw new Error("Missing task");
	const doc = (name: string) => child(files, task.path, name, "file", ctx);
	const [manifest, request, verification] = await Promise.all([
		doc("manifest.json"),
		doc("01-task-requirements-initial.md"),
		child(files, task.path, "verification", "directory", ctx),
	]);
	const results = verification && (await child(files, verification.path, "results.md", "file", ctx));
	const docs: Partial<Record<DocumentName, string>> = {};
	if (request) docs.request = request.path;
	if (results) docs.results = results.path;
	if (manifest) docs.manifest = manifest.path;
	const content = manifest && manifest.size <= 256 * 1024 ? await files.read({ path: manifest.path }, ctx) : undefined;
	const summary = content?.kind === "text" ? summarize(name, content.text) : undefined;
	return { docs, summary };
}
