import { describe, expect, test } from "bun:test";

import { utilsTopicWords } from "~/arch/checks/utilsTopicWords.ts";
import { sourceFile } from "~/arch/testUtils/sourceFile.ts";

describe("utilsTopicWords", () => {
	test("reports a kebab-case name that shares a word with a topic", () => {
		const files = [sourceFile("app/lib/notes/a.ts"), sourceFile("app/lib/utils/note-form-data.ts")];

		const findings = utilsTopicWords.run(files);

		expect(findings).toEqual([
			{ file: "app/lib/utils/note-form-data.ts", detail: "shares a word with notes" },
		]);
	});

	test("reports a camelCase name that shares a word with a topic", () => {
		const files = [sourceFile("app/lib/sample/a.ts"), sourceFile("app/lib/utils/addSample.ts")];

		const findings = utilsTopicWords.run(files);

		expect(findings).toMatchObject([{ file: "app/lib/utils/addSample.ts" }]);
	});

	test("accepts a name without the word of a topic", () => {
		const files = [sourceFile("app/lib/notes/a.ts"), sourceFile("app/lib/utils/parentsFirst.ts")];

		const findings = utilsTopicWords.run(files);

		expect(findings).toEqual([]);
	});
});
