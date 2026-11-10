import { describe, expect, test } from "bun:test";

import { topicDirectoryNames } from "~/arch/checks/topicDirectoryNames.ts";
import { sourceFile } from "~/arch/testUtils/sourceFile.ts";

describe("topicDirectoryNames", () => {
	test("reports a directory in a library that is not in kebab case", () => {
		const files = [sourceFile("app/lib/pidHistory/undo.ts")];

		const findings = topicDirectoryNames.run(files);

		expect(findings).toMatchObject([{ file: "app/lib/pidHistory" }]);
	});

	test("reports a nested directory once", () => {
		const files = [sourceFile("lib/a/Sub/b.ts"), sourceFile("lib/a/Sub/c.ts")];

		const findings = topicDirectoryNames.run(files);

		expect(findings).toMatchObject([{ file: "lib/a/Sub" }]);
	});

	test("accepts kebab-case directories", () => {
		const files = [sourceFile("app/lib/pid-history/internal/undo.ts")];

		const findings = topicDirectoryNames.run(files);

		expect(findings).toEqual([]);
	});

	test("ignores directories outside the libraries", () => {
		const files = [sourceFile("app/testUtils/a.ts")];

		const findings = topicDirectoryNames.run(files);

		expect(findings).toEqual([]);
	});
});
