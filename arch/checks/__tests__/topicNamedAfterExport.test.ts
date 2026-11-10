import { describe, expect, test } from "bun:test";

import { topicNamedAfterExport } from "~/arch/checks/topicNamedAfterExport.ts";
import { sourceFile } from "~/arch/testUtils/sourceFile.ts";

describe("topicNamedAfterExport", () => {
	test("reports a topic file with an export of the same name", () => {
		const files = [
			sourceFile("app/lib/adjacent-findings.ts", { valueExports: ["adjacentFindings", "other"] }),
		];

		const findings = topicNamedAfterExport.run(files);

		expect(findings).toMatchObject([{ file: "app/lib/adjacent-findings.ts" }]);
	});

	test("accepts a topic file without such an export", () => {
		const files = [sourceFile("app/lib/dates.ts", { valueExports: ["parse", "format"] })];

		const findings = topicNamedAfterExport.run(files);

		expect(findings).toEqual([]);
	});

	test("accepts a file with one export", () => {
		const files = [sourceFile("app/lib/pid/traceGas.ts", { valueExports: ["traceGas"] })];

		const findings = topicNamedAfterExport.run(files);

		expect(findings).toEqual([]);
	});

	// A child of lib/ is a small project. It is often named after its main class.
	test("ignores lib", () => {
		const files = [sourceFile("lib/logger/logger.ts", { valueExports: ["Logger", "level"] })];

		const findings = topicNamedAfterExport.run(files);

		expect(findings).toEqual([]);
	});
});
