import { describe, expect, test } from "bun:test";

import { internalFiles } from "~/arch/checks/internalFiles.ts";
import { sourceFile } from "~/arch/testUtils/sourceFile.ts";

describe("internalFiles", () => {
	test("reports a file that only its own directory imports", () => {
		const files = [
			sourceFile("app/lib/pid/trace.ts", { imports: ["app/lib/pid/route.ts"] }),
			sourceFile("app/lib/pid/route.ts"),
			sourceFile("app/routes/a.tsx", { imports: ["app/lib/pid/trace.ts"] }),
		];

		const findings = internalFiles.run(files);

		expect(findings).toMatchObject([{ file: "app/lib/pid/route.ts" }]);
	});

	test("reports a file in a directory of app/components", () => {
		const files = [sourceFile("app/components/pid/Helper.tsx")];

		const findings = internalFiles.run(files);

		expect(findings).toMatchObject([{ file: "app/components/pid/Helper.tsx" }]);
	});

	test("accepts a file in internal", () => {
		const files = [sourceFile("app/lib/pid/internal/route.ts")];

		const findings = internalFiles.run(files);

		expect(findings).toEqual([]);
	});

	test("accepts a file that another directory imports", () => {
		const files = [
			sourceFile("app/lib/pid/trace.ts"),
			sourceFile("seed/a.ts", { imports: ["app/lib/pid/trace.ts"] }),
		];

		const findings = internalFiles.run(files);

		expect(findings).toEqual([]);
	});

	// A topic file directly in app/lib has no internal directory to move into.
	test("ignores a file directly in a library directory", () => {
		const files = [sourceFile("app/lib/dates.ts")];

		const findings = internalFiles.run(files);

		expect(findings).toEqual([]);
	});

	test("ignores a file without value exports", () => {
		const files = [sourceFile("app/lib/docs/script.ts", { valueExports: [] })];

		const findings = internalFiles.run(files);

		expect(findings).toEqual([]);
	});
});
