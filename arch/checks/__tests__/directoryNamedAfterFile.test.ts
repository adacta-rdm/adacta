import { describe, expect, test } from "bun:test";

import { directoryNamedAfterFile } from "~/arch/checks/directoryNamedAfterFile.ts";
import { sourceFile } from "~/arch/testUtils/sourceFile.ts";

describe("directoryNamedAfterFile", () => {
	test("reports a directory named after a file that it contains", () => {
		const files = [sourceFile("app/components/PIDEditor/PIDEditor.tsx")];

		const findings = directoryNamedAfterFile.run(files);

		expect(findings).toMatchObject([{ file: "app/components/PIDEditor" }]);
	});

	test("ignores case and hyphens", () => {
		const files = [sourceFile("app/components/pid-editor/PIDEditor.tsx")];

		const findings = directoryNamedAfterFile.run(files);

		expect(findings).toHaveLength(1);
	});

	test("accepts a directory named after a topic", () => {
		const files = [sourceFile("app/components/pid/PIDEditor.tsx")];

		const findings = directoryNamedAfterFile.run(files);

		expect(findings).toEqual([]);
	});

	test("ignores lib", () => {
		const files = [sourceFile("lib/logger/logger.ts")];

		const findings = directoryNamedAfterFile.run(files);

		expect(findings).toEqual([]);
	});
});
