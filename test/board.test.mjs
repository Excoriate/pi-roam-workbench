import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { board } from "../board.ts";
import { actions } from "../model.ts";

test("the shipped calculator exposes uncertainty and respects weights", () => {
	const source = board.split("<script>")[1].split("</script>")[0];
	const bounds = runInNewContext(
		`${source.slice(source.indexOf("function bounds"), source.indexOf("function draw"))}bounds`,
	);
	const weights = { weight0: "5", weight1: "0", weight2: "0", weight3: "0" };
	assert.deepEqual([...bounds(weights, "a")], [20, 100]);
	assert.deepEqual([...bounds({ ...weights, a0: "4", a1: "1" }, "a")], [80, 80]);
	assert.deepEqual([...bounds({ ...weights, weight1: "5", a0: "4" }, "a")], [50, 90]);
	assert.equal(bounds({ ...weights, weight0: "0" }, "a"), null);
	assert.equal(bounds({ ...weights, weight0: "-2" }, "a"), null);
	assert.doesNotMatch(board, /pi\.send|innerHTML|fetch\(|https?:/);
});
test("everyday workflows choose native outputs and keep external actions separate", () => {
	assert.equal(Object.keys(actions).length, 24);
	for (const key of ["learn", "compare", "plan"]) assert.match(actions[key], /pi\.state/);
	for (const key of ["write", "brief"]) assert.match(actions[key], /Do not send/);
	assert.match(actions.challenge, /Do not modify/);
	assert.match(actions.opportunity, /No outreach/);
});
