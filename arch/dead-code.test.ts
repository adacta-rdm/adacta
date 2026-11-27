import { describe, expect, test } from "bun:test";

import { findDeadFiles } from "./dead-code/dead-files.ts";
import type { SourceFile } from "./graph/SourceFile.ts";
import { parseSourceFile } from "./graph/parseSourceFile.ts";

/**
 * Builds a graph from `path: imported paths`. Each file exports one value named
 * after it, so only the class of its path and its imports matter.
 */
function graph(entries: Record<string, string[]>): SourceFile[] {
	return Object.entries(entries).map(([path, imports]) => {
		const stem = path.replace(/^.*\//, "").replace(/\.tsx?$/, "");
		const file = parseSourceFile(path, `export const ${stem.replace(/\W/g, "_")} = 1;`);
		return { ...file, imports, valueImports: imports };
	});
}

describe("findDeadFiles", () => {
	test("a helper that no file imports is dead", () => {
		const files = graph({ "app/lib/dates.ts": [] });

		expect(findDeadFiles(files)).toEqual([expect.stringContaining("app/lib/dates.ts")]);
	});

	test("a helper that a route imports is alive", () => {
		const files = graph({
			"app/routes/orders.tsx": ["app/components/OrderCard.tsx"],
			"app/components/OrderCard.tsx": [],
		});

		expect(findDeadFiles(files)).toEqual([]);
	});

	test("a helper that only a test imports is dead", () => {
		const files = graph({
			"app/lib/dates.ts": [],
			"app/lib/__tests__/dates.test.ts": ["app/lib/dates.ts"],
		});

		expect(findDeadFiles(files)).toEqual([expect.stringContaining("app/lib/dates.ts")]);
	});

	test("a chain of helpers behind a dead helper is dead", () => {
		const files = graph({
			"app/components/Timeline.tsx": ["app/components/TimelineRow.tsx"],
			"app/components/TimelineRow.tsx": [],
		});

		expect(findDeadFiles(files)).toEqual([
			expect.stringContaining("app/components/Timeline.tsx"),
			expect.stringContaining("app/components/TimelineRow.tsx"),
		]);
	});

	test("a helper that only a dead file imports is dead although a file imports it", () => {
		const files = graph({
			"app/routes/orders.tsx": [],
			"app/lib/old-topic.ts": ["app/lib/dates.ts"],
			"app/lib/dates.ts": [],
		});

		const dead = findDeadFiles(files);

		expect(dead).toEqual([
			expect.stringContaining("app/lib/dates.ts"),
			expect.stringContaining("app/lib/old-topic.ts"),
		]);
	});

	test.each([
		"app/routes/orders.tsx",
		"app/root.tsx",
		"app/entry.server.tsx",
		"app/middleware/auth.ts",
		"drizzle/schema/Order.ts",
		"drizzle/views/OpenOrder.ts",
		"drizzle/config.ts",
		"scripts/cli.ts",
		"runtimes/Runtime.ts",
		"seed/seed.ts",
		"e2e/server.ts",
		"app/lib/__tests__/dates.test.ts",
	])("an entry point that no file imports is alive: %s", (path) => {
		const files = graph({ [path]: [] });

		expect(findDeadFiles(files)).toEqual([]);
	});

	test("the files that an entry point imports are alive", () => {
		const files = graph({
			"scripts/cli.ts": ["lib/dates.ts", "app/services/OrderService.ts"],
			"lib/dates.ts": [],
			"app/services/OrderService.ts": ["app/lib/dates.ts"],
			"app/lib/dates.ts": [],
		});

		expect(findDeadFiles(files)).toEqual([]);
	});

	test("a service that no file imports is dead", () => {
		const files = graph({ "app/services/OrderService.ts": [] });

		expect(findDeadFiles(files)).toEqual([expect.stringContaining("app/services/OrderService.ts")]);
	});

	test("the message names the file, the rule, and the fix", () => {
		const files = graph({ "app/lib/dates.ts": [] });

		expect(findDeadFiles(files)).toEqual([
			"app/lib/dates.ts: No file outside tests uses it, and it is no entry point. Delete it with its tests, or import it where it is needed.",
		]);
	});

	test("a file for tests is alive when a test imports it", () => {
		const files = graph({
			"app/testUtils/api.ts": [],
			"app/routes/__tests__/orders.test.ts": ["app/testUtils/api.ts"],
		});

		expect(findDeadFiles(files)).toEqual([]);
	});

	test("a file for tests that no test imports is dead", () => {
		const files = graph({ "app/testUtils/api.ts": [] });

		expect(findDeadFiles(files)).toEqual([expect.stringContaining("app/testUtils/api.ts")]);
	});

	test("a file for tests does not make the files that it imports alive", () => {
		const files = graph({
			"app/testUtils/api.ts": ["app/lib/dates.ts", "app/testUtils/records.ts"],
			"app/testUtils/records.ts": [],
			"app/lib/dates.ts": [],
			"app/routes/__tests__/orders.test.ts": ["app/testUtils/api.ts"],
		});

		expect(findDeadFiles(files)).toEqual([expect.stringContaining("app/lib/dates.ts")]);
	});

	test("the configuration of a tool is an entry point for the plugins that it loads", () => {
		const files = graph({
			"vite.config.ts": ["lib/docs/plugin.ts"],
			"lib/docs/plugin.ts": [],
		});

		expect(findDeadFiles(files)).toEqual([]);
	});

	test("a package keeps the command that the scripts of the repository run", () => {
		const files = graph({
			"lib/tsrc/cli.ts": ["lib/tsrc/scanProject.ts"],
			"lib/tsrc/scanProject.ts": [],
			"lib/tsrc/unused.ts": [],
		});

		expect(findDeadFiles(files)).toEqual([expect.stringContaining("lib/tsrc/unused.ts")]);
	});
});
