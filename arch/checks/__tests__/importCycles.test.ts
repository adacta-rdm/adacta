import { describe, expect, test } from "bun:test";

import { importCycles } from "~/arch/checks/importCycles.ts";
import { sourceFile } from "~/arch/testUtils/sourceFile.ts";

describe("importCycles", () => {
	test("reports two files that import each other", () => {
		const files = [
			sourceFile("app/a.ts", { imports: ["app/b.ts"] }),
			sourceFile("app/b.ts", { imports: ["app/a.ts"] }),
		];

		const findings = importCycles.run(files);

		expect(findings).toEqual([
			{ file: "app/a.ts", detail: "app/a.ts imports app/b.ts; app/b.ts imports app/a.ts" },
		]);
	});

	test("reports a longer cycle once", () => {
		const files = [
			sourceFile("lib/a/a.ts", { imports: ["lib/b/b.ts"] }),
			sourceFile("lib/b/b.ts", { imports: ["app/lib/c.ts"] }),
			sourceFile("app/lib/c.ts", { imports: ["lib/a/a.ts"] }),
		];

		const findings = importCycles.run(files);

		expect(findings).toHaveLength(1);
	});

	test("accepts imports in one direction", () => {
		const files = [
			sourceFile("app/a.ts", { imports: ["app/b.ts"] }),
			sourceFile("app/b.ts", { imports: ["app/c.ts"] }),
			sourceFile("app/c.ts"),
		];

		const findings = importCycles.run(files);

		expect(findings).toEqual([]);
	});

	// The rules cover app/ and lib/. Other directories are read only as consumers.
	test("ignores a cycle outside app and lib", () => {
		const files = [
			sourceFile("seed/a.ts", { imports: ["seed/b.ts"] }),
			sourceFile("seed/b.ts", { imports: ["seed/a.ts"] }),
		];

		const findings = importCycles.run(files);

		expect(findings).toEqual([]);
	});
});
