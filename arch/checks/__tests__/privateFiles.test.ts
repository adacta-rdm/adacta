import { describe, expect, test } from "bun:test";

import { privateFiles } from "~/arch/checks/privateFiles.ts";
import { sourceFile } from "~/arch/testUtils/sourceFile.ts";

describe("privateFiles", () => {
	test("reports an import from outside the parent of internal", () => {
		const files = [
			sourceFile("app/lib/dataset/csv.ts", { imports: ["app/lib/pid/internal/route.ts"] }),
		];

		const findings = privateFiles.run(files);

		expect(findings).toEqual([
			{ file: "app/lib/dataset/csv.ts", detail: "imports app/lib/pid/internal/route.ts" },
		]);
	});

	test("accepts an import from inside the parent of internal", () => {
		const files = [
			sourceFile("app/lib/pid/trace.ts", { imports: ["app/lib/pid/internal/route.ts"] }),
			sourceFile("app/lib/pid/internal/a.ts", { imports: ["app/lib/pid/internal/route.ts"] }),
			sourceFile("app/lib/pid/sub/b.ts", { imports: ["app/lib/pid/internal/route.ts"] }),
		];

		const findings = privateFiles.run(files);

		expect(findings).toEqual([]);
	});

	// The name of another directory can start with the name of this one.
	test("reports an import from a directory with the same prefix", () => {
		const files = [
			sourceFile("app/lib/pid-x/a.ts", { imports: ["app/lib/pid/internal/route.ts"] }),
		];

		const findings = privateFiles.run(files);

		expect(findings).toHaveLength(1);
	});
});
