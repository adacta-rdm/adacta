import { describe, expect, test } from "bun:test";

import { topicCycles } from "~/arch/checks/topicCycles.ts";
import { sourceFile } from "~/arch/testUtils/sourceFile.ts";

describe("topicCycles", () => {
	// No file reaches itself here, so the check of files finds nothing.
	test("reports topics that import each other through different files", () => {
		const files = [
			sourceFile("app/lib/dataset/a.ts", { imports: ["app/lib/sidecar/b.ts"] }),
			sourceFile("app/lib/sidecar/c.ts", { imports: ["app/lib/dataset/d.ts"] }),
			sourceFile("app/lib/sidecar/b.ts"),
			sourceFile("app/lib/dataset/d.ts"),
		];

		const findings = topicCycles.run(files);

		expect(findings).toEqual([
			{
				file: "app/lib/dataset",
				detail: "app/lib/dataset imports app/lib/sidecar; app/lib/sidecar imports app/lib/dataset",
			},
		]);
	});

	test("accepts topics that import in one direction", () => {
		const files = [
			sourceFile("app/lib/dataset/a.ts", { imports: ["lib/b/b.ts"] }),
			sourceFile("lib/b/b.ts"),
		];

		const findings = topicCycles.run(files);

		expect(findings).toEqual([]);
	});

	test("treats a topic file like a topic directory", () => {
		const files = [
			sourceFile("app/lib/a.ts", { imports: ["app/lib/b/x.ts"] }),
			sourceFile("app/lib/b/y.ts", { imports: ["app/lib/a.ts"] }),
		];

		const findings = topicCycles.run(files);

		expect(findings).toMatchObject([{ file: "app/lib/a" }]);
	});

	test("ignores imports inside one topic", () => {
		const files = [
			sourceFile("app/lib/a/x.ts", { imports: ["app/lib/a/y.ts"] }),
			sourceFile("app/lib/a/y.ts"),
		];

		const findings = topicCycles.run(files);

		expect(findings).toEqual([]);
	});
});
