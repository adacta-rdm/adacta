import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { readSourceGraph } from "~/arch/graph/readSourceGraph.ts";

describe("readSourceGraph", () => {
	let root: string;

	beforeEach(async () => {
		root = await mkdtemp(join(tmpdir(), "adacta-graph-"));
	});

	afterEach(async () => {
		await rm(root, { recursive: true, force: true });
	});

	async function write(files: Record<string, string>) {
		for (const [path, code] of Object.entries(files)) {
			await mkdir(dirname(join(root, path)), { recursive: true });
			await writeFile(join(root, path), code);
		}
	}

	test("records a type import like a value import", async () => {
		await write({
			"app/a.ts": `import type { B } from "./b.ts";\nexport const a: B = 1;`,
			"app/b.ts": "export type B = number;",
		});

		const graph = readSourceGraph(root, ["app"]);

		expect(graph.find(({ path }) => path === "app/a.ts")?.imports).toEqual(["app/b.ts"]);
	});

	test("resolves the alias and a missing file extension", async () => {
		await write({
			"app/a.ts": `import { b } from "~/app/b";\nimport { c } from "./c.tsx";\nexport const a = [b, c];`,
			"app/b.ts": "export const b = 1;",
			"app/c.tsx": "export const c = 1;",
		});

		const graph = readSourceGraph(root, ["app"]);

		expect(graph.find(({ path }) => path === "app/a.ts")?.imports).toEqual([
			"app/b.ts",
			"app/c.tsx",
		]);
	});

	test("leaves out packages", async () => {
		await write({ "app/a.ts": `import { join } from "node:path";\nexport const a = join;` });

		const graph = readSourceGraph(root, ["app"]);

		expect(graph).toMatchObject([{ path: "app/a.ts", imports: [] }]);
	});

	test("lists value exports and leaves out type exports", async () => {
		await write({ "app/a.ts": "export const a = 1;\nexport type B = string;" });

		const graph = readSourceGraph(root, ["app"]);

		expect(graph).toMatchObject([{ valueExports: ["a"] }]);
	});

	// A test may import private files. Therefore a test is no consumer.
	test("leaves out tests and declaration files", async () => {
		await write({
			"app/__tests__/a.test.ts": "export const a = 1;",
			"app/b.test.ts": "export const b = 1;",
			"app/c.d.ts": "export const c: number;",
		});

		const graph = readSourceGraph(root, ["app"]);

		expect(graph).toEqual([]);
	});
});
